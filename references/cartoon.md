# Motor cartoon (pessoas com pele, cabelo e roupa)

Use quando a origem tem pessoinhas coloridas e simples, em vez de palitos.

- Personagem: `M.pessoa({ x, y: CHAO, altura: 620, pose, rosto, pele, camisa, calca, cabelo, corCabelo, falando })`.
  Mesmas poses e rostos do palito (`motor-api.md`). Devolve as mesmas juntas.
- Defina cada personagem **uma vez** no topo do cenas.js e reutilize, para não mudar de roupa entre cenas:
  ```js
  const ANA = { pele: '#f1c27d', camisa: '#e91e63', calca: '#37474f', cabelo: 'longo', corCabelo: '#4e342e' };
  // ...
  M.pessoa({ ...ANA, x: 400, y: CHAO, pose: 'explicando', rosto: 'feliz', falando: true });
  ```
- Tons de pele variados: `#f9d9bd`, `#f1c27d`, `#c68642`, `#8d5524`, `#5c3a21`.
- cores.json: fundos mais coloridos (`"fundo": {"tipo": "gradiente", "cor1": "#bfe3ff", "cor2": "#ffffff", "chao": 1350}`),
  `traco` não se aplica à pessoa (o contorno é proporcional).
- Cenários: monte com `M.objeto` (casa, arvore, predio, mesa...) e retângulos coloridos (parede, chão, janela).
- Rostos ficam maiores e mais visíveis que no palito: prefira closes (`altura: 900` com o chão fora da tela) nos momentos de emoção.
