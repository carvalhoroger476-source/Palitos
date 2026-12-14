---
name: palito-pelo-link
description: >
  Faz um vídeo NOVO de boneco palito ou desenho 2D simples no MESMO JEITO de um vídeo que a pessoa mostra: ela cola o link
  (TikTok, Instagram Reels, YouTube Shorts, YouTube) ou manda o .mp4; o Claude baixa, mede e olha os quadros, descreve o
  jeito (cor do boneco, fundo, traço, legenda, ritmo, narração, duração), escreve um roteiro com história nova, gera a voz
  (grátis ou ElevenLabs), desenha as cenas por código e entrega o MP4 com título, legenda e hashtags. Sem IA de imagem ou
  vídeo. Use quando a pessoa colar link ou vídeo de palitinho, stickman, boneco, animação 2D, desenho simples e pedir
  "faz igual", "faz um nesse jeito", "modela esse", "quero esse nicho", "vídeo de palitinho", "faz mais um do nicho X".
---

# Palito pelo link

Do link ao MP4: mede o jeito de um vídeo de boneco palito ou desenho 2D e faz um vídeo novo nesse jeito, desenhado por
código (canvas no Chromium + FFmpeg). Fale sempre em português simples, sem termos técnicos; a pessoa pode ser leiga.

`<skill>` abaixo é a pasta onde este SKILL.md está. `<pasta>` é a pasta de trabalho da pessoa: `palito-videos` dentro da
pasta do usuário (Windows `%USERPROFILE%\palito-videos`, Mac/Linux `~/palito-videos`), salvo se ela pedir outra.
`<video>` é `<pasta>/videos/<slug>`.

## Arquivos
- `references/boas_vindas.md`: a primeira conversa: explicar, perguntar a voz e o jeito de trabalhar, guardar as escolhas.
- `references/jeito.md`: medir, olhar, escolher o motor e escrever a ficha do jeito. **Regra de não copiar.**
- `references/roteiro.md`: roteiro novo no jeito da ficha, duração, entrega (títulos, legenda, hashtags).
- `references/voz.md`: voz grátis (edge-tts) e ElevenLabs (chave só em variável de ambiente).
- `references/desenho.md`: cores do jeito (`cores.json`), projeto, planos, cenas, conferência e render.
- `references/cartoon.md` e `references/escuro.md`: os outros dois motores (pessoas em cartoon; silhuetas no escuro).
- `references/motor-api.md`, `references/som.md`, `references/qualidade.md`: funções do motor, som, conferência.
- `scripts/preparar.py`, `baixar.py`, `medir.py`: os passos 1 a 3. `voz_gratis.py`, `voz_elevenlabs.py` (+ `tempos.py`):
  as vozes. `conferir.py`: conferência final.
- `kit/`: o motor (`motor.js`, `novo.mjs`, `folha.mjs`, `render.mjs`, `som.mjs`), copiado para `<pasta>/estudio/` pelo
  preparar. `NOTICE.md`: origem do código.

## Regras de ouro
1. **Mesmo jeito, história nova.** Copia-se formato, estrutura, ritmo, tipo de visual e cores. Nunca a história, as falas,
   os nomes, os personagens, o título, a música, a voz ou as imagens da origem. Nada de marca ou pessoa real. Se pedirem
   cópia exata, faça "mesmo jeito, história nova" e explique em uma frase (veja `jeito.md`).
2. **Fatos verdadeiros.** Número, estudo ou citação só se existirem.
3. **Senha, cookie e chave nunca no chat.** Instagram pedindo login: peça o arquivo .mp4. Chave da ElevenLabs: só na variável
   de ambiente `ELEVENLABS_API_KEY`, que a própria pessoa cria (`voz.md`).
4. **Olhe antes de renderizar.** Abra as folhas de quadros (da origem e do seu vídeo) com a ferramenta Read.
5. **Peça licença para instalar.** Antes de instalar qualquer programa ou pacote, diga o que é e espere o "pode".
6. **Não publique nada.** Entregue o arquivo; quem posta é a pessoa.
7. **Aprovações:** a pessoa aprova a ficha + ideia e o roteiro. Se ela disser "faz direto" (na hora ou nas boas-vindas,
   `"aprovar": false`), pule as aprovações e só entregue.

## Passo 0: instalar (se você recebeu o arquivo .zip) e dar as boas-vindas
**Recebeu `palito-pelo-link.zip` da pessoa** (ou ela pediu "instala essa skill")? Faça você mesmo, sem pedir que ela
mexa em pasta:
1. Descompacte o zip de modo que este arquivo fique em `~/.claude/skills/palito-pelo-link/SKILL.md`
   (Windows: `%USERPROFILE%\.claude\skills\palito-pelo-link\SKILL.md`). Crie as pastas que faltarem. Se já existir uma
   versão antiga ali, substitua.
2. Confira que `SKILL.md`, `scripts/preparar.py` e `kit/render.mjs` estão lá.
3. Não precisa fechar o Claude para o primeiro vídeo: continue nesta mesma conversa, seguindo este arquivo. Diga à pessoa
   que nas próximas conversas basta mandar o link.

**Primeira conversa** (não existe `<pasta>/preferencias.json`): antes de baixar qualquer vídeo, siga
`references/boas_vindas.md`: explique o que a skill faz, o que vai instalar, pergunte a VOZ (grátis, ElevenLabs ou
robótica) e se a pessoa quer aprovar o roteiro ou "faz direto", e guarde as respostas. Nas conversas seguintes, leia
`preferencias.json` e não pergunte de novo.

## Passo 1: preparar (só na primeira vez; depois leva segundos)
```bash
python "<skill>/scripts/preparar.py"
```
Ele cria `<pasta>` com `estudio/`, `origem/`, `nichos/` e `videos/`, copia o motor para `estudio/` e lista o que falta.
Se a pessoa pediu outra pasta de trabalho, acrescente `--pasta "<caminho>"` (em todas as vezes que rodar o preparar).
Se faltar algo:
- Node.js ou FFmpeg: mostre à pessoa o comando que o script imprimiu (Windows `winget ...`, Mac `brew ...`), peça
  licença, rode, e depois peça para ela fechar e abrir o Claude se o comando não for achado.
- Pacotes Python, Playwright e Chromium: peça licença e rode `python "<skill>/scripts/preparar.py" --instalar`.
- Sem Python: Windows `winget install -e --id Python.Python.3.12`; Mac `brew install python`.
Avise antes: a primeira vez baixa cerca de 400 MB a 1 GB (Chromium e o modelo de fala) e leva de 2 a 10 minutos.
Termina quando a última linha for `PRONTO`.

## Passo 2: baixar
```bash
python "<skill>/scripts/baixar.py" "<link ou caminho do .mp4>" "<pasta>/origem/<nome-curto>"
```
`PRECISA_ARQUIVO` (comum no Instagram): peça para a pessoa salvar o vídeo e mandar o arquivo; não peça senha nem cookie.
Para um arquivo que ela mandou, passe o caminho dele no lugar do link.

## Passo 3: medir e olhar
```bash
python "<skill>/scripts/medir.py" "<pasta>/origem/<nome-curto>"
```
Abra `folha_gancho.jpg`, as `folha_NN.jpg`, os `quadro_N.jpg` e `paleta.png`. Siga `references/jeito.md`.

## Passo 4: ficha do jeito + 3 ideias
Escreva `<pasta>/nichos/<nicho>/ficha.md` e `cores.json` (modelo em `jeito.md` e `desenho.md`). Mostre a ficha resumida
e 3 ideias de história novas. "Faz mais um do nicho X" começa aqui, lendo a ficha que já existe (sem medir de novo).

## Passo 5: roteiro
Siga `references/roteiro.md`. Padrão: em pé, acima de 65 s (para poder monetizar). "Só um teste": 20 a 30 s.
Grave o texto aprovado em `<video>/narracao.txt`.

## Passo 6: voz
Use a voz que está em `<pasta>/preferencias.json` (escolhida nas boas-vindas). Sem escolha, a voz grátis é o padrão.
ElevenLabs só quando a chave `ELEVENLABS_API_KEY` existe E a pessoa pediu essa voz (achar a chave não é pedido):
```bash
python "<skill>/scripts/voz_elevenlabs.py" --texto "<video>/narracao.txt" --saida "<video>/voz.mp3" --voz pt-homem
```
Robótica: só teste, avisando que é robótica (`voz_gratis.py --motor espeak`). Voz grátis (`voz.md`):
```bash
python "<skill>/scripts/voz_gratis.py" --texto "<video>/narracao.txt" --saida "<video>/voz.mp3" --voz pt-homem --velocidade 1.12
```
As duas gravam também `<video>/legendas.json` (tempo de cada palavra). Confira a duração impressa contra o alvo e ajuste
a velocidade antes de seguir.

## Passo 7: desenhar e renderizar
Dentro de `<pasta>/estudio/`, siga `references/desenho.md` (e `cartoon.md` ou `escuro.md` se a ficha escolheu esses
motores):
```bash
node novo.mjs "<video>" --estilo "<pasta>/nichos/<nicho>/cores.json"   # projeto.json, planos.json, cenas.js inicial
# escreva <video>/cenas.js (uma cena por plano; funções em motor-api.md)
node folha.mjs "<video>"                                               # abra <video>/folha.jpg com Read e corrija
node render.mjs "<video>"                                              # 30 qps, --crf 20, --workers 4; voz + música + efeitos
```

## Passo 8: entregar
Confira o MP4 com `qualidade.md` (`python "<skill>/scripts/conferir.py" "<video>/video.mp4" --alvo <s>`, folha final
aberta). Entregue: caminho do MP4, duração, 3 títulos, legenda do post com a pergunta, 5 hashtags. Acrescente o título em
`<pasta>/nichos/<nicho>/feitos.md`. Diga onde estão os arquivos, em linguagem simples.

## Tempo esperado (medido em 4 núcleos)
Voz 5 s · novo 1 s · folha 3 s · render de 12 s de vídeo em 9 s (cerca de 1 min para 80 s de vídeo).
Um vídeo de 80 s, do link ao MP4, leva de 15 a 30 min, quase todo na escrita das cenas.
