# Medir, olhar e escrever a ficha do jeito

## Regra de não copiar (leia antes de tudo)
**Copia-se:** formato (em pé/deitado), duração, estrutura (gancho → problema → virada → final), ritmo de cortes, tipo de
visual (palito, cartoon, silhueta), cores, tipo de legenda, tom e velocidade da narração, tipo de música.
**Nunca se copia:** a história, as frases, os nomes, os personagens, o título, a música, a voz, as imagens, logos,
marcas d'água, @ do criador. Nada de marca ou pessoa real.
Se a pessoa pedir cópia exata ("faz igualzinho", "copia esse"), faça mesmo jeito com história nova e diga em uma frase:
"Fiz no mesmo jeito, com uma história nova: copiar o vídeo dos outros pode derrubar sua conta e não monetiza."

## 1. Medir
`python "<skill>/scripts/medir.py" "<pasta>/origem/<nome>"`. Ele imprime e grava `medidas.json`: duração, formato,
cortes (plano médio em segundos), paleta, volume, pausas e, com faster-whisper, `fala_origem.txt` (palavras/minuto).

## 2. Olhar (obrigatório, com a ferramenta Read)
Abra `folha_gancho.jpg` (os 3 primeiros segundos: o gancho), todas as `folha_NN.jpg`, 2 ou 3 `quadro_N.jpg` e `paleta.png`.
Anote:
- **Boneco:** palito, cartoon (pessoa com roupa/pele) ou silhueta? Cor e espessura do traço; cabeça vazia ou cheia; tem rosto?
  Que expressões aparecem? Tem acessórios fixos (boné, gravata)?
- **Fundo:** branco liso, com chão (linha), cenário desenhado, gradiente, escuro? Cor exata (use a paleta).
- **Legenda:** posição (meio, terço de baixo), quantas palavras por vez, maiúsculas, cor, contorno, caixa, palavra destacada e a cor dela.
- **Texto na tela:** títulos, números grandes, setas, balões?
- **Câmera e cortes:** um plano a cada quantos segundos? Tem zoom, tremor, transições?
- **Narração:** voz de homem/mulher, rápida/calma, primeira pessoa ("eu"), segunda ("você") ou terceira ("esse é o Pedro")?
- **Música/efeitos:** tem música? Clima (suave, tensão, mistério, animada)? Efeitos de "pop", "whoosh", "ding"?
- **Estrutura:** como é o gancho (pergunta? afirmação chocante? número?), como termina (pergunta para comentar? moral?).

## 3. Escolher o motor
- Boneco de linha (palitinho) → motor **palito** (`M.boneco`). É o padrão.
- Pessoas com pele, cabelo e roupa coloridas → motor **cartoon** (`M.pessoa`, veja `cartoon.md`).
- Figuras pretas sobre fundo escuro/luz dramática → motor **escuro** (`M.boneco({silhueta:true})`, veja `escuro.md`).

## 4. Ficha do jeito
Grave `<pasta>/nichos/<nicho>/ficha.md` (o `<nicho>` é um nome curto: `financas-palito`, `psicologia-sombra`...):

```markdown
# Ficha: <nicho>
Origem: <link> (medido em <data>)  ·  Motor: palito | cartoon | escuro
## Formato
em pé 1080x1920 · <duração da origem> s · plano médio <x> s · transição <corte/zoom/fade>
## Visual
boneco <cor>, traço <fino/médio/grosso>, cabeça <vazia/cheia>, rosto <sim/não, expressões>
fundo <descrição + cor> · destaque <cor> · textos na tela <como>
## Legenda
<posição>, <n> palavras, <MAIÚSCULAS?>, cor <x>, contorno <x>, destaque <x>
## Narração
<homem/mulher>, <rápida/calma> (~<n> palavras/min), pessoa: <eu/você/ele>, tom <...>
## Som
música <tipo/clima> <volume baixo/médio>; efeitos: <lista>
## Estrutura
gancho: <tipo> · meio: <...> · final: <pergunta/moral/CTA>
## Ideias já feitas
(veja feitos.md)
```
E o `cores.json` do nicho (modelo em `desenho.md`).

## 5. Três ideias
Mostre a ficha resumida (5 a 8 linhas) e 3 ideias de história **novas** no mesmo nicho, cada uma com título provisório e
gancho em uma frase. Com `"aprovar": false`, escolha a melhor e siga sem esperar.
