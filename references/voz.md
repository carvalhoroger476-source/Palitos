# Voz

As duas vozes geram, na mesma pasta, `voz.mp3` e `legendas.json` (o tempo de cada palavra, usado na legenda e nos planos).
Confira a `DURACAO` impressa contra o alvo. Longe do alvo: ajuste a `--velocidade` (ou o texto) e gere de novo.

## Grátis (padrão): edge-tts
```bash
python "<skill>/scripts/voz_gratis.py" --texto "<video>/narracao.txt" --saida "<video>/voz.mp3" --voz pt-homem --velocidade 1.12
```
- Vozes: `pt-homem` (Antonio), `pt-mulher` (Francisca), `pt-mulher2` (Thalita), `pt-pt-homem`, `pt-pt-mulher`, `en-*`, `es-*`
  ou qualquer nome de `--listar`.
- Velocidade: 1.0 normal; 1.1 a 1.2 é o ritmo comum de vídeo curto.
- Precisa de internet. Sem internet, só para testar: `--motor espeak` (robótica; precisa do espeak-ng).

## ElevenLabs
Só quando a pessoa pediu essa voz **e** a chave existe. Achar a chave não é pedido.

**A chave:** nunca no chat, nunca em arquivo. A própria pessoa cria a variável de ambiente `ELEVENLABS_API_KEY`:
- Windows: menu Iniciar → "variáveis de ambiente" → "Variáveis de ambiente..." → em "Variáveis de usuário", **Novo** →
  nome `ELEVENLABS_API_KEY`, valor = a chave (em elevenlabs.io → Profile → API Keys). Depois feche e abra o Claude.
- Mac: no Terminal, `echo 'export ELEVENLABS_API_KEY="cole-aqui"' >> ~/.zshrc`, que a própria pessoa digita. Depois feche e abra o Claude.
- Claude Code na nuvem: a chave é salva nas configurações do ambiente (segredo de rede do host `api.elevenlabs.io`, cabeçalho
  `xi-api-key`); aí a variável pode ter qualquer valor (o proxy põe a chave verdadeira).

```bash
python "<skill>/scripts/voz_elevenlabs.py" --texto "<video>/narracao.txt" --saida "<video>/voz.mp3" --voz pt-homem --velocidade 1.05
python "<skill>/scripts/voz_elevenlabs.py" --listar     # vozes da conta (id e nome)
```
- `--voz`: `pt-homem` (Brian), `pt-mulher` (Sarah), `pt-homem2` (George), um id de 20 letras ou o começo do nome.
- Modelo padrão `eleven_multilingual_v2` (fala português). Velocidade de 0.7 a 1.2.
- Gasta créditos (~1 crédito por letra). 75 s ≈ 1.100 letras.
- Saídas: `FALTA_CHAVE` (explique como criar a variável), `CHAVE_INVALIDA`, `SEM_CREDITOS` (ofereça a voz grátis).

## Robótica (só teste)
`--motor espeak` no voz_gratis (ou a voz do Windows). Avise que é robótica.
