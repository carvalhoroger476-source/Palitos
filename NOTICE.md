# Origem do código

Esta versão da skill **palito-pelo-link** foi reconstruída do zero a partir do `SKILL.md` original, porque o pacote
completo (`palito-pelo-link.zip`) não estava disponível. Os scripts, o motor de desenho (`kit/`) e os guias
(`references/`) foram escritos para esta reconstrução; não são o código do pacote original.

Dependências de terceiros (instaladas pelo `preparar.py`, não incluídas aqui):
- Playwright + Chromium (Apache-2.0 / BSD): desenho em canvas.
- FFmpeg (LGPL/GPL): vídeo e áudio.
- yt-dlp (Unlicense): download do vídeo de origem.
- edge-tts (LGPL-3.0): voz grátis.
- Pillow (HPND), numpy (BSD), faster-whisper (MIT, opcional).

Música e efeitos sonoros são sintetizados pelo próprio código (`kit/som.mjs`), sem amostras de terceiros.
