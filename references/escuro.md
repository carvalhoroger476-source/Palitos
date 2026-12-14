# Motor escuro (silhuetas, clima dramático)

Use quando a origem tem figuras pretas ou escuras sobre fundo escuro, com luz e clima de mistério, psicologia ou terror leve.

- cores.json:
  ```json
  { "cores": { "fundo": "#0b0d14", "boneco": "#000000", "destaque": "#ff3b3b", "texto": "#ffffff" },
    "silhueta": true, "fundo": { "tipo": "escuro", "cor1": "#3a3f55", "cor2": "#05060a", "luzY": 0.45 },
    "legenda": { "cor": "#ffffff", "contorno": "#000000", "destaque": "#ff3b3b" },
    "transicao": "preto", "som": { "musica": "misterio", "vol": 0.16 } }
  ```
- Personagem: `M.boneco({ ..., silhueta: true })`: cabeça cheia, traço grosso, sem rosto. Contorno luminoso:
  `brilho: '#ff3b3b'` (ou outra cor).
- Luz: `M.luz(x, y, raio)` atrás do personagem para destacá-lo do fundo; `M.vinheta(0.6)` nas bordas.
- Emoção vem da pose e da câmera (sem rosto): `encolhido`, `mao_na_cabeca`, `triste`, `M.tremendo(t)`, zoom lento
  (`M.camera({zoom: 1 + 0.1 * k}, ...)`), cortes para preto (`transicao: 'preto'`).
- Destaque em vermelho (ou na cor da origem) só em 1 coisa por cena: um olho, um texto, um objeto.
- Música `misterio` ou `tensao`; efeitos `boom` e `whoosh` nas viradas.
