// novo.mjs — cria o projeto de um vídeo a partir da voz e das legendas: projeto.json, planos.json e um cenas.js inicial.
// Uso: node novo.mjs <pasta-do-video> --estilo <cores.json> [--voz voz.mp3] [--legendas legendas.json] [--musica suave] [--forcar]
import fs from 'node:fs';
import path from 'node:path';
import { args, falhar, lerJSON, duracaoAudio } from './nucleo.mjs';

const a = args();
const dir = a._[0] ? path.resolve(a._[0]) : falhar('uso: node novo.mjs <pasta-do-video> --estilo <cores.json>');
fs.mkdirSync(dir, { recursive: true });
if (!a.estilo) falhar('falta --estilo <caminho do cores.json do nicho>');
const estiloArq = path.resolve(a.estilo), destinoEstilo = path.join(dir, 'cores.json');
if (estiloArq !== destinoEstilo) fs.copyFileSync(estiloArq, destinoEstilo);
const estilo = lerJSON(destinoEstilo);
const voz = a.voz || 'voz.mp3', legArq = a.legendas || 'legendas.json';
if (!fs.existsSync(path.join(dir, voz))) falhar('não achei a voz: ' + path.join(dir, voz));
const leg = lerJSON(path.join(dir, legArq), { palavras: [] });
const vozInicio = estilo.ritmo && estilo.ritmo.vozInicio != null ? estilo.ritmo.vozInicio : 0.15;
const duracao = +(duracaoAudio(path.join(dir, voz)) + vozInicio + 0.6).toFixed(2);

// ---- planos: frases da narração, com cortes a cada ~planoMax segundos ----
const planoMax = (estilo.ritmo && estilo.ritmo.planoMax) || 3.5;
const pal = (leg.palavras || []).map((w) => ({ p: w.p, i: w.i + vozInicio, f: w.f + vozInicio }));
const grupos = []; let g = [];
pal.forEach((w) => { g.push(w); if (/[.!?…]$/.test(w.p)) { grupos.push(g); g = []; } });
if (g.length) grupos.push(g);
const partir = (grp) => {
  const d = grp[grp.length - 1].f - grp[0].i;
  if (d <= planoMax || grp.length < 4) return [grp];
  // corta na vírgula mais perto do meio, ou no meio
  const meio = grp[0].i + d / 2; let melhor = -1, dist = 1e9;
  grp.forEach((w, i) => { if (i > 0 && i < grp.length - 1 && /[,;:]$/.test(w.p) && Math.abs(w.f - meio) < dist) { dist = Math.abs(w.f - meio); melhor = i; } });
  if (melhor < 0) { melhor = grp.findIndex((w) => w.f >= meio); if (melhor <= 0 || melhor >= grp.length - 1) melhor = Math.floor(grp.length / 2) - 1; }
  return [...partir(grp.slice(0, melhor + 1)), ...partir(grp.slice(melhor + 1))];
};
const blocos = grupos.flatMap(partir);
const planos = blocos.map((b, i) => ({ n: i + 1, ini: i === 0 ? 0 : +b[0].i.toFixed(2), fim: 0, texto: b.map((w) => w.p).join(' ') }));
planos.forEach((p, i) => { p.fim = i < planos.length - 1 ? planos[i + 1].ini : duracao; });
if (!planos.length) planos.push({ n: 1, ini: 0, fim: duracao, texto: '' });

const projArq = path.join(dir, 'projeto.json');
const projeto = fs.existsSync(projArq) ? lerJSON(projArq) : {};
Object.assign(projeto, { titulo: projeto.titulo || path.basename(dir), estilo: 'cores.json', voz, legendas: legArq, cenas: 'cenas.js', fps: 30, vozInicio, duracao });
const semMusica = a.musica === 'nenhuma' || (estilo.som && estilo.som.musica === null);
projeto.som = projeto.som || { musica: semMusica ? null : { tipo: a.musica || (estilo.som && estilo.som.musica) || 'suave', vol: (estilo.som && estilo.som.vol) || 0.12 }, efeitos: [] };
fs.writeFileSync(projArq, JSON.stringify(projeto, null, 2));
fs.writeFileSync(path.join(dir, 'planos.json'), JSON.stringify(planos, null, 2));

const cenasArq = path.join(dir, 'cenas.js');
if (!fs.existsSync(cenasArq) || a.forcar) {
  const chao = estilo.fundo && estilo.fundo.chao != null ? estilo.fundo.chao : 'M.H * 0.62';
  const linhas = planos.map((p) => `  // ${p.n}) ${p.texto.replace(/\n/g, ' ')}\n  { ini: ${p.ini.toFixed(2)}, fim: ${p.fim.toFixed(2)}, desenhar(M, t, k) {\n    M.fundo();\n    M.boneco({ x: M.W / 2, y: ${chao}, altura: 560, pose: 'em_pe', rosto: 'neutro' });\n  } },`).join('\n');
  fs.writeFileSync(cenasArq, `// Cenas de "${projeto.titulo}". Cada cena: { ini, fim, desenhar(M, t, k) }\n// t = segundos desde o início da cena, k = progresso 0..1. Funções: veja references/motor-api.md\n// Efeitos sonoros por cena: efeitos: [{ nome: 'pop', t: 0.1 }]. Transição: transicao: 'corte' | 'zoom' | 'fade' | 'deslize' | 'preto'\nconst CENAS = [\n${linhas}\n];\n`);
}
console.log(`PROJETO: ${dir}\n  duração ${duracao} s · ${planos.length} planos (média ${(duracao / planos.length).toFixed(1)} s)\n  próximo: escreva as cenas em cenas.js usando planos.json`);
