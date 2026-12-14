// folha.mjs — folha de imagens: um quadro do meio de cada cena (ou nos tempos pedidos), lado a lado, para conferir antes do render.
// Uso: node folha.mjs <pasta-do-video> [--tempos 1,2.5,4] [--n 12] [--saida folha.jpg] [--de 0 --ate 20]
import fs from 'node:fs';
import path from 'node:path';
import { args, falhar, carregarProjeto, chromium, abrirPagina } from './nucleo.mjs';

const a = args();
if (!a._[0]) falhar('uso: node folha.mjs <pasta-do-video> [--tempos 1,2,3] [--n 12]');
const proj = carregarProjeto(a._[0]);
const saida = path.resolve(a.saida || path.join(proj.dir, 'folha.jpg'));
const browser = await (await chromium()).launch();
const escala = proj.projeto.largura > proj.projeto.altura ? 0.24 : 0.2;
const { page } = await abrirPagina(browser, proj, escala);
let tempos;
if (a.tempos) tempos = String(a.tempos).split(',').map(Number);
else if (a.n) { const n = parseInt(a.n), de = parseFloat(a.de || 0), ate = parseFloat(a.ate || proj.projeto.duracao); tempos = Array.from({ length: n }, (_, i) => de + ((i + 0.5) * (ate - de)) / n); }
else {
  const cenas = await page.evaluate(() => window.CENAS.map((c) => [c.ini, c.fim]));
  tempos = cenas.map(([i, f]) => i + Math.min(f - i, Math.max(0.6, (f - i) * 0.6))).filter((t) => t < proj.projeto.duracao);
  if (tempos.length > 40) tempos = tempos.filter((_, i) => i % Math.ceil(tempos.length / 40) === 0);
}
const imgs = [];
for (const t of tempos) {
  try { imgs.push(...(await page.evaluate(([ts]) => window.capturar(ts, 0.85), [[t]]))); }
  catch (e) { falhar(`erro ao desenhar t=${t.toFixed(2)} s: ${e.message.split('\n')[0]}`); }
}
const cols = proj.projeto.largura > proj.projeto.altura ? 4 : 6;
const html = `<html><body style="margin:0;display:inline-block;background:#222;font:bold 20px Arial;color:#fff"><div style="display:grid;grid-template-columns:repeat(${cols},auto);gap:8px;padding:8px;width:max-content">${imgs.map((b, i) => `<div><img style="display:block;border:1px solid #555" src="data:image/jpeg;base64,${b}"><div style="padding:3px 0">${i + 1} · ${tempos[i].toFixed(1)} s</div></div>`).join('')}</div></body></html>`;
const p2 = await browser.newPage();
await p2.setContent(html);
const tam = await p2.evaluate(() => [document.body.scrollWidth, document.body.scrollHeight]);
await p2.setViewportSize({ width: tam[0], height: tam[1] });
await p2.locator('div').first().screenshot({ path: saida, type: 'jpeg', quality: 85 });
await browser.close();
console.log(`FOLHA: ${saida} (${imgs.length} quadros)`);
