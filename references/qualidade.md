# Conferência antes de entregar

```bash
python "<skill>/scripts/conferir.py" "<video>/video.mp4" --alvo 75
```
Mostra duração, tamanho, qps, volume (LUFS) e pico, e gera `folha_final.jpg`. **Abra a folha final com a ferramenta Read.**
A última linha deve ser `OK`. Com `AVISOS`, corrija antes de entregar.

## Lista
- [ ] Duração no alvo (padrão > 65 s; teste 20 a 30 s). Vídeo e voz terminam juntos (sem silêncio longo no fim).
- [ ] 1080x1920 (ou o formato da ficha), 30 qps, yuv420p.
- [ ] Volume entre -16 e -12 LUFS, sem estourar.
- [ ] Legenda sincronizada com a voz, legível, sem cobrir rostos ou textos.
- [ ] Nada cortado nas bordas; boneco sempre no chão (a menos que pule ou caia).
- [ ] Toda cena tem movimento; nenhuma imagem parada por mais de ~3 s.
- [ ] Cores, traço e legenda iguais aos da ficha do nicho.
- [ ] Nada copiado da origem (história, falas, nomes, música, marca d'água, @).
- [ ] Fatos verdadeiros; nada de marca ou pessoa real.

## Problemas comuns
- Legenda adiantada/atrasada: confira `vozInicio` no projeto.json (padrão 0.15 s).
- Voz cortada no fim: aumente `duracao` no projeto.json.
- Render lento: `--workers` = número de núcleos; teste antes com `--rapido`.
- Texto saindo da tela: use `largura` no `M.texto` ou diminua `tam`.
