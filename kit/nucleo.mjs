// nucleo.mjs — coisas comuns: ler o projeto, abrir o Chromium, rodar ffmpeg.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const KIT = path.dirname(fileURLToPath(import.meta.url));

export function args(argv = process.argv.slice(2)) {
  const a = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const s = argv[i];
    if (s.startsWith('--')) { const k = s.slice(2); const v = argv[i + 1]; if (v === undefined || v.startsWith('--')) a[k] = true; else { a[k] = v; i++; } }
    else a._.push(s);
  }
  return a;
}

export function falhar(msg) { console.error('ERRO: ' + msg); process.exit(1); }

export function lerJSON(p, padrao) {
  if (!fs.existsSync(p)) { if (padrao !== undefined) return padrao; falhar('não achei ' + p); }
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { falhar(`${p} não é um JSON válido: ${e.message}`); }
}

export function formato(estilo) {
  const f = (estilo && estilo.formato) || 'vertical';
  if (f === 'horizontal') return [1920, 1080];
  if (f === 'quadrado') return [1080, 1080];
  return [1080, 1920];
}

export function carregarProjeto(dir) {
  dir = path.resolve(dir);
  const projeto = lerJSON(path.join(dir, 'projeto.json'));
  const estilo = lerJSON(path.join(dir, projeto.estilo || 'cores.json'));
  const leg = lerJSON(path.join(dir, projeto.legendas || 'legendas.json'), { palavras: [] });
  const desloc = projeto.vozInicio || 0;
  const palavras = (leg.palavras || []).map((w) => ({ p: w.p, i: w.i + desloc, f: w.f + desloc }));
  const cenasArq = path.join(dir, projeto.cenas || 'cenas.js');
  if (!fs.existsSync(cenasArq)) falhar('não achei ' + cenasArq);
  const [w, h] = formato(estilo);
  projeto.largura = projeto.largura || w; projeto.altura = projeto.altura || h; projeto.fps = projeto.fps || 30;
  return { dir, projeto, estilo, palavras, cenasJs: fs.readFileSync(cenasArq, 'utf8') };
}

export async function chromium() {
  const tentativas = [path.join(KIT, 'package.json'), path.join(process.cwd(), 'package.json'), import.meta.url];
  for (const t of tentativas) {
    try { const req = createRequire(t); return req('playwright').chromium; } catch (e) { /* tenta o próximo */ }
  }
  falhar('Playwright não encontrado. Rode: python "<skill>/scripts/preparar.py" --instalar');
}

// Abre uma página pronta para desenhar (escala < 1 = rascunho menor)
export async function abrirPagina(browser, proj, escala = 1) {
  const { projeto, estilo, palavras, cenasJs } = proj;
  const page = await browser.newPage();
  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  const W = Math.round(projeto.largura * escala), H = Math.round(projeto.altura * escala);
  await page.setContent(`<!DOCTYPE html><html><body style="margin:0;background:#000"><canvas id="c" width="${W}" height="${H}"></canvas></body></html>`);
  await page.addScriptTag({ content: fs.readFileSync(path.join(KIT, 'motor.js'), 'utf8') });
  try { await page.addScriptTag({ content: cenasJs + '\n;window.CENAS = typeof CENAS !== "undefined" ? CENAS : window.CENAS; if (typeof DEPOIS !== "undefined") window.DEPOIS = DEPOIS;' }); }
  catch (e) { erros.push(e.message); }
  if (erros.length) falhar('erro no cenas.js: ' + erros.join(' | '));
  await page.addScriptTag({ content: fs.readFileSync(path.join(KIT, 'pagina.js'), 'utf8') });
  let info;
  try { info = await page.evaluate(([e, p, pr, s]) => window.prepararPagina(e, p, pr, s), [estilo, palavras, projeto, escala]); }
  catch (e) { falhar('erro ao preparar as cenas: ' + e.message.split('\n')[0]); }
  if (erros.length) falhar('erro no cenas.js: ' + erros.join(' | '));
  page._erros = erros;
  return { page, info, W, H };
}

export function ffmpeg(argsList, opts = {}) {
  return spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...argsList], { stdio: [opts.stdin ? 'pipe' : 'ignore', 'inherit', 'inherit'] });
}
export function ffmpegSync(argsList) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...argsList], { stdio: ['ignore', 'inherit', 'inherit'] });
  if (r.status !== 0) falhar('ffmpeg falhou: ffmpeg ' + argsList.join(' '));
}
export function duracaoAudio(arq) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', arq], { encoding: 'utf8' });
  const d = parseFloat(r.stdout); if (!isFinite(d)) falhar('não consegui medir a duração de ' + arq); return d;
}
export const esperar = (proc) => new Promise((ok, erro) => proc.on('close', (c) => (c === 0 ? ok() : erro(new Error('ffmpeg saiu com código ' + c)))));
