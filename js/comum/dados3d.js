// ============ Dados 3D: bandeja com WebGL (sem bibliotecas) ============
// Desenha a simulação de dados-fisica.js numa camada que cobre a tela inteira (não bloqueia cliques), como num VTT. Faces com as máscaras do livro (assets/oua/dados), tema do dado (Marfim, Obsidiana, Gondor),
// sombra sob cada dado, anel dourado no dado de Façanha que valeu e dados "apagados" (descartados / zerados por Exausto).
// Só EXIBE: nunca decide resultado. Se o navegador não tiver WebGL ou a pessoa preferir, rolagem.js mostra os dados em 2D.
(() => {
  'use strict';
  const F = window.DadosFisica;
  if (!F) return;
  const BASE = 'assets/oua/dados/';
  const CORES = { branco: { corpo: '#ECE5D6', tinta: '#C9434A' }, preto: { corpo: '#151515', tinta: '#AB4547' }, gondor: { corpo: '#14354B', tinta: '#C3CED2' } };
  const NOMES = { branco: 'Marfim', preto: 'Obsidiana', gondor: 'Gondor' };
  const MINIATURA = { branco: 'feat-die-roller.webp', preto: 'feat-die-roller-black.webp', gondor: 'feat-die-roller-gondor.webp' };
  const CHAVE_TEMA = 'um-anel-dados-tema', CHAVE_ANIM = 'um-anel-dados-anim';
  const FOV = 30, TILT = 12, CEL = 256, GRADE = 4, OPAC_APAGADO = 0.45, SOL = [-3, 9, 5];
  const ler = (k, v) => { try { return localStorage.getItem(k) ?? v; } catch { return v; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } };

  const cfg = { tema: CORES[ler(CHAVE_TEMA, 'branco')] ? ler(CHAVE_TEMA, 'branco') : 'branco', animar: ler(CHAVE_ANIM, '1') !== '0' };
  const html = document.documentElement;
  html.dataset.dadosTema = cfg.tema;

  // ---------- máscaras e texturas ----------
  const mascaras = new Map(); let carga = null, carregadas = false;
  const arquivoMascara = (tipo, r) => (tipo === 'facanha' ? `feat-die-mask-${r <= 10 ? r : r === 11 ? 'G' : 'Eye'}.webp` : `success-die-mask-${r}.webp`);
  const todasMascaras = () => [...Array.from({ length: 12 }, (_, i) => arquivoMascara('facanha', i + 1)), ...Array.from({ length: 6 }, (_, i) => arquivoMascara('sucesso', i + 1))];
  // cada máscara tenta até 3 vezes (rede de celular falha); só então desiste
  const carregarUma = (nome, tent = 0) => new Promise((ok, erro) => {
    const im = new Image();
    im.onload = () => { mascaras.set(nome, im); ok(); };
    im.onerror = () => { if (tent < 2) setTimeout(() => carregarUma(nome, tent + 1).then(ok, erro), 600 * (tent + 1)); else erro(new Error('máscara: ' + nome)); };
    im.src = BASE + nome + (tent ? `?r=${tent}` : '');
  });
  function carregarMascaras() {
    if (carga) return carga;
    carga = Promise.all(todasMascaras().map((n) => carregarUma(n))).then(() => { carregadas = true; corrigirTiles(); }).catch((e) => { carga = null; throw e; });
    return carga;
  }
  // Tiles 2D: a tinta usa a máscara como imagem EMBUTIDA (data URL), que não depende de baixar nada na hora de pintar.
  // Evita o dado "em branco" que aparecia no celular quando o arquivo terminava de carregar no meio da animação.
  const dataURLs = new Map();
  function mascaraURL(tipo, v) {
    const nome = arquivoMascara(tipo, v), im = mascaras.get(nome); if (!im) return null;
    let u = dataURLs.get(nome);
    if (!u) { const c = document.createElement('canvas'); c.width = c.height = CEL; c.getContext('2d').drawImage(im, 0, 0, CEL, CEL); u = c.toDataURL('image/png'); dataURLs.set(nome, u); }
    return u;
  }
  function corrigirTiles(raiz = document) {
    if (!carregadas) return;
    raiz.querySelectorAll('.dado[data-v]:not([data-m])').forEach((el) => {
      const u = mascaraURL(el.dataset.t === 'f' ? 'facanha' : 'sucesso', Number(el.dataset.v));
      if (u) { el.style.setProperty('--m', `url(${u})`); el.dataset.m = '1'; }
    });
  }
  const agendarTiles = () => { if (carregadas) corrigirTiles(); else carregarMascaras().catch(() => {}); };
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && ((n.matches && n.matches('.dado')) || (n.querySelector && n.querySelector('.dado')))) { agendarTiles(); return; } }).observe(document.documentElement, { childList: true, subtree: true });
  function atlas(tipo, tema) { // 4×4 células de 256 px: célula = rótulo − 1
    const c = document.createElement('canvas'); c.width = c.height = CEL * GRADE; const g = c.getContext('2d'), cor = CORES[tema], n = tipo === 'facanha' ? 12 : 6;
    const tinta = document.createElement('canvas'); tinta.width = tinta.height = CEL; const gt = tinta.getContext('2d');
    for (let rot = 1; rot <= n; rot++) {
      const cx = ((rot - 1) % GRADE) * CEL, cy = Math.floor((rot - 1) / GRADE) * CEL;
      g.fillStyle = cor.corpo; g.fillRect(cx, cy, CEL, CEL);
      gt.globalCompositeOperation = 'source-over'; gt.clearRect(0, 0, CEL, CEL); gt.fillStyle = cor.tinta; gt.fillRect(0, 0, CEL, CEL);
      gt.globalCompositeOperation = 'destination-in'; const lado = CEL * 0.9, margem = (CEL - lado) / 2;
      gt.drawImage(mascaras.get(arquivoMascara(tipo, rot)), margem, margem, lado, lado);
      g.drawImage(tinta, cx, cy);
    }
    return c;
  }

  // ---------- matrizes ----------
  const perspectiva = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
  function olhar(o, a, c) {
    const sub = (x, y) => [x[0] - y[0], x[1] - y[1], x[2] - y[2]], norm = (v) => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
    const cross = (x, y) => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], d = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
    const z = norm(sub(o, a)), x = norm(cross(c, z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -d(x, o), -d(y, o), -d(z, o), 1]);
  }
  const mult = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; r[i * 4 + j] = s; } return r; };
  function rotMat(q) {
    const [x, y, z, w] = q;
    return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
  }
  const modelo = (r, p, s = 1) => new Float32Array([r[0] * s, r[1] * s, r[2] * s, 0, r[3] * s, r[4] * s, r[5] * s, 0, r[6] * s, r[7] * s, r[8] * s, 0, p[0], p[1], p[2], 1]);

  // ---------- WebGL ----------
  const VS_DADO = `attribute vec3 aPos;attribute vec3 aNrm;attribute vec2 aUv;attribute float aCel;uniform mat4 uVP;uniform mat4 uM;uniform mat3 uR;varying vec2 vUv;varying vec3 vN;varying vec3 vP;
void main(){vec4 w=uM*vec4(aPos,1.0);vP=w.xyz;vN=uR*aNrm;float cx=floor(mod(aCel+0.5,4.0));float cy=floor((aCel+0.5)/4.0);
vUv=vec2((cx+aUv.x)/4.0,1.0-(cy+1.0)/4.0+aUv.y/4.0);gl_Position=uVP*w;}`;
  const FS_DADO = `precision mediump float;varying vec2 vUv;varying vec3 vN;varying vec3 vP;uniform sampler2D uTex;uniform float uAlfa;uniform vec3 uSol;uniform vec3 uCam;
void main(){vec3 a=pow(texture2D(uTex,vUv).rgb,vec3(2.2));vec3 n=normalize(vN);vec3 solo=vec3(0.195,0.144,0.098);
vec3 hemi=mix(solo,vec3(1.0),0.5+0.5*n.y)*1.25/3.14159;float nl=max(dot(n,uSol),0.0);vec3 c=a*(hemi+2.2*nl/3.14159);
vec3 h=normalize(uSol+normalize(uCam-vP));c+=vec3(0.05)*pow(max(dot(n,h),0.0),28.0)*nl;c=pow(c,vec3(1.0/2.2));gl_FragColor=vec4(c*uAlfa,uAlfa);}`;
  const VS_PLANO = 'attribute vec3 aPos;attribute vec2 aUv;uniform mat4 uVP;uniform mat4 uM;varying vec2 vUv;void main(){vUv=aUv;gl_Position=uVP*uM*vec4(aPos,1.0);}';
  const FS_PLANO = 'precision mediump float;varying vec2 vUv;uniform sampler2D uTex;uniform vec4 uCor;uniform float uTx;void main(){vec4 t=uTx>0.5?texture2D(uTex,vUv):vec4(uCor.rgb,1.0);gl_FragColor=(uTx>0.5?t:vec4(uCor.rgb*1.0,1.0))*uCor.a;}';

  let gl = null, canvas = null, progD = null, progP = null, estado = 'novo', ativo = null;
  const geo = {}, tex = {}; let blobTex = null, anisotropia = null;
  function compilar(tipo, fonte) { const s = gl.createShader(tipo); gl.shaderSource(s, fonte); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function programa(vs, fs) { const p = gl.createProgram(); gl.attachShader(p, compilar(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compilar(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
  const vbo = (dados) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW); return b; };
  function texDeCanvas(c, mip) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mip && anisotropia) gl.texParameterf(gl.TEXTURE_2D, anisotropia.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(anisotropia.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return t;
  }
  function iniciarGL() {
    canvas = document.createElement('canvas'); canvas.className = 'd3-canvas'; canvas.setAttribute('aria-hidden', 'true');
    const op = { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' };
    gl = canvas.getContext('webgl2', op) || canvas.getContext('webgl', op);
    if (!gl) throw new Error('sem WebGL');
    anisotropia = gl.getExtension('EXT_texture_filter_anisotropic');
    progD = programa(VS_DADO, FS_DADO); progP = programa(VS_PLANO, FS_PLANO);
    for (const tipo of ['facanha', 'sucesso']) { const b = F.buffers(tipo); geo[tipo] = { n: b.n, pos: vbo(b.pos), nor: vbo(b.nor), uv: vbo(b.uv), faceDoVertice: b.faceDoVertice }; }
    geo.quad = { n: 6, pos: vbo(new Float32Array([-.5, 0, -.5, .5, 0, -.5, .5, 0, .5, -.5, 0, -.5, .5, 0, .5, -.5, 0, .5])), uv: vbo(new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1])) };
    const seg = 48, ri = 1.12, ro = 1.24, anel = [], auv = [];
    for (let i = 0; i < seg; i++) { const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, P = [[ri, a0], [ro, a0], [ro, a1], [ri, a0], [ro, a1], [ri, a1]]; for (const [r, a] of P) { anel.push(Math.cos(a) * r, 0, Math.sin(a) * r); auv.push(0, 0); } }
    geo.anel = { n: seg * 6, pos: vbo(new Float32Array(anel)), uv: vbo(new Float32Array(auv)) };
    const bc = document.createElement('canvas'); bc.width = bc.height = 128; const g = bc.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(40,24,10,.55)'); gr.addColorStop(1, 'rgba(40,24,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); blobTex = texDeCanvas(bc, false);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); estado = 'perdido'; const a = ativo; if (a) a.destruir(); if (a && a.opcoes.aoPerder) a.opcoes.aoPerder(); });
    estado = 'pronto';
  }
  const texturaDado = (tipo, tema) => tex[tipo + tema] || (tex[tipo + tema] = texDeCanvas(atlas(tipo, tema), true));
  const atributo = (prog, nome, buf, n) => { const l = gl.getAttribLocation(prog, nome); if (l < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); };

  // ---------- câmera: enquadra a janela inteira; a bandeja física é a parte do chão que aparece na tela ----------
  const PX_POR_UNIDADE = [36, 48]; // dado de Façanha ≈ 2,1 unidades: 75 a 100 px
  function enquadrar(W, H) {
    const th = Math.tan(FOV * Math.PI / 360), t = TILT * Math.PI / 180, ppu = Math.min(PX_POR_UNIDADE[1], Math.max(PX_POR_UNIDADE[0], Math.min(W, H) / 12));
    const dist = (H / (2 * ppu)) / th, pos = [0, dist * Math.cos(t), dist * Math.sin(t)], asp = W / H;
    // raios dos cantos da tela até o chão (y = 0)
    const f = [-pos[0], -pos[1], -pos[2]], fl = Math.hypot(...f), fw = f.map((v) => v / fl), dir = (nx, ny) => {
      const dir0 = [fw[0] + nx * asp * th, fw[1], fw[2]]; // direita = (1,0,0)
      const cima = [0, -fw[2], fw[1]]; // perpendicular a "frente" no plano y-z, apontando para cima
      const cl = Math.hypot(...cima), c2 = cima.map((v) => v / cl);
      return [dir0[0] + ny * th * c2[0], dir0[1] + ny * th * c2[1], dir0[2] + ny * th * c2[2]];
    };
    const chao = (nx, ny) => { const d = dir(nx, ny), k = -pos[1] / d[1]; return [pos[0] + k * d[0], pos[2] + k * d[2]]; };
    const bE = chao(-1, -1), bD = chao(1, -1), tE = chao(-1, 1), tD = chao(1, 1);
    const metadeL = Math.min(Math.abs(bE[0]), Math.abs(bD[0])) * 0.94, metadeP = Math.min(Math.abs(bE[1]), Math.abs(tE[1]), Math.abs(bD[1]), Math.abs(tD[1])) * 0.94;
    return { pos, bandeja: { meiaLargura: Math.max(metadeL, 3), meiaProf: Math.max(metadeP, 3) }, escalaVel: Math.min(2.2, Math.max(1, metadeL / 9)) };
  }
  function pose(plano, i, ms) {
    const f = plano.dados[i].quadros, ult = plano.quadros - 1, fr = Math.min(ult, Math.max(0, ms * F.FPS / 1000)), lo = Math.floor(fr), hi = Math.min(lo + 1, ult), t = fr - lo, a = lo * 7, b = hi * 7;
    const p = [f[a] * (1 - t) + f[b] * t, f[a + 1] * (1 - t) + f[b + 1] * t, f[a + 2] * (1 - t) + f[b + 2] * t];
    const s = f[a + 3] * f[b + 3] + f[a + 4] * f[b + 4] + f[a + 5] * f[b + 5] + f[a + 6] * f[b + 6] < 0 ? -1 : 1;
    let q = [0, 1, 2, 3].map((k) => f[a + 3 + k] * (1 - t) + s * f[b + 3 + k] * t); const l = Math.hypot(...q); q = q.map((v) => v / l);
    return { p, q };
  }

  // ---------- jogar ----------
  function suportado() {
    if (estado === 'perdido' || estado === 'quebrado') return false;
    if (estado === 'pronto') return true;
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
  }
  function especificacoes(r) {
    const f = Array.isArray(r.f) ? r.f : [], suc = Array.isArray(r.suc) ? r.suc : [], usado = f.indexOf(r.fac);
    return [...f.map((v, i) => ({ tipo: 'facanha', rotulo: v, apagado: f.length > 1 && i !== usado, valeu: f.length > 1 && i === usado })),
      ...suc.map((v) => ({ tipo: 'sucesso', rotulo: v, apagado: !!r.exausto && v <= 3, valeu: false }))];
  }

  const PERMANENCIA = 2600; // quanto os dados ficam à vista depois de assentar, antes de dissolver
  function jogar(_ignorado, r, opcoes = {}) {
    if (ativo) ativo.destruir();
    const specs = especificacoes(r);
    if (!specs.length) { if (opcoes.aoParar) opcoes.aoParar(); return { parar() {}, destruir() {} }; }
    const palco = document.createElement('div'); palco.className = 'd3-palco'; palco.setAttribute('aria-hidden', 'true'); document.body.appendChild(palco);
    const host = palco, quadro = enquadrar(window.innerWidth, window.innerHeight);
    const id = opcoes.id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)), plano = F.simular(id, specs, { bandeja: quadro.bandeja, escalaVel: quadro.escalaVel });
    const ctl = { opcoes, plano, host, parou: false, assentado: false, quadro: 0, timer: 0, observador: null, vistas: [], t0: 0, destruido: false, cam: quadro };
    ativo = ctl;
    const cor = getComputedStyle(document.documentElement).getPropertyValue('--dado-anel').trim() || '#deb34f';
    const rgb = (() => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = cor; const m = /^#([0-9a-f]{6})$/i.exec(c.fillStyle); return m ? [0, 2, 4].map((i) => parseInt(m[1].substr(i, 2), 16) / 255) : [0.87, 0.7, 0.31]; })();
    const pular = (e) => { if (e.type === 'keydown' && e.key !== 'Escape') return; ctl.parar(); }; // qualquer toque ou Esc leva os dados direto ao fim (sem bloquear o clique)

    function montar() {
      if (ctl.destruido) return;
      try {
        if (estado === 'novo') iniciarGL();
        if (estado !== 'pronto') throw new Error('indisponível');
        host.appendChild(canvas);
        ctl.vistas = plano.dados.map((d, i) => {
          const g = geo[specs[i].tipo], cel = new Float32Array(g.n); for (let k = 0; k < g.n; k++) cel[k] = d.rotulos[g.faceDoVertice[k]] - 1;
          return { spec: specs[i], g, cel: vbo(cel) };
        });
        ctl.observador = new ResizeObserver(() => { ajustar(); desenhar(ctl.assentado ? plano.duracaoMs : performance.now() - ctl.t0); }); ctl.observador.observe(host);
        document.addEventListener('pointerdown', pular, true); document.addEventListener('keydown', pular, true);
        ctl.t0 = performance.now(); ajustar(); desenhar(0);
        const loop = (agora) => { if (ctl.destruido || ctl.assentado) return; const ms = agora - ctl.t0; desenhar(ms); if (ms < plano.duracaoMs) ctl.quadro = requestAnimationFrame(loop); }; ctl.quadro = requestAnimationFrame(loop);
        ctl.timer = setTimeout(assentar, plano.duracaoMs + 30);
      } catch (e) { estado = estado === 'novo' ? 'quebrado' : estado; ctl.destruir(); if (opcoes.aoPerder) opcoes.aoPerder(e); }
    }
    function ajustar() {
      const w = host.clientWidth, h = host.clientHeight; if (w <= 0 || h <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5), W = Math.round(w * dpr), H = Math.round(h * dpr);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    }
    function desenhar(ms) {
      if (ctl.destruido || estado !== 'pronto' || host.clientWidth <= 0 || host.clientHeight <= 0) return;
      const asp = host.clientWidth / host.clientHeight, cam = { pos: ctl.cam.pos }, VP = mult(perspectiva(FOV * Math.PI / 180, asp, 0.1, 400), olhar(cam.pos, [0, 0, 0], [0, 1, 0]));
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      const poses = ctl.vistas.map((v, i) => pose(plano, i, ms)), identidade = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      // sombras e anéis (planos no chão)
      gl.useProgram(progP); gl.disable(gl.CULL_FACE); gl.depthMask(false);
      gl.uniformMatrix4fv(gl.getUniformLocation(progP, 'uVP'), false, VP);
      const desenharPlano = (g, M, corP, usaTex) => {
        atributo(progP, 'aPos', g.pos, 3); atributo(progP, 'aUv', g.uv, 2);
        gl.uniformMatrix4fv(gl.getUniformLocation(progP, 'uM'), false, M); gl.uniform4fv(gl.getUniformLocation(progP, 'uCor'), corP); gl.uniform1f(gl.getUniformLocation(progP, 'uTx'), usaTex ? 1 : 0);
        if (usaTex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, blobTex); gl.uniform1i(gl.getUniformLocation(progP, 'uTex'), 0); }
        gl.drawArrays(gl.TRIANGLES, 0, g.n);
      };
      ctl.vistas.forEach((v, i) => {
        const { p } = poses[i], rep = F.forma(v.spec.tipo).repouso, lev = Math.min(1, Math.max(0, (p[1] - rep) / 3)), pegada = F.PEGADA[v.spec.tipo];
        const esc = pegada * 1.15 * (1 - 0.4 * lev), op = 0.5 * (1 - 0.7 * lev) * (ctl.assentado && v.spec.apagado ? OPAC_APAGADO : 1);
        desenharPlano(geo.quad, modelo(identidade, [p[0], 0.002, p[2]], esc), [1, 1, 1, op], true);
      });
      if (ctl.assentado) ctl.vistas.forEach((v, i) => { if (v.spec.valeu) desenharPlano(geo.anel, modelo(identidade, [poses[i].p[0], 0.004, poses[i].p[2]]), [rgb[0], rgb[1], rgb[2], 0.9], false); });
      // dados
      gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.useProgram(progD);
      const U = (n) => gl.getUniformLocation(progD, n), sl = Math.hypot(...SOL);
      gl.uniformMatrix4fv(U('uVP'), false, VP); gl.uniform3f(U('uSol'), SOL[0] / sl, SOL[1] / sl, SOL[2] / sl); gl.uniform3f(U('uCam'), cam.pos[0], cam.pos[1], cam.pos[2]);
      const ordem = ctl.vistas.map((v, i) => i).sort((a, b) => Number(ctl.assentado && ctl.vistas[a].spec.apagado) - Number(ctl.assentado && ctl.vistas[b].spec.apagado));
      for (const i of ordem) {
        const v = ctl.vistas[i], R = rotMat(poses[i].q), alfa = ctl.assentado && v.spec.apagado ? OPAC_APAGADO : 1;
        atributo(progD, 'aPos', v.g.pos, 3); atributo(progD, 'aNrm', v.g.nor, 3); atributo(progD, 'aUv', v.g.uv, 2); atributo(progD, 'aCel', v.cel, 1);
        gl.uniformMatrix4fv(U('uM'), false, modelo(R, poses[i].p)); gl.uniformMatrix3fv(U('uR'), false, new Float32Array(R)); gl.uniform1f(U('uAlfa'), alfa);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texturaDado(v.spec.tipo, cfg.tema)); gl.uniform1i(U('uTex'), 0);
        gl.drawArrays(gl.TRIANGLES, 0, v.g.n);
      }
    }
    function assentar() {
      if (ctl.destruido || ctl.assentado) return;
      ctl.assentado = true; cancelAnimationFrame(ctl.quadro); desenhar(plano.duracaoMs);
      ctl.parou = true; ctl.espera = setTimeout(() => { if (!ctl.destruido && opcoes.aoParar) opcoes.aoParar(); }, opcoes.espera ?? 450);
      ctl.saida = setTimeout(() => { if (ctl.destruido) return; palco.classList.add('saindo'); ctl.fim = setTimeout(() => ctl.destruir(), 700); }, opcoes.permanencia ?? PERMANENCIA);
    }
    ctl.parar = () => { if (ctl.assentado) return; clearTimeout(ctl.timer); assentar(); };
    ctl.redesenhar = () => { if (!ctl.destruido && estado === 'pronto') desenhar(ctl.assentado ? plano.duracaoMs : performance.now() - ctl.t0); };
    ctl.destruir = () => {
      if (ctl.destruido) return; ctl.destruido = true; cancelAnimationFrame(ctl.quadro); clearTimeout(ctl.timer); clearTimeout(ctl.espera); clearTimeout(ctl.saida); clearTimeout(ctl.fim);
      document.removeEventListener('pointerdown', pular, true); document.removeEventListener('keydown', pular, true);
      if (ctl.observador) ctl.observador.disconnect();
      ctl.vistas.forEach((v) => { if (gl && v.cel) gl.deleteBuffer(v.cel); }); ctl.vistas = [];
      if (canvas && canvas.parentNode === host) host.removeChild(canvas);
      palco.remove();
      if (ativo === ctl) ativo = null;
    };
    carregarMascaras().then(montar, (e) => { ctl.destruir(); if (opcoes.aoPerder) opcoes.aoPerder(e); });
    return ctl;
  }

  // ---------- tema e animação ----------
  function definirTema(t) {
    if (!CORES[t]) return; cfg.tema = t; gravar(CHAVE_TEMA, t); html.dataset.dadosTema = t;
    document.querySelectorAll('.d3-ctl [data-tema]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tema === t)));
    if (ativo) ativo.redesenhar();
  }
  function limpar() { if (ativo) ativo.destruir(); }
  function definirAnimar(v) {
    if (!v) limpar(); cfg.animar = !!v; gravar(CHAVE_ANIM, v ? '1' : '0');
    document.querySelectorAll('.d3-ctl .d3-anim').forEach((b) => { b.setAttribute('aria-checked', String(!!v)); b.querySelector('b').textContent = v ? 'Ligada' : 'Desligada'; });
  }
  function controles() { // botões de tema (miniaturas do dado) e "animar", montados dentro da bandeja
    const el = document.createElement('div'); el.className = 'd3-ctl';
    el.innerHTML = `<span class="d3-rot">Dados</span><span class="d3-temas" role="group" aria-label="Cor dos dados">${Object.keys(CORES).map((t) => `<button type="button" data-tema="${t}" aria-pressed="${t === cfg.tema}" aria-label="Dados ${NOMES[t]}" title="${NOMES[t]}"><img src="${BASE}${MINIATURA[t]}" alt="" width="28" height="28" draggable="false"></button>`).join('')}</span><button type="button" class="d3-anim" role="switch" aria-checked="${cfg.animar}" title="Os dados rolam pela tela ao fazer uma rolagem">Animação <b>${cfg.animar ? 'Ligada' : 'Desligada'}</b></button>`;
    el.addEventListener('click', (e) => {
      const t = e.target.closest('[data-tema]'), a = e.target.closest('.d3-anim'); e.stopPropagation();
      if (t) definirTema(t.dataset.tema); else if (a) definirAnimar(!cfg.animar);
    });
    return el;
  }
  // pré-carrega as máscaras quando o navegador estiver ocioso, para a primeira rolagem não esperar
  (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => carregarMascaras().catch(() => {})); // só imagens: o contexto WebGL é criado na primeira rolagem, nunca ao abrir a página
  window.Dados3D = {
    suportado, jogar, limpar, controles, corrigirTiles, definirTema, definirAnimar, carregarMascaras,
    get tema() { return cfg.tema; }, get animar() { return cfg.animar; },
    temas: Object.keys(CORES), cores: CORES, nomes: NOMES, base: BASE, arquivoMascara,
  };
})();
