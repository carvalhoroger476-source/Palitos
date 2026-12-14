// som.mjs — música de fundo e efeitos sonoros sintetizados (sem arquivos de terceiros, sem direitos autorais).
import fs from 'node:fs';

export const TAXA = 44100;

export function escreverWav(arq, amostras, taxa = TAXA) {
  const n = amostras.length, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(taxa, 24);
  buf.writeUInt32LE(taxa * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.max(-1, Math.min(1, amostras[i])) * 32767 | 0, 44 + i * 2);
  fs.writeFileSync(arq, buf);
}

const nota = (s) => { // "A4", "C#5", "Eb3"
  const m = /^([A-G])([#b]?)(\d)$/.exec(s); const base = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]];
  const semi = base + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3]) - 4) * 12; return 440 * Math.pow(2, semi / 12);
};
let semente = 12345; const ruido = () => { semente = (semente * 1103515245 + 12345) & 0x7fffffff; return semente / 0x3fffffff - 1; };

const ESTILOS = {
  suave:    { bpm: 84,  acordes: [['C3', 'E4', 'G4', 'C5'], ['G2', 'D4', 'G4', 'B4'], ['A2', 'C4', 'E4', 'A4'], ['F2', 'C4', 'F4', 'A4']], tempos: 4, arpejo: 2, bateria: false, pad: 0.5 },
  animada:  { bpm: 112, acordes: [['C3', 'E4', 'G4', 'C5'], ['A2', 'C4', 'E4', 'A4'], ['F2', 'C4', 'F4', 'A4'], ['G2', 'D4', 'G4', 'B4']], tempos: 4, arpejo: 4, bateria: true, pad: 0.35 },
  tensao:   { bpm: 92,  acordes: [['A2', 'E3', 'A3', 'C4'], ['A2', 'E3', 'A3', 'C4'], ['F2', 'C3', 'F3', 'A3'], ['E2', 'B2', 'E3', 'G#3']], tempos: 4, arpejo: 2, bateria: 'coracao', pad: 0.55 },
  misterio: { bpm: 70,  acordes: [['A2', 'E4', 'A4', 'C5'], ['F2', 'C4', 'F4', 'A4'], ['D2', 'D4', 'F4', 'A4'], ['E2', 'B3', 'E4', 'G#4']], tempos: 4, arpejo: 1, bateria: false, pad: 0.6 },
  triste:   { bpm: 66,  acordes: [['A2', 'C4', 'E4', 'A4'], ['F2', 'C4', 'F4', 'A4'], ['C3', 'E4', 'G4', 'C5'], ['G2', 'D4', 'G4', 'B4']], tempos: 4, arpejo: 1, bateria: false, pad: 0.6 },
  epica:    { bpm: 96,  acordes: [['D2', 'A3', 'D4', 'F4'], ['Bb1', 'F3', 'Bb3', 'D4'], ['F2', 'C4', 'F4', 'A4'], ['C2', 'G3', 'C4', 'E4']], tempos: 4, arpejo: 2, bateria: true, pad: 0.6 },
};
export const TIPOS_MUSICA = Object.keys(ESTILOS);

export function musica(tipo, dur, taxa = TAXA) {
  const e = ESTILOS[tipo] || ESTILOS.suave, n = Math.ceil(dur * taxa), out = new Float32Array(n);
  const batida = 60 / e.bpm, durAcorde = batida * e.tempos;
  for (let i = 0; i < n; i++) {
    const t = i / taxa, ia = Math.floor(t / durAcorde), ta = t - ia * durAcorde, ac = e.acordes[ia % e.acordes.length].map(nota);
    const env = Math.min(1, ta / 0.6) * Math.min(1, (durAcorde - ta) / 0.4 + 0.15);
    let v = 0;
    // pad: notas do acorde com 3 harmônicos e vibrato leve
    for (let k = 1; k < ac.length; k++) { const f = ac[k] * (1 + 0.002 * Math.sin(t * 5 + k)); v += (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t) + 0.12 * Math.sin(6 * Math.PI * f * t)) * 0.12 * e.pad * env; }
    // baixo
    v += Math.sin(2 * Math.PI * ac[0] * t) * 0.22 * env;
    // arpejo dedilhado
    const passo = batida / e.arpejo, ip = Math.floor(t / passo), tp = t - ip * passo, fa = ac[1 + (ip % (ac.length - 1))] * 2;
    v += (Math.sin(2 * Math.PI * fa * tp) + 0.25 * Math.sin(4 * Math.PI * fa * tp)) * Math.exp(-tp * 7) * 0.16;
    // bateria
    if (e.bateria === true) { const tb = t % batida; v += Math.sin(2 * Math.PI * (50 + 90 * Math.exp(-tb * 30)) * tb) * Math.exp(-tb * 12) * 0.5; const th = (t + batida / 2) % batida; v += ruido() * Math.exp(-th * 60) * 0.06; }
    if (e.bateria === 'coracao') { const tb = t % (batida * 2); [0, 0.28].forEach((o) => { const x = tb - o; if (x > 0) v += Math.sin(2 * Math.PI * 55 * x) * Math.exp(-x * 18) * 0.55; }); }
    out[i] = v;
  }
  // entra e sai suave + normaliza
  const fade = Math.min(n / 4, taxa * 1.5);
  for (let i = 0; i < fade; i++) { out[i] *= i / fade; out[n - 1 - i] *= i / fade; }
  normalizar(out, 0.9);
  return out;
}

export function efeito(nome, taxa = TAXA) {
  const gen = {
    pop: [0.12, (t) => Math.sin(2 * Math.PI * (300 + 700 * Math.exp(-t * 40)) * t) * Math.exp(-t * 35)],
    click: [0.03, (t) => ruido() * Math.exp(-t * 250)],
    tic: [0.05, (t) => Math.sin(2 * Math.PI * 2400 * t) * Math.exp(-t * 120)],
    whoosh: [0.45, (t) => { const k = t / 0.45; return ruido() * Math.sin(Math.PI * k) * 0.7 * (0.5 + 0.5 * Math.sin(2 * Math.PI * (200 + 1800 * k) * t * 0.01)); }],
    ding: [0.9, (t) => (Math.sin(2 * Math.PI * 1318 * t) + 0.4 * Math.sin(2 * Math.PI * 2636 * t)) * Math.exp(-t * 5)],
    sucesso: [0.7, (t) => (t < 0.12 ? Math.sin(2 * Math.PI * 1046 * t) : Math.sin(2 * Math.PI * 1318 * t)) * Math.exp(-(t % 0.12 + (t >= 0.12 ? t - 0.12 : 0)) * 5)],
    erro: [0.35, (t) => (Math.sign(Math.sin(2 * Math.PI * 140 * t)) * 0.5) * (t < 0.15 || t > 0.2 ? 1 : 0) * Math.exp(-t * 3)],
    boom: [0.8, (t) => Math.sin(2 * Math.PI * (40 + 60 * Math.exp(-t * 8)) * t) * Math.exp(-t * 4) + ruido() * Math.exp(-t * 15) * 0.4],
    dinheiro: [0.8, (t) => (t < 0.08 ? ruido() * 0.6 : 0) + (Math.sin(2 * Math.PI * 1568 * t) + Math.sin(2 * Math.PI * 2093 * t)) * 0.5 * Math.exp(-Math.max(0, t - 0.05) * 5) * (t > 0.05 ? 1 : 0)],
    subida: [0.6, (t) => Math.sin(2 * Math.PI * (300 + 900 * t / 0.6) * t) * 0.5 * Math.sin(Math.PI * t / 0.6)],
    descida: [0.6, (t) => Math.sin(2 * Math.PI * (900 - 700 * t / 0.6) * t) * 0.5 * Math.sin(Math.PI * t / 0.6)],
    tique_taque: [1.0, (t) => { const x = t % 0.5; return Math.sin(2 * Math.PI * (t % 1 < 0.5 ? 2000 : 1500) * x) * Math.exp(-x * 150); }],
  }[nome];
  if (!gen) return null;
  const [dur, f] = gen, n = Math.ceil(dur * taxa), out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = f(i / taxa);
  normalizar(out, 0.9);
  return out;
}
export const EFEITOS = ['pop', 'click', 'tic', 'whoosh', 'ding', 'sucesso', 'erro', 'boom', 'dinheiro', 'subida', 'descida', 'tique_taque'];

function normalizar(a, pico) { let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); if (m > 0) for (let i = 0; i < a.length; i++) a[i] *= pico / m; }

// Monta uma trilha de efeitos: lista [{nome, t, vol}]
export function trilhaEfeitos(lista, dur, taxa = TAXA) {
  const out = new Float32Array(Math.ceil(dur * taxa));
  for (const e of lista) {
    const s = efeito(e.nome, taxa); if (!s) { console.warn('aviso: efeito desconhecido "' + e.nome + '" (existem: ' + EFEITOS.join(', ') + ')'); continue; }
    const ini = Math.floor(e.t * taxa), vol = e.vol == null ? 0.5 : e.vol;
    for (let i = 0; i < s.length && ini + i < out.length; i++) if (ini + i >= 0) out[ini + i] += s[i] * vol;
  }
  return out;
}
