# Funções do motor (`M`)

As cenas recebem `desenhar(M, t, k, tGlobal)`. `t` = segundos desde o início da cena, `k` = progresso de 0 a 1.
`M.W`, `M.H` = largura e altura (1080 x 1920 em pé). Cores aceitam nomes do cores.json (`'fundo'`, `'boneco'`, `'destaque'`,
`'texto'`, `'secundaria'`, `'pele'`) ou `#hex`.

## Tempo e movimento
| função | o que faz |
|---|---|
| `M.entre(t, a, b)` | 0→1 entre os tempos a e b (linear, limitado) |
| `M.ease(k)`, `M.easeOut(k)`, `M.easeIn(k)`, `M.easeBack(k)` | suavizações |
| `M.surge(t, t0=0, dur=0.35, pulo=true)` | 0→1 com "pulinho", para aparecer (use em `escala` ou `alpha`) |
| `M.mover(t, t0, dur, a, b)` | valor que vai de a até b, suave |
| `M.onda(t, freq, amp, fase)` | balanço senoidal |
| `M.lerp(a, b, k)`, `M.clamp(v, a, b)` | básicos |
| `M.rand(semente)` | gerador aleatório que sempre dá o mesmo resultado (use no lugar de Math.random) |

## Agrupar e câmera
- `M.com({x, y, rot, escala, alpha}, () => {...})`: desenha o que está dentro deslocado, girado, escalado ou transparente.
  Para "surgir no lugar": `M.com({x, y, escala: M.surge(t, 0.2)}, () => M.objeto('lampada', 0, 0, 220))`.
- `M.camera({zoom, cx, cy, dx, dy, tremor}, () => {...})`: zoom em torno de (cx, cy) e tremor em px.
  Zoom lento: `zoom: 1 + 0.08 * k`.

## Boneco palito
`const j = M.boneco({ x, y, altura: 600, pose, rosto, cor, larg, cabeca: 'vazia'|'cheia', virado: 1|-1, olhar: -1..1, falando, alpha, silhueta, brilho, chapeu, corChapeu })`
- `x, y` = ponto **no chão** sob o boneco. `altura` em px (500 a 650 fica bom em pé).
- Devolve as juntas em px: `j.cabeca`, `j.maoE`, `j.maoD`, `j.peE`, `j.peD`, `j.ombro`, `j.quadril`, `j.raio` (cabeça),
  para prender objetos: `M.objeto('celular', j.maoD[0], j.maoD[1], 90)`.
- `falando: true` mexe a boca (rostos `neutro` e `feliz`). `chapeu`: `'bone'`, `'cartola'`, `'coroa'`.

**Poses prontas** (nome em texto): `em_pe`, `bracos_cima`, `comemorando`, `apontando` (braço da direita), `apontando_cima`,
`maos_na_cintura`, `bracos_cruzados`, `pensando`, `triste`, `assustado`, `encolhido`, `celular`, `mao_na_cabeca`, `explicando`,
`sentado` (de perfil), `ajoelhado` (de perfil), `caido` (deitado).
**Poses animadas** (função de t): `M.andando(t, vel)`, `M.correndo(t, vel)`, `M.acenando(t)`, `M.pulando(t)`,
`M.tremendo(t, pose)`, `M.falandoGesto(t)`.
**Misturar:** `M.mistura('em_pe', 'triste', M.entre(t, 1, 1.6))`, transição suave entre poses.
**Pose própria:** objeto com `tronco, cabeca, bE, aE, bD, aD, pE, cE, pD, cD` (graus; 0 = para baixo, 90 = para a direita da
tela, 180 = para cima; `aE/aD/cE/cD` são relativos ao braço/coxa) e `pulo` (fração da altura), `quadril` (altura fixa), `rot`.
Ex.: `{ ...M.poses.em_pe, bD: 120, aD: 30 }`.
Andar até um lugar: `x: M.mover(t, 0, 2, 200, 800)` + `pose: M.andando(t)` (+ `virado: -1` para ir à esquerda).

**Rostos:** `neutro`, `feliz`, `muito_feliz`, `triste`, `chorando`, `bravo`, `surpreso`, `assustado`, `pensando`,
`desconfiado`, `dormindo`, `nenhum`.

## Pessoa cartoon (veja `cartoon.md`)
`M.pessoa({ x, y, altura, pose, rosto, pele, camisa, calca, cabelo: 'curto'|'longo'|'careca'|'coque', corCabelo, virado, falando, olhar })`
mesmas poses e rostos do boneco.

## Formas e texto
- `M.fundo({tipo, cor, cor1, cor2, chao, corChao})`: usa o cores.json quando não se passa nada.
- `M.linha(x1, y1, x2, y2, {cor, larg})`, `M.caminho([[x, y], ...], {cor, larg, preencher, fechar})`
- `M.circulo(x, y, r, {cor, larg, preencher})`, `M.retangulo(x, y, w, h, {cor, larg, preencher, raio})`
- `M.seta(x1, y1, x2, y2, {cor, larg, progresso: 0..1, curva})`: seta que se desenha.
- `M.texto(str, x, y, {tam, cor, peso, alinhar, contorno, contornoLarg, largura, caixa, maiusculas, entrelinha})`:
  `largura` quebra linhas. Números grandes: `tam: 200, cor: 'destaque'`.
- `M.digitar(str, x, y, t, {velocidade: 25, ...})`: máquina de escrever.
- `M.balao(str, x, y, {ponta: {x, y}, tam, largura, fundo, cor})`: balão de fala; `ponta` = perto da boca (`j.cabeca`).
- `M.pensamento(str, x, y, {ponta, raio, tam})`: nuvem de pensamento.
- `M.cortina(alpha, cor)`: cobre a tela (escurecer, piscar).

## Objetos
`M.objeto(nome, x, y, tam, {cor, destaque, rot, escala, alpha})`, centrado em x, y:
`casa, predio, arvore, nuvem, sol, lua, moeda, dinheiro, celular, mesa, cadeira, cama, porta, carro, coracao, estrela,
relogio, lampada, interrogacao, exclamacao, certo, errado, livro, computador, grafico_subindo, grafico_descendo, presente,
fogo, gravata, cerebro, alvo, cadeado, copo`. Faltou algum? Desenhe com formas básicas dentro de `M.com`.

## Efeitos visuais
`M.linhasDeVelocidade(x, y, {n, alt})`, `M.impacto(x, y, r)`, `M.suor(x, y)`, `M.coracoes(x, y, t)`, `M.confete(t)`,
`M.vinheta(forca)`, `M.luz(x, y, r, cor)`, `M.barraDeProgresso(k)`.

## Cena: campos extras
`{ ini, fim, desenhar, transicao: 'corte'|'zoom'|'fade'|'deslize'|'preto', efeitos: [{nome, t, vol}], semLegenda: true }`
