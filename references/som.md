# Som

O `render.mjs` mistura sozinho: voz + música (que abaixa quando a voz fala) + efeitos, e normaliza para -14 LUFS.

## Música (`projeto.json` → `som.musica`)
- Sintetizada, sem direitos autorais: `{ "tipo": "suave" | "animada" | "tensao" | "misterio" | "triste" | "epica", "vol": 0.12 }`.
- Arquivo da própria pessoa (que ela tenha direito de usar): `{ "arquivo": "minha_musica.mp3", "vol": 0.15 }` (na pasta do vídeo; repete se for curta).
- Sem música: `"musica": null`.
- **Nunca** use a música do vídeo de origem nem baixe música de terceiros.
- Volume: 0.08 a 0.12 com voz rápida; 0.15 a 0.2 em vídeos calmos/dramáticos.

## Efeitos
Na cena: `efeitos: [{ nome: 'pop', t: 0.1, vol: 0.5 }]` (`t` relativo ao início da cena), ou em `projeto.json` →
`som.efeitos` com `t` absoluto.
Nomes: `pop` (algo aparece), `click`, `tic`, `whoosh` (passagem rápida, transição), `ding` (ideia), `sucesso`, `erro`,
`boom` (impacto, revelação), `dinheiro`, `subida`, `descida`, `tique_taque` (pressa).
Com moderação: 1 efeito a cada 2 a 4 s, nos momentos que importam. Se a origem não usa efeitos, não use.
