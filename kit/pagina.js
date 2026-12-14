// pagina.js — roda no Chromium depois do motor.js e do cenas.js. Desenha um quadro no tempo t.
(function () {
  let canvas, P, E;
  window.prepararPagina = function (estilo, palavras, projeto, escala) {
    canvas = document.getElementById('c');
    E = estilo; P = projeto;
    M.iniciar(canvas, estilo, escala);
    M.palavras = palavras || [];
    M.montarBlocos(M.palavras);
    M.projeto = projeto;
    if (!Array.isArray(window.CENAS) || !window.CENAS.length) throw new Error('cenas.js precisa definir CENAS = [ {ini, fim, desenhar(M, t, k)} , ... ]');
    window.CENAS.forEach((c, i) => {
      if (typeof c.desenhar !== 'function') throw new Error(`Cena ${i + 1} sem a função desenhar`);
      if (!(c.fim > c.ini)) throw new Error(`Cena ${i + 1}: fim (${c.fim}) precisa ser maior que ini (${c.ini})`);
    });
    return { cenas: window.CENAS.length, efeitos: coletarEfeitos() };
  };
  function coletarEfeitos() {
    const lista = [];
    window.CENAS.forEach((c) => (c.efeitos || []).forEach((e) => lista.push({ nome: e.nome, arquivo: e.arquivo, vol: e.vol, t: c.ini + (e.t || 0) })));
    return lista;
  }
  window.quadro = function (t) {
    M.t = t;
    M.limpar();
    const C = window.CENAS;
    let i = C.findIndex((c) => t >= c.ini && t < c.fim);
    if (i < 0) i = t < C[0].ini ? 0 : C.length - 1;
    const c = C[i], tl = t - c.ini, dur = c.fim - c.ini, k = M.clamp(tl / dur);
    const trans = c.transicao || E.transicao || 'corte';
    const ctx = M.ctx;
    ctx.save();
    if (trans === 'zoom') { const z = 1 + 0.1 * (1 - M.easeOut(M.entre(tl, 0, 0.35))); ctx.translate(M.W / 2, M.H / 2); ctx.scale(z, z); ctx.translate(-M.W / 2, -M.H / 2); }
    if (trans === 'deslize') ctx.translate((1 - M.easeOut(M.entre(tl, 0, 0.35))) * M.W * 0.25, 0);
    c.desenhar(M, tl, k, t);
    ctx.restore();
    M.reiniciarTransformacao();
    if (trans === 'fade' || trans === 'deslize') M.cortina(1 - M.entre(tl, 0, 0.3), 'fundo');
    if (trans === 'preto') M.cortina(1 - M.entre(tl, 0, 0.35), '#000000');
    if (typeof window.DEPOIS === 'function') { ctx.save(); window.DEPOIS(M, t); ctx.restore(); M.reiniciarTransformacao(); }
    if (!c.semLegenda) M.legenda(t);
    if (E.barra) M.barraDeProgresso(t / P.duracao, typeof E.barra === 'object' ? E.barra : {});
  };
  window.capturar = function (tempos, qualidade) {
    return tempos.map((t) => { window.quadro(t); return canvas.toDataURL('image/jpeg', qualidade || 0.92).slice(23); });
  };
})();
