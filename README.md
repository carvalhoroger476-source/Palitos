# palito-pelo-link

Skill do Claude Code que faz um vídeo **novo** de boneco palito ou desenho 2D simples no mesmo jeito de um vídeo de referência
(link do TikTok, Reels, Shorts, YouTube ou um `.mp4`): mede o estilo, escreve um roteiro com história nova, gera a voz
(grátis ou ElevenLabs), desenha as cenas por código (canvas no Chromium + FFmpeg) e entrega o MP4 com título, legenda e hashtags.

## Instalar
Copie esta pasta para:
- Windows: `%USERPROFILE%\.claude\skills\palito-pelo-link\`
- Mac/Linux: `~/.claude/skills/palito-pelo-link/`

Depois, no Claude Code, mande o link de um vídeo e peça "faz um nesse jeito". Na primeira vez, a skill instala o que falta
(FFmpeg, Node.js, pacotes Python, Chromium), sempre pedindo licença antes.

## Estrutura
- `SKILL.md`: instruções da skill (passos 0 a 8)
- `scripts/`: preparar, baixar, medir, voz grátis, voz ElevenLabs, conferir
- `kit/`: motor de desenho e render (`motor.js`, `novo.mjs`, `folha.mjs`, `render.mjs`, `som.mjs`)
- `references/`: guias de cada etapa

Veja `NOTICE.md` para a origem do código e as dependências.
