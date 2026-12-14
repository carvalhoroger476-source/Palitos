# Desenho: cores, projeto, cenas, conferência e render

Tudo roda com Node dentro de `<pasta>/estudio/` (cópia do `kit/`). `<video>` = `<pasta>/videos/<slug>`.

## 1. cores.json do nicho (`<pasta>/nichos/<nicho>/cores.json`)
Tire as cores da `paleta.png` e dos quadros. Modelo (todos os campos são opcionais):
```json
{
  "formato": "vertical",
  "cores": { "fundo": "#ffffff", "boneco": "#111111", "destaque": "#e53935", "texto": "#111111", "secundaria": "#1e88e5", "pele": "#f2c9a0" },
  "traco": 10,
  "cabeca": "vazia",
  "rosto": "neutro",
  "silhueta": false,
  "fundo": { "tipo": "liso", "chao": 1300 },
  "fonte": "\"Arial Black\", \"Liberation Sans\", Arial, sans-serif",
  "legenda": { "ligada": true, "posY": 0.78, "tam": 82, "cor": "#ffffff", "contorno": "#000000", "contornoLarg": 14,
               "destaque": "#ffe14d", "caixa": null, "palavras": 3, "maiusculas": true },
  "transicao": "corte",
  "barra": false,
  "ritmo": { "planoMax": 3.5, "vozInicio": 0.15 },
  "som": { "musica": "suave", "vol": 0.12 }
}
```
- `formato`: `vertical` (1080x1920), `horizontal` (1920x1080), `quadrado`.
- `traco`: espessura do boneco com 600 px de altura. `cabeca`: `vazia` ou `cheia`. `rosto`: expressão padrão ou `nenhum`.
- `fundo.tipo`: `liso`, `chao` (linha do chão em `fundo.chao` px), `gradiente` (`cor1`, `cor2`), `ceu`, `papel`, `quadriculado`, `escuro`.
- `legenda.posY`: 0 = topo, 1 = base. `caixa`: cor de uma caixa atrás do texto (ex.: `"#000000cc"`) ou `null`.
- `transicao` (padrão de todas as cenas): `corte`, `zoom`, `fade`, `deslize`, `preto`.
- `ritmo.planoMax`: tamanho máximo de um plano, em segundos (use o `plano_medio_s` medido, arredondado para cima).
- `som.musica`: `suave`, `animada`, `tensao`, `misterio`, `triste`, `epica` (sintetizada, sem direitos autorais), ou `null`.

## 2. Criar o projeto
```bash
cd "<pasta>/estudio"
node novo.mjs "<video>" --estilo "<pasta>/nichos/<nicho>/cores.json"
```
Ele lê `voz.mp3` e `legendas.json`, cria `projeto.json` (duração = voz + folga), `planos.json` (frases → planos com `ini`/`fim`)
e um `cenas.js` inicial, com uma cena por plano e a narração em comentário. `--forcar` recria o cenas.js.

## 3. Escrever as cenas (`<video>/cenas.js`)
Leia `planos.json` e `motor-api.md`. Uma cena por plano, mantendo `ini`/`fim`. Para cada cena, pergunte: o que a pessoa
**vê** enquanto ouve essa frase? Mostre a ideia (objeto, número grande, reação do boneco), não só o boneco parado.
```js
const CHAO = 1300;
const CENAS = [
  { ini: 0, fim: 2.4, efeitos: [{ nome: 'pop', t: 0.1 }], desenhar(M, t, k) {
    M.fundo();
    const j = M.boneco({ x: M.W / 2, y: CHAO, altura: 600, pose: M.acenando(t), rosto: 'feliz', falando: true });
    M.com({ alpha: M.surge(t, 0.2) }, () => M.texto('PEDRO', M.W / 2, 420, { tam: 120, cor: 'destaque' }));
  } },
];
```
Regras: tudo depende só de `t` (sem `Math.random()`, use `M.rand(semente)`); algo se mexe em toda cena (pose animada,
`M.surge`, `M.mover`, câmera); a área da legenda (`posY`) fica livre; os personagens mantêm o mesmo visual em todas as cenas.
`DEPOIS(M, t)` (opcional) desenha por cima de todas as cenas (ex.: título fixo no topo).

## 4. Folha de imagens: olhe antes de renderizar
```bash
node folha.mjs "<video>"                 # 1 quadro por cena
node folha.mjs "<video>" --n 24          # 24 quadros espalhados
node folha.mjs "<video>" --tempos 3.2,3.5,3.8
```
Abra `<video>/folha.jpg` com a ferramenta Read. Confira: nada cortado na borda, texto legível, boneco no chão, nada em cima
da legenda, cada cena conta a frase dela, cores fiéis à ficha. Corrija e gere a folha de novo.

## 5. Render
```bash
node render.mjs "<video>" --rapido       # rascunho (metade do tamanho), opcional
node render.mjs "<video>"                # final: 30 qps, --crf 20, --workers 4 (padrões)
```
Sai `<video>/video.mp4` com voz, música (abaixa sozinha quando a voz fala), efeitos e volume normalizado (-14 LUFS).
`--de 10 --ate 20` renderiza só um trecho. Erro em uma cena aparece como `erro ao desenhar t=...`: corrija o cenas.js.
Som: veja `som.md`. Conferência final: `qualidade.md`.
