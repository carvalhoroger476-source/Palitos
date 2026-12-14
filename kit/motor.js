// motor.js — biblioteca de desenho que roda dentro do Chromium (canvas 2D).
// Tudo fica em window.M. As cenas (cenas.js) usam só estas funções.
// Coordenadas em pixels do vídeo final (ex.: 1080 x 1920 em pé). Ângulos em graus.
(function () {
  const M = {};
  let ctx, W, H, E, base = 1;

  // ---------- início ----------
  M.iniciar = function (canvas, estilo, escala) {
    ctx = canvas.getContext('2d');
    base = escala || 1;
    W = Math.round(canvas.width / base);
    H = Math.round(canvas.height / base);
    E = estilo || {};
    E.cores = Object.assign({ fundo: '#ffffff', boneco: '#111111', destaque: '#e53935', texto: '#111111', secundaria: '#1e88e5', pele: '#f2c9a0' }, E.cores || {});
    E.legenda = Object.assign({ ligada: true, posY: 0.70, tam: 82, cor: '#ffffff', contorno: '#000000', contornoLarg: 14, destaque: '#ffe14d', caixa: null, palavras: 3, maiusculas: true }, E.legenda || {});
    M.ctx = ctx; M.W = W; M.H = H; M.estilo = E;
    M.fonte = E.fonte || '"Arial Black", "Montserrat", "Liberation Sans", Arial, sans-serif';
    M.t = 0;
  };
  M.cor = (c) => (c && E.cores[c]) || c || E.cores.boneco;
  M.reiniciarTransformacao = () => ctx.setTransform(base, 0, 0, base, 0, 0);

  // ---------- matemática e tempo ----------
  M.clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  M.lerp = (a, b, k) => a + (b - a) * k;
  M.entre = (t, a, b) => M.clamp((t - a) / (b - a));
  M.ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  M.easeOut = (k) => 1 - Math.pow(1 - k, 3);
  M.easeIn = (k) => k * k * k;
  M.easeBack = (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
  // 0→1 suave entre t0 e t0+dur (com "pulo" opcional)
  M.surge = (t, t0 = 0, dur = 0.35, pulo = true) => { const k = M.entre(t, t0, t0 + dur); return pulo ? M.easeBack(k) : M.easeOut(k); };
  M.mover = (t, t0, dur, a, b) => M.lerp(a, b, M.ease(M.entre(t, t0, t0 + dur)));
  M.onda = (t, freq = 1, amp = 1, fase = 0) => Math.sin((t * freq + fase) * Math.PI * 2) * amp;
  M.rand = (seed) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; };
  const rad = (g) => (g * Math.PI) / 180;
  const dir = (g) => [Math.sin(rad(g)), Math.cos(rad(g))]; // 0 = para baixo, 90 = direita, 180 = cima

  // ---------- transformações ----------
  // M.com({x,y,rot,escala,alpha}, () => {...}) desenha algo deslocado/girado/escalado
  M.com = function (o, fn) {
    ctx.save();
    if (o.x || o.y) ctx.translate(o.x || 0, o.y || 0);
    if (o.rot) ctx.rotate(rad(o.rot));
    if (o.escala != null) ctx.scale(o.escala, o.escala);
    if (o.alpha != null) ctx.globalAlpha *= M.clamp(o.alpha);
    fn();
    ctx.restore();
  };
  // Câmera: zoom em torno de (cx, cy) e tremor
  M.camera = function (o, fn) {
    ctx.save();
    const z = o.zoom || 1, cx = o.cx != null ? o.cx : W / 2, cy = o.cy != null ? o.cy : H / 2;
    let dx = o.dx || 0, dy = o.dy || 0;
    if (o.tremor) { dx += Math.sin(M.t * 71) * o.tremor; dy += Math.cos(M.t * 53) * o.tremor; }
    ctx.translate(W / 2 + dx, H / 2 + dy); ctx.scale(z, z); ctx.translate(-cx, -cy);
    fn();
    ctx.restore();
  };

  // ---------- básicos ----------
  M.limpar = function (cor) { M.reiniciarTransformacao(); ctx.globalAlpha = 1; ctx.fillStyle = M.cor(cor || 'fundo'); ctx.fillRect(0, 0, W, H); };
  const tinta = (o, padraoLarg) => { ctx.strokeStyle = M.cor(o.cor); ctx.lineWidth = o.larg || padraoLarg || 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; };
  M.linha = function (x1, y1, x2, y2, o = {}) { tinta(o); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  M.caminho = function (pts, o = {}) {
    tinta(o); ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    if (o.fechar) ctx.closePath();
    if (o.preencher) { ctx.fillStyle = M.cor(o.preencher); ctx.fill(); }
    if (o.larg !== 0) ctx.stroke();
  };
  M.circulo = function (x, y, r, o = {}) {
    ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2);
    if (o.preencher) { ctx.fillStyle = M.cor(o.preencher); ctx.fill(); }
    if (o.larg !== 0 && (o.cor || !o.preencher)) { tinta(o); ctx.stroke(); }
  };
  M.retangulo = function (x, y, w, h, o = {}) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, o.raio || 0); else ctx.rect(x, y, w, h);
    if (o.preencher) { ctx.fillStyle = M.cor(o.preencher); ctx.fill(); }
    if (o.larg !== 0 && (o.cor || !o.preencher)) { tinta(o); ctx.stroke(); }
  };
  M.cortina = function (alpha, cor) { if (alpha <= 0) return; ctx.save(); M.reiniciarTransformacao(); ctx.globalAlpha = M.clamp(alpha); ctx.fillStyle = M.cor(cor || 'fundo'); ctx.fillRect(0, 0, W, H); ctx.restore(); };

  // Seta que se desenha (progresso 0..1)
  M.seta = function (x1, y1, x2, y2, o = {}) {
    const k = o.progresso == null ? 1 : M.clamp(o.progresso);
    if (k <= 0) return;
    const xe = M.lerp(x1, x2, k), ye = M.lerp(y1, y2, k), larg = o.larg || 10;
    tinta(o, 10);
    ctx.beginPath(); ctx.moveTo(x1, y1);
    if (o.curva) { const mx = (x1 + xe) / 2 + o.curva, my = (y1 + ye) / 2 - Math.abs(o.curva); ctx.quadraticCurveTo(mx, my, xe, ye); } else ctx.lineTo(xe, ye);
    ctx.stroke();
    const ang = Math.atan2(ye - y1, xe - x1), p = larg * 3.2;
    ctx.beginPath(); ctx.moveTo(xe - p * Math.cos(ang - 0.5), ye - p * Math.sin(ang - 0.5)); ctx.lineTo(xe, ye); ctx.lineTo(xe - p * Math.cos(ang + 0.5), ye - p * Math.sin(ang + 0.5)); ctx.stroke();
  };

  // ---------- texto ----------
  function quebrar(str, largura) {
    if (!largura) return String(str).split('\n');
    const linhas = [];
    String(str).split('\n').forEach((par) => {
      let atual = '';
      par.split(' ').forEach((p) => { const teste = atual ? atual + ' ' + p : p; if (ctx.measureText(teste).width > largura && atual) { linhas.push(atual); atual = p; } else atual = teste; });
      linhas.push(atual);
    });
    return linhas;
  }
  // M.texto("Oi", x, y, {tam, cor, peso, alinhar, contorno, contornoLarg, largura, entrelinha, fonte, base, caixa, caixaCor})
  M.texto = function (str, x, y, o = {}) {
    const tam = o.tam || 64;
    ctx.save();
    ctx.font = `${o.peso || 900} ${tam}px ${o.fonte || M.fonte}`;
    ctx.textAlign = o.alinhar || 'center';
    ctx.textBaseline = o.base || 'middle';
    const linhas = quebrar(o.maiusculas ? String(str).toUpperCase() : str, o.largura);
    const lh = tam * (o.entrelinha || 1.15), y0 = y - ((linhas.length - 1) * lh) / 2;
    if (o.caixa) {
      const larg = Math.max(...linhas.map((l) => ctx.measureText(l).width)) + tam * 0.8, alt = linhas.length * lh + tam * 0.5;
      const bx = ctx.textAlign === 'center' ? x - larg / 2 : ctx.textAlign === 'left' ? x - tam * 0.4 : x - larg + tam * 0.4;
      M.retangulo(bx, y - alt / 2, larg, alt, { raio: tam * 0.3, preencher: o.caixa, larg: 0 });
    }
    linhas.forEach((l, i) => {
      const ly = y0 + i * lh;
      if (o.contorno) { ctx.strokeStyle = M.cor(o.contorno); ctx.lineWidth = o.contornoLarg || tam * 0.18; ctx.lineJoin = 'round'; ctx.strokeText(l, x, ly); }
      ctx.fillStyle = M.cor(o.cor || 'texto'); ctx.fillText(l, x, ly);
    });
    ctx.restore();
    return linhas.length * lh;
  };
  // Texto que aparece letra a letra (máquina de escrever)
  M.digitar = function (str, x, y, t, o = {}) { const n = Math.floor(M.clamp(t * (o.velocidade || 25), 0, str.length)); return M.texto(str.slice(0, n), x, y, o); };

  // Balão de fala. ponta = {x, y} para onde o rabinho aponta (a boca do boneco)
  M.balao = function (str, x, y, o = {}) {
    const tam = o.tam || 52, larg = o.largura || 640;
    ctx.save();
    ctx.font = `${o.peso || 800} ${tam}px ${o.fonte || M.fonte}`;
    const linhas = quebrar(str, larg - tam);
    const w = Math.min(larg, Math.max(...linhas.map((l) => ctx.measureText(l).width)) + tam * 1.2), h = linhas.length * tam * 1.2 + tam * 0.9;
    const bx = x - w / 2, by = y - h / 2, lw = o.larg || 7;
    ctx.restore();
    if (o.ponta) {
      const px = o.ponta.x, py = o.ponta.y, cx = M.clamp(px, bx + w * 0.25, bx + w * 0.75), cy = py > y ? by + h - lw : by + lw;
      M.caminho([[cx - tam * 0.45, cy], [px, py], [cx + tam * 0.45, cy]], { cor: o.cor || 'boneco', larg: lw, preencher: o.fundo || '#ffffff', fechar: true });
    }
    M.retangulo(bx, by, w, h, { raio: Math.min(h / 2, tam), preencher: o.fundo || '#ffffff', cor: o.cor || 'boneco', larg: lw });
    if (o.ponta) { const px = o.ponta.x, py = o.ponta.y, cx = M.clamp(px, bx + w * 0.25, bx + w * 0.75), cy = py > y ? by + h - lw : by + lw; M.retangulo(cx - tam * 0.42, cy - lw * 1.2, tam * 0.84, lw * 2.4, { preencher: o.fundo || '#ffffff', larg: 0 }); }
    M.texto(linhas.join('\n'), x, y, { tam, cor: o.corTexto || 'texto', peso: o.peso || 800, entrelinha: 1.2 });
  };
  // Nuvem de pensamento
  M.pensamento = function (str, x, y, o = {}) {
    const tam = o.tam || 48, r = o.raio || 200;
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; M.circulo(x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 0.62, r * 0.42, { preencher: '#ffffff', cor: o.cor || 'boneco', larg: 6 }); }
    M.circulo(x, y, r * 1.0, { preencher: '#ffffff', larg: 0 }); ctx.save(); ctx.scale(1, 1); ctx.restore();
    M.retangulo(x - r * 1.1, y - r * 0.55, r * 2.2, r * 1.1, { preencher: '#ffffff', larg: 0, raio: r * 0.5 });
    if (o.ponta) { const dx = o.ponta.x - x, dy = o.ponta.y - y; [0.62, 0.78, 0.9].forEach((k, i) => M.circulo(x + dx * k, y + dy * k, 22 - i * 6, { preencher: '#ffffff', cor: o.cor || 'boneco', larg: 5 })); }
    if (str) M.texto(str, x, y, { tam, largura: r * 2, cor: 'texto', peso: 800 });
  };

  // ---------- poses ----------
  // Cada pose: tronco, cabeca, bE/aE (braço esquerdo da tela: braço e antebraço), bD/aD, pE/cE (perna: coxa e canela), pD/cD,
  // pulo (fração da altura), quadril (altura fixa do quadril, p/ sentar), rot (gira o corpo todo, p/ deitar)
  const P = {
    em_pe: { tronco: 0, cabeca: 0, bE: -14, aE: 4, bD: 14, aD: -4, pE: -9, cE: 0, pD: 9, cD: 0 },
    bracos_cima: { tronco: 0, cabeca: 0, bE: -150, aE: -10, bD: 150, aD: 10, pE: -12, cE: 0, pD: 12, cD: 0 },
    comemorando: { tronco: 0, cabeca: -5, bE: -135, aE: -25, bD: 135, aD: 25, pE: -14, cE: 0, pD: 14, cD: 0 },
    apontando: { tronco: 0, cabeca: 5, bE: -14, aE: 4, bD: 95, aD: 0, pE: -9, cE: 0, pD: 9, cD: 0 },
    apontando_cima: { tronco: 0, cabeca: -10, bE: -14, aE: 4, bD: 155, aD: 5, pE: -9, cE: 0, pD: 9, cD: 0 },
    maos_na_cintura: { tronco: 0, cabeca: 0, bE: -50, aE: 95, bD: 50, aD: -95, pE: -12, cE: 0, pD: 12, cD: 0 },
    bracos_cruzados: { tronco: 0, cabeca: 0, bE: -20, aE: -105, bD: 20, aD: 105, pE: -9, cE: 0, pD: 9, cD: 0 },
    pensando: { tronco: 0, cabeca: 8, bE: -10, aE: 0, bD: 25, aD: 140, pE: -9, cE: 0, pD: 9, cD: 0 },
    triste: { tronco: 6, cabeca: 22, bE: -6, aE: 0, bD: 6, aD: 0, pE: -6, cE: 0, pD: 6, cD: 0 },
    assustado: { tronco: -4, cabeca: -6, bE: -120, aE: -40, bD: 120, aD: 40, pE: -16, cE: 6, pD: 16, cD: -6 },
    encolhido: { tronco: 8, cabeca: 15, bE: -30, aE: -120, bD: 30, aD: 120, pE: -12, cE: 25, pD: 12, cD: -25, pulo: -0.04 },
    celular: { tronco: 0, cabeca: 18, bE: -20, aE: -100, bD: 20, aD: 100, pE: -9, cE: 0, pD: 9, cD: 0 },
    mao_na_cabeca: { tronco: 0, cabeca: 8, bE: -14, aE: 4, bD: 140, aD: 80, pE: -9, cE: 0, pD: 9, cD: 0 },
    explicando: { tronco: 0, cabeca: 0, bE: -40, aE: -60, bD: 40, aD: 60, pE: -10, cE: 0, pD: 10, cD: 0 },
    // de perfil (vire com virado:-1 para olhar para a esquerda)
    sentado: { tronco: -4, cabeca: 0, bE: 30, aE: 60, bD: 40, aD: 50, pE: 90, cE: -90, pD: 85, cD: -85, quadril: 0.24 },
    caido: { tronco: 0, cabeca: 0, bE: -60, aE: 0, bD: 60, aD: 0, pE: -15, cE: 0, pD: 15, cD: 0, rot: 90 },
    ajoelhado: { tronco: 10, cabeca: 15, bE: -5, aE: 0, bD: 10, aD: 0, pE: 90, cE: -90, pD: 0, cD: 0, quadril: 0.21 },
  };
  const CAMPOS = ['tronco', 'cabeca', 'bE', 'aE', 'bD', 'aD', 'pE', 'cE', 'pD', 'cD', 'pulo', 'quadril', 'rot'];
  M.poses = P;
  // mistura duas poses (k 0..1). Aceita nome ou objeto.
  M.mistura = function (a, b, k) {
    a = typeof a === 'string' ? P[a] : a; b = typeof b === 'string' ? P[b] : b; k = M.ease(M.clamp(k));
    const r = {};
    CAMPOS.forEach((c) => {
      const va = a[c], vb = b[c];
      if (va == null && vb == null) return;
      if (c === 'quadril') { if (va != null && vb != null) r[c] = M.lerp(va, vb, k); else r[c] = k < 0.5 ? va : vb; return; }
      r[c] = M.lerp(va || 0, vb || 0, k);
    });
    return r;
  };
  // poses animadas (dependem do tempo)
  M.andando = (t, vel = 1) => { const s = Math.sin(t * Math.PI * 2 * 1.6 * vel); return { tronco: 3, cabeca: 0, bE: -s * 28, aE: -12, bD: s * 28, aD: -12, pE: s * 26, cE: Math.max(0, -s) * 30, pD: -s * 26, cD: Math.max(0, s) * 30, pulo: Math.abs(Math.cos(t * Math.PI * 2 * 1.6 * vel)) * 0.012 }; };
  M.correndo = (t, vel = 1) => { const s = Math.sin(t * Math.PI * 2 * 2.6 * vel); return { tronco: 14, cabeca: 0, bE: -s * 55, aE: -75, bD: s * 55, aD: -75, pE: s * 48, cE: Math.max(0, -s) * 70 + 10, pD: -s * 48, cD: Math.max(0, s) * 70 + 10, pulo: Math.abs(Math.cos(t * Math.PI * 2 * 2.6 * vel)) * 0.04 }; };
  M.acenando = (t) => Object.assign({}, P.em_pe, { bD: 140, aD: 15 + Math.sin(t * Math.PI * 2 * 2.2) * 30 });
  M.pulando = (t, freq = 1.6) => { const s = Math.abs(Math.sin(t * Math.PI * freq)); return Object.assign({}, P.comemorando, { pulo: s * 0.12, cE: (1 - s) * 30, cD: -(1 - s) * 30 }); };
  M.tremendo = (t, pose = 'assustado') => { const p = Object.assign({}, typeof pose === 'string' ? P[pose] : pose); p.tronco = (p.tronco || 0) + Math.sin(t * 90) * 2; return p; };
  M.falandoGesto = (t) => M.mistura('explicando', 'em_pe', (Math.sin(t * 2.4) + 1) / 2);

  // ---------- esqueleto ----------
  // Calcula as juntas. x,y = ponto no chão sob o boneco. h = altura em pé.
  function esqueleto(x, y, h, p) {
    const L = { coxa: 0.21 * h, canela: 0.21 * h, tronco: 0.31 * h, pescoco: 0.035 * h, r: 0.115 * h, braco: 0.165 * h, ante: 0.16 * h };
    const pE = p.pE || 0, pD = p.pD || 0, cE = pE + (p.cE || 0), cD = pD + (p.cD || 0);
    const jE = dir(pE), jD = dir(pD), kE = dir(cE), kD = dir(cD);
    const peE = [jE[0] * L.coxa + kE[0] * L.canela, jE[1] * L.coxa + kE[1] * L.canela];
    const peD = [jD[0] * L.coxa + kD[0] * L.canela, jD[1] * L.coxa + kD[1] * L.canela];
    let hy = p.quadril != null ? y - p.quadril * h : y - Math.max(peE[1], peD[1]);
    hy -= (p.pulo || 0) * h;
    const q = [x, hy];
    const tr = rad(p.tronco || 0), pesc = [q[0] + Math.sin(tr) * L.tronco, q[1] - Math.cos(tr) * L.tronco];
    const ombro = [q[0] + Math.sin(tr) * L.tronco * 0.86, q[1] - Math.cos(tr) * L.tronco * 0.86];
    const cab = rad((p.tronco || 0) + (p.cabeca || 0) * 0.35), cc = [pesc[0] + Math.sin(cab) * (L.pescoco + L.r), pesc[1] - Math.cos(cab) * (L.pescoco + L.r)];
    const brE = dir(p.bE || 0), brD = dir(p.bD || 0), anE = dir((p.bE || 0) + (p.aE || 0)), anD = dir((p.bD || 0) + (p.aD || 0));
    const cotE = [ombro[0] + brE[0] * L.braco, ombro[1] + brE[1] * L.braco], cotD = [ombro[0] + brD[0] * L.braco, ombro[1] + brD[1] * L.braco];
    return {
      L, quadril: q, pescoco: pesc, ombro, cabeca: cc, raio: L.r,
      cotoveloE: cotE, maoE: [cotE[0] + anE[0] * L.ante, cotE[1] + anE[1] * L.ante],
      cotoveloD: cotD, maoD: [cotD[0] + anD[0] * L.ante, cotD[1] + anD[1] * L.ante],
      joelhoE: [q[0] + jE[0] * L.coxa, q[1] + jE[1] * L.coxa], peE: [q[0] + peE[0], q[1] + peE[1]],
      joelhoD: [q[0] + jD[0] * L.coxa, q[1] + jD[1] * L.coxa], peD: [q[0] + peD[0], q[1] + peD[1]],
    };
  }

  // ---------- rostos ----------
  // r = raio da cabeça; cor = cor do traço do rosto; olhar = -1..1 (para onde olha)
  M.rosto = function (cx, cy, r, expr, o = {}) {
    if (!expr || expr === 'nenhum') return;
    const cor = o.cor, lw = Math.max(2, r * 0.11), ox = (o.olhar || 0) * r * 0.25, falando = o.falando;
    const olho = (x, y, s = 1) => M.circulo(cx + x * r + ox, cy + y * r, r * 0.1 * s, { preencher: cor, larg: 0 });
    const arco = (x, y, rr, a0, a1, w = lw) => { ctx.strokeStyle = cor; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx + x * r + ox, cy + y * r, rr * r, a0, a1); ctx.stroke(); };
    const reta = (x1, y1, x2, y2) => M.linha(cx + x1 * r + ox, cy + y1 * r, cx + x2 * r + ox, cy + y2 * r, { cor, larg: lw });
    const bocaAberta = (w, h) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.ellipse(cx + ox, cy + 0.38 * r, w * r, h * r, 0, 0, Math.PI * 2); ctx.fill(); };
    const pi = Math.PI;
    switch (expr) {
      case 'feliz': olho(-0.35, -0.12); olho(0.35, -0.12); if (falando && Math.sin(M.t * 22) > 0) bocaAberta(0.2, 0.14); else arco(0, 0.12, 0.38, 0.2 * pi, 0.8 * pi); break;
      case 'muito_feliz': arco(-0.35, -0.05, 0.14, 1.1 * pi, 1.9 * pi); arco(0.35, -0.05, 0.14, 1.1 * pi, 1.9 * pi); ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(cx + ox, cy + 0.22 * r, 0.36 * r, 0, pi); ctx.fill(); break;
      case 'triste': olho(-0.35, -0.08); olho(0.35, -0.08); reta(-0.55, -0.42, -0.2, -0.32); reta(0.55, -0.42, 0.2, -0.32); arco(0, 0.62, 0.3, 1.2 * pi, 1.8 * pi); break;
      case 'chorando': olho(-0.35, -0.08); olho(0.35, -0.08); arco(0, 0.62, 0.3, 1.2 * pi, 1.8 * pi); { const k = (M.t * 1.5) % 1; M.circulo(cx - 0.4 * r + ox, cy + (0.1 + k * 0.6) * r, r * 0.08, { preencher: '#4fa3ff', larg: 0 }); } break;
      case 'bravo': olho(-0.32, -0.05); olho(0.32, -0.05); reta(-0.6, -0.4, -0.15, -0.22); reta(0.6, -0.4, 0.15, -0.22); reta(-0.25, 0.45, 0.25, 0.45); break;
      case 'surpreso': M.circulo(cx - 0.35 * r + ox, cy - 0.12 * r, r * 0.17, { cor, larg: lw }); M.circulo(cx + 0.35 * r + ox, cy - 0.12 * r, r * 0.17, { cor, larg: lw }); olho(-0.35, -0.12, 0.8); olho(0.35, -0.12, 0.8); M.circulo(cx + ox, cy + 0.42 * r, r * 0.16, { cor, larg: lw }); break;
      case 'assustado': M.circulo(cx - 0.35 * r + ox, cy - 0.12 * r, r * 0.18, { cor, larg: lw }); M.circulo(cx + 0.35 * r + ox, cy - 0.12 * r, r * 0.18, { cor, larg: lw }); olho(-0.35, -0.08, 0.6); olho(0.35, -0.08, 0.6); M.caminho([[-0.3, 0.45], [-0.15, 0.38], [0, 0.45], [0.15, 0.38], [0.3, 0.45]].map(([a, b]) => [cx + a * r + ox, cy + b * r]), { cor, larg: lw }); break;
      case 'pensando': olho(-0.25, -0.25); olho(0.42, -0.25); reta(-0.05, 0.42, 0.3, 0.36); break;
      case 'desconfiado': reta(-0.5, -0.12, -0.2, -0.12); reta(0.2, -0.12, 0.5, -0.12); olho(-0.35, -0.05, 0.8); olho(0.35, -0.05, 0.8); reta(-0.2, 0.42, 0.25, 0.38); break;
      case 'dormindo': reta(-0.5, -0.08, -0.2, -0.08); reta(0.2, -0.08, 0.5, -0.08); M.circulo(cx + ox, cy + 0.42 * r, r * 0.1, { cor, larg: lw }); M.texto('z', cx + r * 1.3, cy - r * (1 + ((M.t * 0.8) % 1) * 0.6), { tam: r * 0.7, cor }); break;
      case 'neutro': default: olho(-0.35, -0.1); olho(0.35, -0.1); if (falando && Math.sin(M.t * 22) > 0) bocaAberta(0.16, 0.12); else reta(-0.2, 0.4, 0.2, 0.4); break;
    }
  };

  // ---------- boneco palito ----------
  // M.boneco({x, y, altura, pose, rosto, cor, larg, cabeca:'vazia'|'cheia', virado:1|-1, olhar, falando, alpha, silhueta, brilho})
  // Devolve as juntas (mãos, cabeça...) para você prender objetos nelas.
  M.boneco = function (o = {}) {
    const h = o.altura || 600, x = o.x != null ? o.x : W / 2, y = o.y != null ? o.y : H * 0.75;
    let p = o.pose || 'em_pe'; p = typeof p === 'string' ? P[p] || P.em_pe : p;
    const cor = M.cor(o.cor || 'boneco');
    const silh = o.silhueta || E.silhueta;
    const larg = (o.larg || (E.traco || 10) * (h / 600)) * (silh ? 1.7 : 1);
    const cheia = (o.cabeca || E.cabeca || 'vazia') === 'cheia' || silh;
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= M.clamp(o.alpha);
    ctx.translate(x, y);
    if (p.rot) { ctx.translate(0, -h * 0.06); ctx.rotate(rad(p.rot)); }
    if ((o.virado || 1) < 0) ctx.scale(-1, 1);
    if (o.escalaY) ctx.scale(1, o.escalaY);
    if (o.brilho) { ctx.shadowColor = M.cor(o.brilho); ctx.shadowBlur = larg * 3; }
    const j = esqueleto(0, 0, h, p);
    ctx.strokeStyle = cor; ctx.lineWidth = larg; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const seg = (...pts) => { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); };
    seg(j.peE, j.joelhoE, j.quadril, j.joelhoD, j.peD);
    seg(j.quadril, j.pescoco);
    seg(j.maoE, j.cotoveloE, j.ombro, j.cotoveloD, j.maoD);
    ctx.beginPath(); ctx.arc(j.cabeca[0], j.cabeca[1], j.raio, 0, Math.PI * 2);
    if (cheia) { ctx.fillStyle = cor; ctx.fill(); } else { ctx.fillStyle = M.cor(o.corCabeca || 'fundo'); ctx.fill(); ctx.stroke(); }
    ctx.shadowBlur = 0;
    const expr = o.rosto != null ? o.rosto : silh ? 'nenhum' : E.rosto || 'neutro';
    if (!silh) M.rosto(j.cabeca[0], j.cabeca[1], j.raio, expr, { cor: cheia ? M.cor('fundo') : cor, olhar: o.olhar, falando: o.falando });
    if (o.chapeu) M.chapeu(j.cabeca[0], j.cabeca[1], j.raio, o.chapeu, o.corChapeu);
    ctx.restore();
    // juntas em coordenadas da tela (aproximação sem rotação de corpo)
    const s = (o.virado || 1) < 0 ? -1 : 1, tela = (q) => [x + q[0] * s, y + q[1]];
    const r = {}; Object.keys(j).forEach((k) => { if (Array.isArray(j[k])) r[k] = tela(j[k]); }); r.raio = j.raio;
    return r;
  };
  // Acessórios simples na cabeça
  M.chapeu = function (cx, cy, r, tipo, cor) {
    cor = M.cor(cor || 'destaque');
    if (tipo === 'bone') { ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(cx, cy - r * 0.15, r * 1.02, Math.PI, 0); ctx.fill(); ctx.fillRect(cx, cy - r * 0.25, r * 1.4, r * 0.22); }
    else if (tipo === 'cartola') { ctx.fillStyle = cor; ctx.fillRect(cx - r * 1.2, cy - r * 1.05, r * 2.4, r * 0.2); ctx.fillRect(cx - r * 0.7, cy - r * 2.1, r * 1.4, r * 1.1); }
    else if (tipo === 'coroa') { M.caminho([[cx - r * 0.8, cy - r * 0.9], [cx - r * 0.8, cy - r * 1.6], [cx - r * 0.4, cy - r * 1.2], [cx, cy - r * 1.7], [cx + r * 0.4, cy - r * 1.2], [cx + r * 0.8, cy - r * 1.6], [cx + r * 0.8, cy - r * 0.9]], { preencher: '#ffc928', cor: '#b8860b', larg: r * 0.08, fechar: true }); }
    else if (tipo === 'gravata') { /* gravata é no corpo: use M.objeto('gravata') */ }
  };

  // ---------- pessoa cartoon (motor "cartoon") ----------
  // M.pessoa({x, y, altura, pose, rosto, pele, camisa, calca, cabelo:'curto'|'longo'|'careca'|'coque', corCabelo, virado, falando, olhar})
  M.pessoa = function (o = {}) {
    const h = o.altura || 600, x = o.x != null ? o.x : W / 2, y = o.y != null ? o.y : H * 0.75;
    let p = o.pose || 'em_pe'; p = typeof p === 'string' ? P[p] || P.em_pe : p;
    const pele = M.cor(o.pele || 'pele'), camisa = M.cor(o.camisa || 'secundaria'), calca = M.cor(o.calca || '#34495e'), contorno = M.cor(o.contorno || '#1b1b1b');
    ctx.save(); ctx.translate(x, y); if (p.rot) { ctx.translate(0, -h * 0.06); ctx.rotate(rad(p.rot)); } if ((o.virado || 1) < 0) ctx.scale(-1, 1);
    const j = esqueleto(0, 0, h, p), gross = h * 0.075;
    const membro = (pts, cor, w) => { ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = contorno; ctx.lineWidth = w + h * 0.016; ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); ctx.strokeStyle = cor; ctx.lineWidth = w; ctx.stroke(); };
    membro([j.peE, j.joelhoE, j.quadril], calca, gross); membro([j.peD, j.joelhoD, j.quadril], calca, gross);
    // sapatos
    [j.peE, j.peD].forEach((q) => { ctx.fillStyle = contorno; ctx.beginPath(); ctx.ellipse(q[0] + h * 0.02, q[1], h * 0.045, h * 0.022, 0, 0, Math.PI * 2); ctx.fill(); });
    // tronco
    const tr = rad(p.tronco || 0); ctx.save(); ctx.translate(j.quadril[0], j.quadril[1]); ctx.rotate(tr);
    ctx.fillStyle = camisa; ctx.strokeStyle = contorno; ctx.lineWidth = h * 0.012; ctx.beginPath(); ctx.roundRect(-h * 0.085, -j.L.tronco * 1.02, h * 0.17, j.L.tronco * 1.05, h * 0.05); ctx.fill(); ctx.stroke(); ctx.restore();
    membro([j.ombro, j.cotoveloE, j.maoE], camisa, gross * 0.85); membro([j.ombro, j.cotoveloD, j.maoD], camisa, gross * 0.85);
    [j.maoE, j.maoD].forEach((q) => M.circulo(q[0], q[1], h * 0.03, { preencher: pele, cor: contorno, larg: h * 0.008 }));
    // cabeça
    const [cx, cy] = j.cabeca, r = j.raio * 1.05;
    const cab = o.cabelo || 'curto', cc = M.cor(o.corCabelo || '#3b2a1e');
    if (cab === 'longo') { ctx.fillStyle = cc; ctx.beginPath(); ctx.roundRect(cx - r * 1.1, cy - r * 0.9, r * 2.2, r * 2.0, r * 0.6); ctx.fill(); }
    M.circulo(cx, cy, r, { preencher: pele, cor: contorno, larg: h * 0.01 });
    if (cab === 'curto' || cab === 'longo' || cab === 'coque') { ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(cx, cy - r * 0.05, r * 1.03, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fill(); }
    if (cab === 'coque') M.circulo(cx, cy - r * 1.15, r * 0.38, { preencher: cc, larg: 0 });
    const expr = o.rosto || 'feliz';
    M.rosto(cx, cy + r * 0.1, r * 0.9, expr, { cor: contorno, olhar: o.olhar, falando: o.falando });
    ctx.restore();
    const s = (o.virado || 1) < 0 ? -1 : 1, tela = (q) => [x + q[0] * s, y + q[1]];
    const out = {}; Object.keys(j).forEach((k) => { if (Array.isArray(j[k])) out[k] = tela(j[k]); }); out.raio = j.raio; return out;
  };

  // ---------- fundos ----------
  // tipos: liso, chao, gradiente, papel, escuro, quadriculado, ceu
  M.fundo = function (o = {}) {
    const f = Object.assign({}, E.fundo || {}, o), tipo = f.tipo || 'liso';
    M.limpar(f.cor || 'fundo');
    if (tipo === 'gradiente' || tipo === 'ceu') {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, f.cor1 || (tipo === 'ceu' ? '#8fd3ff' : M.cor('fundo'))); g.addColorStop(1, f.cor2 || (tipo === 'ceu' ? '#e8f7ff' : '#dddddd'));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else if (tipo === 'escuro') {
      const g = ctx.createRadialGradient(W / 2, H * (f.luzY || 0.45), 10, W / 2, H * (f.luzY || 0.45), Math.max(W, H) * 0.7);
      g.addColorStop(0, f.cor1 || '#3a3f55'); g.addColorStop(1, f.cor2 || '#07080c'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else if (tipo === 'papel') {
      const rnd = M.rand(7); ctx.globalAlpha = 0.05; for (let i = 0; i < 600; i++) { ctx.fillStyle = rnd() > 0.5 ? '#000' : '#fff'; ctx.fillRect(rnd() * W, rnd() * H, 3, 3); } ctx.globalAlpha = 1;
    } else if (tipo === 'quadriculado') {
      ctx.strokeStyle = M.cor(f.corLinha || '#dfe6ee'); ctx.lineWidth = 2; const s = f.passo || 60; ctx.beginPath(); for (let x = 0; x <= W; x += s) { ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = 0; y <= H; y += s) { ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke();
    }
    if (f.chao != null || tipo === 'chao') M.linha(0, f.chao != null ? f.chao : H * 0.75, W, f.chao != null ? f.chao : H * 0.75, { cor: f.corChao || 'boneco', larg: f.largChao || 6 });
  };

  // ---------- objetos (desenho de linha) ----------
  // M.objeto(nome, x, y, tam, {cor, destaque, rot, alpha}) — x,y = centro. tam = tamanho aproximado em px.
  M.objetos = {};
  const O = M.objetos;
  O.casa = (s, c, d) => { M.caminho([[-0.5, -0.05], [0, -0.5], [0.5, -0.05]].map(q => [q[0] * s, q[1] * s]), { cor: c, larg: s * 0.035, preencher: d }); M.retangulo(-0.4 * s, -0.05 * s, 0.8 * s, 0.55 * s, { cor: c, larg: s * 0.035, preencher: '#ffffff' }); M.retangulo(-0.1 * s, 0.2 * s, 0.2 * s, 0.3 * s, { cor: c, larg: s * 0.03 }); M.retangulo(0.17 * s, 0.05 * s, 0.15 * s, 0.13 * s, { cor: c, larg: s * 0.025 }); };
  O.predio = (s, c, d) => { M.retangulo(-0.3 * s, -0.5 * s, 0.6 * s, s, { cor: c, larg: s * 0.03, preencher: '#ffffff' }); for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) M.retangulo((-0.2 + k * 0.25) * s, (-0.4 + i * 0.22) * s, 0.15 * s, 0.12 * s, { preencher: d || c, larg: 0 }); };
  O.arvore = (s, c, d) => { M.retangulo(-0.06 * s, 0.05 * s, 0.12 * s, 0.45 * s, { preencher: '#8d5a3b', larg: 0 }); M.circulo(0, -0.15 * s, 0.32 * s, { preencher: d || '#4caf50', cor: c, larg: s * 0.025 }); };
  O.nuvem = (s, c) => { [[-0.25, 0.05, 0.2], [0, -0.08, 0.26], [0.25, 0.05, 0.2]].forEach(([a, b, r]) => M.circulo(a * s, b * s, r * s, { preencher: '#ffffff', cor: c, larg: s * 0.025 })); M.retangulo(-0.25 * s, 0, 0.5 * s, 0.24 * s, { preencher: '#ffffff', larg: 0 }); M.linha(-0.45 * s, 0.24 * s, 0.45 * s, 0.24 * s, { cor: c, larg: s * 0.025 }); };
  O.sol = (s, c, d) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + M.t * 0.3; M.linha(Math.cos(a) * 0.32 * s, Math.sin(a) * 0.32 * s, Math.cos(a) * 0.48 * s, Math.sin(a) * 0.48 * s, { cor: d || '#ffb300', larg: s * 0.04 }); } M.circulo(0, 0, 0.25 * s, { preencher: d || '#ffc928', larg: 0 }); };
  O.lua = (s) => { M.circulo(0, 0, 0.4 * s, { preencher: '#f5e9a8', larg: 0 }); M.circulo(0.18 * s, -0.1 * s, 0.34 * s, { preencher: M.cor('fundo'), larg: 0 }); };
  O.moeda = (s, c, d) => { M.circulo(0, 0, 0.45 * s, { preencher: d || '#ffc928', cor: '#c79100', larg: s * 0.05 }); M.texto('$', 0, 0.02 * s, { tam: 0.55 * s, cor: '#c79100' }); };
  O.dinheiro = (s, c, d) => { M.retangulo(-0.5 * s, -0.25 * s, s, 0.5 * s, { preencher: d || '#7bc67b', cor: '#2e7d32', larg: s * 0.03, raio: s * 0.04 }); M.circulo(0, 0, 0.14 * s, { cor: '#2e7d32', larg: s * 0.03 }); M.texto('$', 0, 0.01 * s, { tam: 0.2 * s, cor: '#2e7d32' }); };
  O.celular = (s, c, d) => { M.retangulo(-0.28 * s, -0.5 * s, 0.56 * s, s, { preencher: '#222', raio: 0.08 * s, larg: 0 }); M.retangulo(-0.23 * s, -0.42 * s, 0.46 * s, 0.82 * s, { preencher: d || '#6ec6ff', raio: 0.04 * s, larg: 0 }); };
  O.mesa = (s, c) => { M.linha(-0.5 * s, -0.1 * s, 0.5 * s, -0.1 * s, { cor: c, larg: s * 0.05 }); M.linha(-0.4 * s, -0.1 * s, -0.4 * s, 0.4 * s, { cor: c, larg: s * 0.04 }); M.linha(0.4 * s, -0.1 * s, 0.4 * s, 0.4 * s, { cor: c, larg: s * 0.04 }); };
  O.cadeira = (s, c) => { M.caminho([[-0.25, -0.5], [-0.25, 0.4]].map(q => [q[0] * s, q[1] * s]), { cor: c, larg: s * 0.04 }); M.caminho([[-0.25, 0], [0.25, 0], [0.25, 0.4]].map(q => [q[0] * s, q[1] * s]), { cor: c, larg: s * 0.04 }); };
  O.cama = (s, c, d) => { M.retangulo(-0.5 * s, -0.05 * s, s, 0.2 * s, { preencher: d || '#90caf9', cor: c, larg: s * 0.025 }); M.retangulo(-0.45 * s, -0.15 * s, 0.25 * s, 0.1 * s, { preencher: '#fff', cor: c, larg: s * 0.02, raio: 0.04 * s }); M.linha(-0.5 * s, -0.3 * s, -0.5 * s, 0.35 * s, { cor: c, larg: s * 0.035 }); M.linha(0.5 * s, -0.05 * s, 0.5 * s, 0.35 * s, { cor: c, larg: s * 0.035 }); };
  O.porta = (s, c, d) => { M.retangulo(-0.25 * s, -0.5 * s, 0.5 * s, s, { preencher: d || '#a1887f', cor: c, larg: s * 0.03 }); M.circulo(0.15 * s, 0.02 * s, 0.03 * s, { preencher: c, larg: 0 }); };
  O.carro = (s, c, d) => { M.caminho([[-0.5, 0.1], [-0.5, -0.05], [-0.3, -0.08], [-0.18, -0.28], [0.2, -0.28], [0.32, -0.08], [0.5, -0.04], [0.5, 0.1]].map(q => [q[0] * s, q[1] * s]), { cor: c, larg: s * 0.03, preencher: d || M.cor('destaque'), fechar: true }); [-0.28, 0.28].forEach(k => M.circulo(k * s, 0.12 * s, 0.1 * s, { preencher: '#333', cor: c, larg: s * 0.02 })); };
  O.coracao = (s, c, d) => { ctx.fillStyle = M.cor(d || 'destaque'); ctx.beginPath(); ctx.moveTo(0, 0.35 * s); ctx.bezierCurveTo(-0.6 * s, -0.05 * s, -0.3 * s, -0.55 * s, 0, -0.2 * s); ctx.bezierCurveTo(0.3 * s, -0.55 * s, 0.6 * s, -0.05 * s, 0, 0.35 * s); ctx.fill(); };
  O.estrela = (s, c, d) => { const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.2 : 0.48; pts.push([Math.cos(a) * r * s, Math.sin(a) * r * s]); } M.caminho(pts, { preencher: d || '#ffc928', cor: '#c79100', larg: s * 0.03, fechar: true }); };
  O.relogio = (s, c, d) => { M.circulo(0, 0, 0.45 * s, { preencher: '#fff', cor: c, larg: s * 0.05 }); const a = M.t * 2; M.linha(0, 0, Math.sin(a) * 0.3 * s, -Math.cos(a) * 0.3 * s, { cor: d || 'destaque', larg: s * 0.04 }); M.linha(0, 0, 0, -0.2 * s, { cor: c, larg: s * 0.05 }); };
  O.lampada = (s, c, d) => { M.circulo(0, -0.12 * s, 0.32 * s, { preencher: d || '#ffe14d', cor: c, larg: s * 0.035 }); M.retangulo(-0.13 * s, 0.18 * s, 0.26 * s, 0.22 * s, { preencher: '#9e9e9e', cor: c, larg: s * 0.03 }); for (let i = 0; i < 5; i++) { const a = -Math.PI * 0.9 + i * Math.PI * 0.2; M.linha(Math.cos(a) * 0.42 * s, -0.12 * s + Math.sin(a) * 0.42 * s, Math.cos(a) * 0.55 * s, -0.12 * s + Math.sin(a) * 0.55 * s, { cor: '#ffb300', larg: s * 0.03 }); } };
  O.interrogacao = (s, c, d) => M.texto('?', 0, 0, { tam: s, cor: d || 'destaque' });
  O.exclamacao = (s, c, d) => M.texto('!', 0, 0, { tam: s, cor: d || 'destaque' });
  O.certo = (s, c, d) => M.caminho([[-0.4, 0], [-0.1, 0.3], [0.45, -0.35]].map(q => [q[0] * s, q[1] * s]), { cor: d || '#2e9d4b', larg: s * 0.12 });
  O.errado = (s, c, d) => { const k = { cor: d || '#e53935', larg: s * 0.12 }; M.linha(-0.35 * s, -0.35 * s, 0.35 * s, 0.35 * s, k); M.linha(0.35 * s, -0.35 * s, -0.35 * s, 0.35 * s, k); };
  O.livro = (s, c, d) => { M.retangulo(-0.4 * s, -0.3 * s, 0.8 * s, 0.6 * s, { preencher: d || '#7e57c2', cor: c, larg: s * 0.03, raio: 0.03 * s }); M.linha(0, -0.3 * s, 0, 0.3 * s, { cor: c, larg: s * 0.025 }); };
  O.computador = (s, c, d) => { M.retangulo(-0.45 * s, -0.4 * s, 0.9 * s, 0.6 * s, { preencher: '#222', raio: 0.03 * s, larg: 0 }); M.retangulo(-0.4 * s, -0.35 * s, 0.8 * s, 0.5 * s, { preencher: d || '#6ec6ff', larg: 0 }); M.retangulo(-0.08 * s, 0.2 * s, 0.16 * s, 0.15 * s, { preencher: '#555', larg: 0 }); M.retangulo(-0.25 * s, 0.33 * s, 0.5 * s, 0.05 * s, { preencher: '#555', larg: 0 }); };
  O.grafico_subindo = (s, c, d) => { M.caminho([[-0.45, -0.45], [-0.45, 0.4], [0.45, 0.4]].map(q => [q[0] * s, q[1] * s]), { cor: c, larg: s * 0.03 }); M.seta(-0.35 * s, 0.25 * s, 0.4 * s, -0.4 * s, { cor: d || '#2e9d4b', larg: s * 0.04, progresso: 1 }); };
  O.grafico_descendo = (s, c, d) => { M.caminho([[-0.45, -0.45], [-0.45, 0.4], [0.45, 0.4]].map(q => [q[0] * s, q[1] * s]), { cor: c, larg: s * 0.03 }); M.seta(-0.35 * s, -0.35 * s, 0.4 * s, 0.3 * s, { cor: d || '#e53935', larg: s * 0.04, progresso: 1 }); };
  O.presente = (s, c, d) => { M.retangulo(-0.4 * s, -0.25 * s, 0.8 * s, 0.65 * s, { preencher: d || M.cor('destaque'), cor: c, larg: s * 0.03 }); M.retangulo(-0.07 * s, -0.25 * s, 0.14 * s, 0.65 * s, { preencher: '#ffc928', larg: 0 }); M.circulo(-0.12 * s, -0.33 * s, 0.1 * s, { cor: '#ffc928', larg: s * 0.04 }); M.circulo(0.12 * s, -0.33 * s, 0.1 * s, { cor: '#ffc928', larg: s * 0.04 }); };
  O.fogo = (s, c, d) => { const w = 1 + Math.sin(M.t * 12) * 0.05; ctx.fillStyle = '#ff7043'; ctx.beginPath(); ctx.moveTo(0, -0.5 * s * w); ctx.quadraticCurveTo(0.45 * s, 0, 0.3 * s, 0.35 * s); ctx.quadraticCurveTo(0, 0.5 * s, -0.3 * s, 0.35 * s); ctx.quadraticCurveTo(-0.45 * s, 0, 0, -0.5 * s * w); ctx.fill(); ctx.fillStyle = '#ffca28'; ctx.beginPath(); ctx.ellipse(0, 0.18 * s, 0.16 * s, 0.22 * s, 0, 0, Math.PI * 2); ctx.fill(); };
  O.gravata = (s, c, d) => M.caminho([[-0.08, -0.5], [0.08, -0.5], [0.04, -0.35], [0.15, 0.35], [0, 0.5], [-0.15, 0.35], [-0.04, -0.35]].map(q => [q[0] * s, q[1] * s]), { preencher: d || 'destaque', larg: 0, fechar: true });
  O.cerebro = (s, c, d) => { M.circulo(-0.15 * s, 0, 0.3 * s, { preencher: d || '#f8bbd0', cor: c, larg: s * 0.03 }); M.circulo(0.15 * s, 0, 0.3 * s, { preencher: d || '#f8bbd0', cor: c, larg: s * 0.03 }); M.linha(0, -0.28 * s, 0, 0.28 * s, { cor: c, larg: s * 0.025 }); };
  O.alvo = (s, c, d) => { [0.45, 0.3, 0.15].forEach((r, i) => M.circulo(0, 0, r * s, { preencher: i % 2 ? '#fff' : d || 'destaque', cor: c, larg: s * 0.02 })); };
  O.cadeado = (s, c, d) => { M.circulo(0, -0.15 * s, 0.2 * s, { cor: c, larg: s * 0.06 }); M.retangulo(-0.3 * s, -0.1 * s, 0.6 * s, 0.5 * s, { preencher: d || '#ffc928', cor: c, larg: s * 0.03, raio: 0.05 * s }); };
  O.copo = (s, c, d) => { M.caminho([[-0.25, -0.4], [-0.18, 0.4], [0.18, 0.4], [0.25, -0.4]].map(q => [q[0] * s, q[1] * s]), { cor: c, larg: s * 0.035, preencher: d || '#bfe6ff' }); };
  M.objeto = function (nome, x, y, tam = 200, o = {}) {
    const f = O[nome]; if (!f) { M.texto(nome, x, y, { tam: tam * 0.3, cor: 'destaque' }); return; }
    M.com({ x, y, rot: o.rot, escala: o.escala, alpha: o.alpha }, () => f(tam, M.cor(o.cor || 'boneco'), o.destaque ? M.cor(o.destaque) : null));
  };

  // ---------- efeitos ----------
  M.linhasDeVelocidade = function (x, y, o = {}) { const rnd = M.rand(Math.floor(M.t * 12) + 3); for (let i = 0; i < (o.n || 8); i++) { const yy = y + (rnd() - 0.5) * (o.alt || 300), l = 80 + rnd() * 160; M.linha(x - l - rnd() * 60, yy, x - rnd() * 40, yy, { cor: o.cor || 'boneco', larg: 5 }); } };
  M.impacto = function (x, y, r, o = {}) { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; M.linha(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, x + Math.cos(a) * r, y + Math.sin(a) * r, { cor: o.cor || 'destaque', larg: o.larg || 8 }); } };
  M.suor = function (x, y, s = 30) { const k = (M.t * 1.3) % 1; M.circulo(x, y + k * s * 2, s * 0.35, { preencher: '#4fa3ff', larg: 0 }); };
  M.coracoes = function (x, y, t) { for (let i = 0; i < 4; i++) { const k = ((t * 0.6 + i * 0.25) % 1); M.objeto('coracao', x + Math.sin(i * 2 + k * 6) * 60, y - k * 300, 70, { alpha: 1 - k }); } };
  M.confete = function (t, o = {}) { const rnd = M.rand(11), cores = o.cores || ['#e53935', '#ffc928', '#1e88e5', '#43a047', '#8e24aa']; for (let i = 0; i < (o.n || 80); i++) { const x0 = rnd() * W, v = 300 + rnd() * 500, y = ((rnd() * H + t * v) % (H + 100)) - 50, a = t * 4 + i; ctx.save(); ctx.translate(x0 + Math.sin(a) * 20, y); ctx.rotate(a); ctx.fillStyle = cores[i % cores.length]; ctx.fillRect(-9, -5, 18, 10); ctx.restore(); } };
  M.barraDeProgresso = function (k, o = {}) { M.retangulo(0, o.y != null ? o.y : H - 14, W * M.clamp(k), o.alt || 14, { preencher: o.cor || 'destaque', larg: 0 }); };
  M.vinheta = function (forca = 0.5) { const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${forca})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
  M.luz = function (x, y, r, cor = 'rgba(255,230,160,0.55)') { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };

  // ---------- legenda sincronizada com a voz ----------
  let blocos = null;
  M.montarBlocos = function (palavras) {
    const L = E.legenda, max = L.palavras || 3; blocos = [];
    let atual = [];
    const fechar = () => { if (atual.length) blocos.push({ palavras: atual, i: atual[0].i, f: atual[atual.length - 1].f }); atual = []; };
    (palavras || []).forEach((w, n) => {
      const ant = atual[atual.length - 1];
      if (ant && (w.i - ant.f > 0.35)) fechar();
      atual.push(w);
      if (atual.length >= max || /[.!?…:;]$/.test(w.p) || (/,$/.test(w.p) && atual.length >= 2)) fechar();
    });
    fechar();
    for (let k = 0; k < blocos.length - 1; k++) blocos[k].f = Math.min(blocos[k + 1].i, blocos[k].f + 0.6);
    return blocos;
  };
  M.legenda = function (t, o = {}) {
    const L = Object.assign({}, E.legenda, o);
    if (!L.ligada || !blocos) return;
    const b = blocos.find((x) => t >= x.i - 0.03 && t < x.f + 0.02); if (!b) return;
    const tam = L.tam, y = H * L.posY, esc = L.animar === false ? 1 : 0.85 + 0.15 * M.easeBack(M.entre(t, b.i - 0.03, b.i + 0.12));
    ctx.save(); ctx.font = `900 ${tam}px ${L.fonte || M.fonte}`; ctx.textBaseline = 'middle';
    const fmt = (s) => (L.maiusculas ? s.toUpperCase() : s).replace(/[,;]$/, '');
    const pal = b.palavras.map((w) => fmt(w.p)), esp = ctx.measureText(' ').width;
    // quebra em linhas que caibam em 86% da largura
    const linhas = []; let lin = [], lw = 0;
    pal.forEach((p, i) => { const w = ctx.measureText(p).width; if (lin.length && lw + esp + w > W * 0.86) { linhas.push(lin); lin = []; lw = 0; } lin.push(i); lw += (lin.length > 1 ? esp : 0) + w; });
    linhas.push(lin);
    ctx.translate(W / 2, y); ctx.scale(esc, esc);
    const lh = tam * 1.12;
    if (L.caixa) { const larg = Math.max(...linhas.map((l) => l.reduce((a, i, k) => a + ctx.measureText(pal[i]).width + (k ? esp : 0), 0))); M.retangulo(-larg / 2 - tam * 0.35, -linhas.length * lh / 2 - tam * 0.2, larg + tam * 0.7, linhas.length * lh + tam * 0.4, { preencher: L.caixa, larg: 0, raio: tam * 0.25 }); }
    linhas.forEach((l, li) => {
      const total = l.reduce((a, i, k) => a + ctx.measureText(pal[i]).width + (k ? esp : 0), 0);
      let x = -total / 2; const ly = (li - (linhas.length - 1) / 2) * lh;
      l.forEach((i) => {
        const w = ctx.measureText(pal[i]).width, ativa = t >= b.palavras[i].i - 0.02 && t < (b.palavras[i + 1] ? b.palavras[i + 1].i : b.f);
        if (L.contorno) { ctx.strokeStyle = L.contorno; ctx.lineWidth = L.contornoLarg; ctx.lineJoin = 'round'; ctx.strokeText(pal[i], x, ly); }
        ctx.fillStyle = ativa && L.destaque ? L.destaque : L.cor; ctx.fillText(pal[i], x, ly);
        x += w + esp;
      });
    });
    ctx.restore();
  };

  window.M = M;
})();
