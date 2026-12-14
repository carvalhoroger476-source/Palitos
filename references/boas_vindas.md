# Boas-vindas (primeira conversa)

Só quando `<pasta>/preferencias.json` não existe. Fale simples, curto, sem termos técnicos.

## 1. Explique em 4 linhas
- "Você me manda o link (ou o vídeo) de um vídeo de bonequinho que você gosta."
- "Eu estudo o jeito dele (cores, ritmo, legenda, voz) e faço um vídeo **novo**, com outra história, nesse mesmo jeito."
- "Eu escrevo o roteiro, gero a voz, desenho as cenas e te entrego o MP4 com título, legenda e hashtags."
- "Não copio a história, as falas nem os personagens do original, e não publico nada: quem posta é você."

## 2. Diga o que vai instalar (e peça licença)
Na primeira vez: FFmpeg e Node.js (se faltarem), pacotes Python (yt-dlp, edge-tts, Pillow, numpy, faster-whisper) e o
Chromium (navegador usado só para desenhar). Cerca de 400 MB a 1 GB, de 2 a 10 minutos. Espere o "pode".

## 3. Pergunte (numa mensagem só)
1. **Voz:**
   - **Grátis** (voz neural da Microsoft, boa, precisa de internet), padrão;
   - **ElevenLabs** (mais natural, usa os créditos da sua conta; a chave fica numa variável de ambiente que você mesmo cria, veja `voz.md`);
   - **Voz do Windows/robótica**: só para teste.
   Pergunte também: voz de homem ou de mulher.
2. **Aprovar ou "faz direto"?** Quer aprovar a ideia e o roteiro antes, ou eu faço tudo e só entrego?
3. (opcional) Duração: padrão acima de 65 s (para poder monetizar) ou "só um teste" (20 a 30 s).

## 4. Guarde as respostas
`<pasta>/preferencias.json`:
```json
{ "voz": "gratis", "genero": "homem", "voz_id": "pt-homem", "velocidade": 1.1, "aprovar": true, "duracao": "padrao" }
```
`voz`: `gratis` | `elevenlabs` | `robotica`. `aprovar: false` = "faz direto". Nas próximas conversas, leia e não pergunte de novo
(a pessoa pode mudar quando quiser: "agora quero voz de mulher").

Se a pessoa já respondeu no mesmo pedido ("faz direto com ElevenLabs"), não pergunte de novo: grave e siga.
