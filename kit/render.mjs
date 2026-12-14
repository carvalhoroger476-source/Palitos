// render.mjs — transforma o projeto (cenas.js + voz) no MP4 final.
// Uso: node render.mjs <pasta-do-video> [--saida video.mp4] [--fps 30] [--crf 20] [--workers 4] [--rapido] [--de 0] [--ate 10] [--sem-audio]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { args, falhar, carregarProjeto, chromium, abrirPagina, ffmpeg, ffmpegSync, esperar } from './nucleo.mjs';
import { musica, trilhaEfeitos, escreverWav, TAXA } from './som.mjs';

const a = args();
if (!a._[0]) falhar('uso: node render.mjs <pasta-do-video> [--rapido] [--workers 4]');
const proj = carregarProjeto(a._[0]);
const { dir, projeto } = proj;
const fps = parseInt(a.fps || projeto.fps || 30);
const ini = parseFloat(a.de || 0), fim = Math.min(parseFloat(a.ate || projeto.duracao), projeto.duracao);
const escala = a.rapido ? 0.5 : 1;
const crf = a.crf || (a.rapido ? 28 : 20);
const nW = Math.max(1, Math.min(parseInt(a.workers || 4), os.cpus().length));
const saida = path.resolve(a.saida || path.join(dir, a.rapido ? 'video_rascunho.mp4' : 'video.mp4'));
const tmp = path.join(dir, '.render'); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });

const total = Math.ceil((fim - ini) * fps);
if (total <= 0) falhar('nada para renderizar (confira --de/--ate e a duração)');
console.log(`Desenhando ${total} quadros (${(fim - ini).toFixed(1)} s, ${fps} qps, ${escala === 1 ? 'qualidade final' : 'rascunho'}) com ${nW} trabalhadores...`);
const t0 = Date.now();

const browser = await (await chromium()).launch();
let feitos = 0, ultimo = 0, efeitosCenas = [];
const partes = [];
const porW = Math.ceil(total / nW);
await Promise.all(Array.from({ length: nW }, async (_, w) => {
  const de = w * porW, ate = Math.min(total, de + porW); if (de >= ate) return;
  const ctx = await browser.newContext();
  const { page, info } = await abrirPagina(ctx, proj, escala);
  if (w === 0) efeitosCenas = info.efeitos;
  const arq = path.join(tmp, `parte_${String(w).padStart(2, '0')}.mp4`); partes[w] = arq;
  const proc = ffmpeg(['-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', a.rapido ? 'veryfast' : 'medium', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-r', String(fps), arq], { stdin: true });
  const fimProc = esperar(proc);
  for (let f = de; f < ate; f += 8) {
    const tempos = []; for (let g = f; g < Math.min(ate, f + 8); g++) tempos.push(ini + g / fps);
    let imgs;
    try { imgs = await page.evaluate(([ts]) => window.capturar(ts, 0.93), [tempos]); }
    catch (e) { falhar(`erro ao desenhar t=${tempos[0].toFixed(2)} s: ${e.message.split('\n')[0]}`); }
    for (const b64 of imgs) { if (!proc.stdin.write(Buffer.from(b64, 'base64'))) await new Promise((r) => proc.stdin.once('drain', r)); }
    feitos += imgs.length;
    const pct = Math.floor((feitos / total) * 10); if (pct > ultimo) { ultimo = pct; console.log(`  ${pct * 10}%`); }
  }
  proc.stdin.end(); await fimProc; await ctx.close();
}));
await browser.close();

// junta as partes
const lista = path.join(tmp, 'lista.txt');
fs.writeFileSync(lista, partes.filter(Boolean).map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'));
const mudo = path.join(tmp, 'mudo.mp4');
ffmpegSync(['-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', mudo]);

// áudio
const som = projeto.som || {};
const vozArq = projeto.voz ? path.join(dir, projeto.voz) : null;
const temVoz = vozArq && fs.existsSync(vozArq);
if (a['sem-audio'] || (!temVoz && !som.musica)) {
  fs.copyFileSync(mudo, saida);
} else {
  const dur = projeto.duracao;
  const entradas = ['-i', mudo], filtros = [], mix = [];
  let n = 1;
  if (temVoz) {
    entradas.push('-i', vozArq);
    const ms = Math.round((projeto.vozInicio || 0) * 1000);
    filtros.push(`[${n}:a]aresample=${TAXA},adelay=${ms}|${ms},volume=${som.vozVol || 1},asplit=2[voz][vozsc]`); mix.push('[voz]'); n++;
  }
  if (som.musica) {
    let marq;
    if (som.musica.arquivo) marq = path.join(dir, som.musica.arquivo);
    else { marq = path.join(tmp, 'musica.wav'); escreverWav(marq, musica(som.musica.tipo || 'suave', dur)); }
    entradas.push('-stream_loop', '-1', '-i', marq);
    filtros.push(`[${n}:a]aresample=${TAXA},volume=${som.musica.vol == null ? 0.12 : som.musica.vol},atrim=0:${dur}[m0]`);
    if (temVoz) filtros.push(`[m0][vozsc]sidechaincompress=threshold=0.04:ratio=4:attack=15:release=400[mus]`); else filtros.push('[m0]anull[mus]');
    mix.push('[mus]'); n++;
  } else if (temVoz) filtros.push('[vozsc]anullsink');
  const efs = [...(som.efeitos || []), ...efeitosCenas];
  if (efs.length) {
    const earq = path.join(tmp, 'efeitos.wav'); escreverWav(earq, trilhaEfeitos(efs, dur));
    entradas.push('-i', earq); filtros.push(`[${n}:a]aresample=${TAXA}[efe]`); mix.push('[efe]'); n++;
  }
  filtros.push(`${mix.join('')}amix=inputs=${mix.length}:normalize=0:duration=longest,atrim=${ini}:${fim},asetpts=PTS-STARTPTS,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=${TAXA}[a]`);
  ffmpegSync([...entradas, '-filter_complex', filtros.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(fim - ini), '-movflags', '+faststart', saida]);
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`PRONTO: ${saida}  (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
