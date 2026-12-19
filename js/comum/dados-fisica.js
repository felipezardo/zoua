// ============ Física dos dados (sem dependências) ============
// Simula de verdade o arremesso de um d12 (Dado de Façanha) e de d6 (Dados de Sucesso) numa bandeja com paredes,
// grava os quadros e, no fim, TROCA OS RÓTULOS das faces para que o valor já sorteado pelas regras fique virado para cima.
// Assim o resultado nunca depende da física: ela só dá o movimento. Mesmo método do projeto de referência (oua-2e).
// Não mexe no DOM; também roda no Node (module.exports) para testes.
(() => {
  'use strict';
  const PHI = (1 + Math.sqrt(5)) / 2, INV_PHI = 1 / PHI, TAU = 2 * Math.PI;
  const D12_RAIO = 1.05, D6_METADE = 0.5, FPS = 60;

  // ---------- álgebra mínima ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => mul(a, 1 / Math.hypot(a[0], a[1], a[2]));
  // quaternions [x, y, z, w]
  const qMul = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qConj = (q) => [-q[0], -q[1], -q[2], q[3]];
  const qNorm = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
  const qRot = (q, v) => { const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t)); };
  const qEixo = (eixo, ang) => { const s = Math.sin(ang / 2); const e = norm(eixo); return [e[0] * s, e[1] * s, e[2] * s, Math.cos(ang / 2)]; };
  // rotação mínima que leva o vetor a até o vetor b (unitários)
  function qEntre(a, b) {
    const d = dot(a, b);
    if (d > 0.999999) return [0, 0, 0, 1];
    if (d < -0.999999) { const o = Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; return qEixo(cross(a, o), Math.PI); }
    const c = cross(a, b); return qNorm([c[0], c[1], c[2], 1 + d]);
  }
  function qMistura(a, b, t) {
    const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
    return qNorm([a[0] * (1 - t) + s * b[0] * t, a[1] * (1 - t) + s * b[1] * t, a[2] * (1 - t) + s * b[2] * t, a[3] * (1 - t) + s * b[3] * t]);
  }

  // ---------- sorteio com semente (mesmo movimento para todos que veem a rolagem) ----------
  const semente = (id) => { let h = 0x811c9dc5; for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; };
  function unidade(seed, i, sal) {
    let x = (seed ^ Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(sal + 1, 0x85ebca6b)) >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d) >>> 0; x = Math.imul(x ^ (x >>> 15), 0x846ca68b) >>> 0;
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  // ---------- formas ----------
  const D12_SEMENTES = [[0, PHI, 1], [0, PHI, -1], [1, 0, PHI], [-1, 0, PHI], [PHI, 1, 0], [PHI, -1, 0]];
  const D12_ROTULOS = [1, 2, 3, 4, 5, 6, 12, 11, 10, 9, 8, 7]; // faces opostas somam 13
  const D6_NORMAIS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, 0, -1], [-1, 0, 0], [0, -1, 0]];
  const D6_CIMAS = [[0, 0, -1], [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 0, 1]];
  const D12_UV = [[0.5, 0.9], [0.05, 0.57], [0.22, 0.04], [0.78, 0.04], [0.95, 0.57]]; // pentágono
  const D6_UV = [[0, 1], [0, 0], [1, 0], [1, 1]];
  const SINAIS = [-1, 1];
  const mod = (v, m) => ((v % m) + m) % m;

  function construirFace(vertices, normal, cimaDica, anguloIni, rotulo) {
    const topo = Math.max(...vertices.map((v) => dot(v, normal)));
    const pontos = vertices.filter((v) => dot(v, normal) > topo - 1e-9);
    const centro = mul(pontos.reduce((s, p) => add(s, p), [0, 0, 0]), 1 / pontos.length);
    const cima = cimaDica || norm(sub(pontos[0], centro));
    const direita = cross(cima, normal);
    const chave = (p) => {
      const o = sub(p, centro), k = mod(Math.atan2(dot(o, cima), dot(o, direita)) - anguloIni, TAU);
      return k > TAU - 1e-6 ? 0 : k;
    };
    const cantos = pontos.map((p) => ({ p, k: chave(p) })).sort((a, b) => a.k - b.k).map((e) => e.p);
    return { rotulo, normal, cima, centro, cantos, h: dot(cantos[0], normal) };
  }
  function vertsD12() {
    const k = D12_RAIO / Math.sqrt(3), v = [];
    for (const x of SINAIS) for (const y of SINAIS) for (const z of SINAIS) v.push(mul([x, y, z], k));
    for (const a of SINAIS) for (const b of SINAIS) v.push(mul([0, a * INV_PHI, b * PHI], k));
    for (const a of SINAIS) for (const b of SINAIS) v.push(mul([a * INV_PHI, b * PHI, 0], k));
    for (const a of SINAIS) for (const b of SINAIS) v.push(mul([a * PHI, 0, b * INV_PHI], k));
    return v;
  }
  const _formas = {};
  function forma(tipo) {
    if (_formas[tipo]) return _formas[tipo];
    let f;
    if (tipo === 'facanha') {
      const vertices = vertsD12();
      const normais = [...D12_SEMENTES, ...D12_SEMENTES.map((s) => mul(s, -1))].map(norm);
      f = { tipo, vertices, faces: normais.map((n, i) => construirFace(vertices, n, null, Math.PI / 2, D12_ROTULOS[i])) };
    } else {
      const vertices = [];
      for (const x of SINAIS) for (const y of SINAIS) for (const z of SINAIS) vertices.push(mul([x, y, z], D6_METADE));
      f = { tipo, vertices, faces: D6_NORMAIS.map((n, i) => construirFace(vertices, n, D6_CIMAS[i], 3 * Math.PI / 4, i + 1)) };
    }
    f.repouso = f.faces[0].h; // distância do centro ao plano de uma face = altura do dado deitado
    f.raio = Math.max(...f.vertices.map((v) => Math.hypot(v[0], v[1], v[2])));
    // momento de inércia (escalar: sólidos platônicos são isotrópicos), massa 1
    let vol = 0, tr = 0;
    for (const face of f.faces) for (let k = 1; k < face.cantos.length - 1; k++) {
      const a = face.cantos[0], b = face.cantos[k], c = face.cantos[k + 1];
      const v = Math.abs(dot(a, cross(b, c))) / 6, S = add(add(a, b), c);
      vol += v; tr += v / 20 * (dot(a, a) + dot(b, b) + dot(c, c) + dot(S, S));
    }
    f.inercia = (2 / 3) * tr / vol;
    _formas[tipo] = f; return f;
  }
  const indiceFace = (tipo, rotulo) => forma(tipo).faces.findIndex((f) => f.rotulo === rotulo);
  const raioDe = (tipo) => (tipo === 'facanha' ? D12_RAIO : D6_METADE * Math.sqrt(3));

  // buffers para o desenho: posições, normais e uv de cada triângulo (cada face = leque de triângulos)
  function buffers(tipo) {
    const f = forma(tipo), uvs = tipo === 'facanha' ? D12_UV : D6_UV, pos = [], nor = [], uv = [], faceDoVertice = [];
    f.faces.forEach((face, fi) => {
      for (let k = 1; k < face.cantos.length - 1; k++) for (const c of [0, k, k + 1]) {
        pos.push(...face.cantos[c]); nor.push(...face.normal); uv.push(...uvs[c]); faceDoVertice.push(fi);
      }
    });
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), faceDoVertice, n: faceDoVertice.length };
  }

  // ---------- parâmetros (iguais aos do projeto de referência, com atrito um pouco maior) ----------
  const P = {
    gravidade: 42, restituicao: 0.5, atrito: 0.22, amortLin: 0.06, amortAng: 0.06,
    tardeInicio: 1.3, tardeAmort: 0.5, duroInicio: 1.9, duroAmort: 0.97,
    velMin: 7.5, velMax: 11, velLado: 2.8, velDiagonal: 2.5, razaoCentro: 0.6, centroAbertura: 0.65,
    giroMin: 7, giroMax: 16, margemSaida: 1.2, aberturaSaida: 0.7, alturaSaida: 2.5, alturaCamada: 1.8, camadas: 1, jitterSaida: 0.2, folgaSaida: 0.65,
    subpassos: 6, tempoMax: 3, quadrosParado: 6, teto: 14, iteracoes: 10, baumgarte: 0.2, folgaPen: 0.004, limiteRest: 1.0,
  };
  const AREA = 3.8, LARG_MIN = 3.4, RAZAO_PROF = 0.65, PEGADA = { facanha: 2.15, sucesso: 1.45 }, RAIO_PLANO = { facanha: 1.22, sucesso: 0.74 };
  const SAL = { vel: 0, lado: 1, giroM: 2, giroA: 3, giroAz: 4, ori: 5, oriA: 6, oriB: 7, origem: 8, diag: 9, prof: 10, coloc: 100 };

  function bandeja(specs) {
    if (!specs.length) return { meiaLargura: 0, meiaProf: 0 };
    const area = AREA * specs.reduce((t, s) => t + PEGADA[s.tipo] ** 2, 0), w = Math.max(LARG_MIN, Math.sqrt(area / (4 * RAZAO_PROF)));
    return { meiaLargura: w, meiaProf: w * RAZAO_PROF };
  }

  // ---------- corpo rígido ----------
  function novoCorpo(spec, pos, q, v, w) {
    const f = forma(spec.tipo);
    return { spec, f, p: pos.slice(), q, v, w, invI: 1 / f.inercia, mv: null };
  }
  function vertsMundo(b) { return b.f.vertices.map((l) => add(qRot(b.q, l), b.p)); }

  function contatosPlanos(b, T, saida) {
    const wv = vertsMundo(b);
    const planos = [[[0, 1, 0], 0], [[0, -1, 0], P.teto], [[1, 0, 0], T.meiaLargura], [[-1, 0, 0], T.meiaLargura], [[0, 0, 1], T.meiaProf], [[0, 0, -1], T.meiaProf]];
    // distância do ponto ao plano: n·x + folga (parede esquerda x=-W: x+W; direita: W-x)
    for (const x of wv) for (const [n, off] of planos) {
      const d = n[0] * x[0] + n[1] * x[1] + n[2] * x[2] + off;
      if (d < 0) saida.push({ a: b, b: null, n, rA: sub(x, b.p), rB: null, prof: -d, jn: 0, jt: [0, 0, 0] });
    }
  }
  function contatosPar(A, B, saida) {
    const dc = sub(A.p, B.p), dist = Math.hypot(dc[0], dc[1], dc[2]);
    if (dist > A.f.raio + B.f.raio) return;
    const dentro = (X, Y) => { // vértices de X dentro de Y
      const qi = qConj(Y.q);
      for (const x of vertsMundo(X)) {
        const l = qRot(qi, sub(x, Y.p));
        let melhor = -Infinity, fi = -1, fora = false;
        for (let i = 0; i < Y.f.faces.length; i++) {
          const d = dot(Y.f.faces[i].normal, l) - Y.f.faces[i].h;
          if (d > 0) { fora = true; break; }
          if (d > melhor) { melhor = d; fi = i; }
        }
        if (fora) continue;
        const n = qRot(Y.q, Y.f.faces[fi].normal); // sai de Y em direção a X
        saida.push({ a: X, b: Y, n, rA: sub(x, X.p), rB: sub(x, Y.p), prof: -melhor, jn: 0, jt: [0, 0, 0] });
      }
    };
    dentro(A, B); dentro(B, A);
    const rin = A.f.repouso + B.f.repouso; // esferas inscritas: se se tocam, os sólidos se tocam
    if (dist < rin && dist > 1e-6) {
      const n = mul(dc, 1 / dist), ponto = sub(A.p, mul(n, A.f.repouso));
      saida.push({ a: A, b: B, n, rA: sub(ponto, A.p), rB: sub(ponto, B.p), prof: rin - dist, jn: 0, jt: [0, 0, 0] });
    }
  }
  const velNoPonto = (b, r) => add(b.v, cross(b.w, r));
  function aplicar(c, imp) { // imp: vetor de impulso aplicado em a (e o oposto em b)
    const a = c.a, b = c.b;
    a.v = add(a.v, imp); a.w = add(a.w, mul(cross(c.rA, imp), a.invI));
    if (b) { b.v = sub(b.v, imp); b.w = sub(b.w, mul(cross(c.rB, imp), b.invI)); }
  }
  function massaEf(c, dir) {
    const ra = cross(c.rA, dir); let k = 1 + a2(ra) * c.a.invI;
    if (c.b) { const rb = cross(c.rB, dir); k += 1 + a2(rb) * c.b.invI; }
    return k;
  }
  const a2 = (v) => v[0] * v[0] + v[1] * v[1] + v[2] * v[2];

  function resolver(contatos, h) {
    for (const c of contatos) { // restituição e viés de profundidade, calculados uma vez
      const vr = sub(velNoPonto(c.a, c.rA), c.b ? velNoPonto(c.b, c.rB) : [0, 0, 0]), vn = dot(vr, c.n);
      c.alvo = vn < -P.limiteRest ? -P.restituicao * vn : 0;
      c.vies = Math.min(3, (P.baumgarte / h) * Math.max(0, c.prof - P.folgaPen));
      c.k = massaEf(c, c.n);
    }
    for (let it = 0; it < P.iteracoes; it++) for (const c of contatos) {
      const vr = sub(velNoPonto(c.a, c.rA), c.b ? velNoPonto(c.b, c.rB) : [0, 0, 0]);
      const vn = dot(vr, c.n);
      let l = (Math.max(c.alvo, c.vies) - vn) / c.k;
      const novo = Math.max(0, c.jn + l); l = novo - c.jn; c.jn = novo;
      if (l) aplicar(c, mul(c.n, l));
      // atrito de Coulomb (vetor tangente, limitado por μ·jn)
      const vr2 = sub(velNoPonto(c.a, c.rA), c.b ? velNoPonto(c.b, c.rB) : [0, 0, 0]);
      const vt = sub(vr2, mul(c.n, dot(vr2, c.n))), lt = Math.hypot(vt[0], vt[1], vt[2]);
      if (lt > 1e-9) {
        const dir = mul(vt, 1 / lt), kt = massaEf(c, dir);
        let ji = add(c.jt, mul(dir, -lt / kt)); const lim = P.atrito * c.jn, li = Math.hypot(ji[0], ji[1], ji[2]);
        if (li > lim) ji = mul(ji, lim / (li || 1));
        const delta = sub(ji, c.jt); c.jt = ji; aplicar(c, delta);
      }
    }
  }

  // ---------- lançamento ----------
  function lancamento(seed) {
    const o = unidade(seed, 4093, SAL.origem);
    return { origem: o < 1 / 3 ? 'esq' : o < 2 / 3 ? 'dir' : 'centro', diag: 2 * unidade(seed, 4093, SAL.diag) - 1, profSinal: unidade(seed, 4093, SAL.prof) < 0.5 ? -1 : 1 };
  }
  function planoSaida(L, T, raio, u) {
    const alcance = Math.max(0, T.meiaProf - raio), vao = 2 * T.meiaLargura * P.aberturaSaida * u(0);
    if (L.origem === 'esq') return [-T.meiaLargura + P.margemSaida + vao, (2 * u(3) - 1) * alcance];
    if (L.origem === 'dir') return [T.meiaLargura - P.margemSaida - vao, (2 * u(3) - 1) * alcance];
    return [(2 * u(0) - 1) * T.meiaLargura * P.centroAbertura, -L.profSinal * alcance * (0.6 + 0.4 * u(3))];
  }
  function colocar(seed, i, raio, T, L, postos) {
    const cand = [];
    for (let c = 0; c < 240; c++) {
      const u = (k) => unidade(seed, i, SAL.coloc + 4 * c + k), camada = Math.floor(u(1) * P.camadas), [x, z] = planoSaida(L, T, raio, u);
      cand.push([x, P.alturaSaida + P.alturaCamada * camada + P.jitterSaida * (2 * u(2) - 1), z]);
    }
    const folga = (p) => postos.reduce((m, o) => Math.min(m, Math.hypot(p[0] - o.p[0], p[1] - o.p[1], p[2] - o.p[2]) - (raio + o.raio + P.folgaSaida)), Infinity);
    return cand.find((p) => folga(p) >= 0) || cand.reduce((m, p) => (folga(p) > folga(m) ? p : m));
  }

  // ---------- simulação ----------
  // opcoes.bandeja = { meiaLargura, meiaProf } usa a área dada (ex.: a janela inteira); opcoes.escalaVel multiplica a força do arremesso
  function simular(seedOuId, specs, opcoes = {}) {
    const seed = typeof seedOuId === 'string' ? semente(seedOuId) : seedOuId >>> 0;
    const T = opcoes.bandeja ? { meiaLargura: opcoes.bandeja.meiaLargura, meiaProf: opcoes.bandeja.meiaProf } : bandeja(specs), esc = opcoes.escalaVel || 1;
    if (!specs.length) return { dados: [], quadros: 0, duracaoMs: 0, ...T };
    const L = lancamento(seed), postos = [];
    const corpos = specs.map((s, i) => {
      const u = (sal) => unidade(seed, i, sal), raio = raioDe(s.tipo), pos = colocar(seed, i, raio, T, L, postos);
      postos.push({ p: pos, raio });
      const a = u(SAL.ori), sa = Math.sqrt(1 - a), sb = Math.sqrt(a), ang1 = TAU * u(SAL.oriA), ang2 = TAU * u(SAL.oriB);
      const q = qNorm([sa * Math.sin(ang1), sa * Math.cos(ang1), sb * Math.sin(ang2), sb * Math.cos(ang2)]);
      const vel = (P.velMin + (P.velMax - P.velMin) * u(SAL.vel)) * esc, lat = (P.velLado * (2 * u(SAL.lado) - 1) + P.velDiagonal * L.diag) * esc;
      const v = L.origem === 'esq' ? [vel, 0, lat] : L.origem === 'dir' ? [-vel, 0, lat] : [lat, 0, L.profSinal * vel * P.razaoCentro];
      const altura = 2 * u(SAL.giroA) - 1, az = TAU * u(SAL.giroAz), anel = Math.sqrt(1 - altura * altura), mag = P.giroMin + (P.giroMax - P.giroMin) * u(SAL.giroM);
      const w = [mag * anel * Math.cos(az), mag * anel * Math.sin(az), mag * altura];
      const b = novoCorpo(s, pos, q, v, w); b.raio = raio; return b;
    });
    const amostras = corpos.map(() => []);
    const gravar = () => corpos.forEach((b, i) => {
      const f = amostras[i], n = f.length; let s = 1;
      if (n >= 7) s = (f[n - 4] * b.q[0] + f[n - 3] * b.q[1] + f[n - 2] * b.q[2] + f[n - 1] * b.q[3]) < 0 ? -1 : 1;
      f.push(b.p[0], b.p[1], b.p[2], s * b.q[0], s * b.q[1], s * b.q[2], s * b.q[3]);
    });
    const maxPassos = Math.ceil((P.tempoMax + (esc > 1 ? 0.7 : 0)) * FPS) - 1, tarde = Math.round(P.tardeInicio * FPS), duro = Math.round(P.duroInicio * FPS), h = 1 / FPS / P.subpassos;
    let amort = P.amortLin, passos = 0, parados = 0; gravar();
    while (passos < maxPassos && parados < P.quadrosParado) {
      if (passos === tarde) amort = P.tardeAmort;
      if (passos >= duro) corpos.forEach((b) => { // dados ainda no alto depois de muito tempo (apoiados): dá um empurrão
        if (b.p[1] > b.f.repouso + 0.35) { if (Math.hypot(b.v[0], b.v[1], b.v[2]) < 0.8) b.v = [(b.p[0] >= 0 ? -1 : 1) * 2.4, 0.5, (b.p[2] >= 0 ? -1 : 1) * 2.4]; }
      });
      const amortAtual = passos >= duro ? ((b) => (b.p[1] > b.f.repouso + 0.35 ? P.amortLin : P.duroAmort)) : () => amort;
      for (let sp = 0; sp < P.subpassos; sp++) {
        for (const b of corpos) {
          b.v = add(b.v, [0, -P.gravidade * h, 0]);
          const k = Math.pow(1 - amortAtual(b), h); b.v = mul(b.v, k); b.w = mul(b.w, k);
        }
        const cont = [];
        corpos.forEach((b) => contatosPlanos(b, T, cont));
        for (let i = 0; i < corpos.length; i++) for (let j = i + 1; j < corpos.length; j++) contatosPar(corpos[i], corpos[j], cont);
        if (cont.length) resolver(cont, h);
        for (const b of corpos) {
          b.p = add(b.p, mul(b.v, h));
          const dq = qMul([b.w[0], b.w[1], b.w[2], 0], b.q);
          b.q = qNorm([b.q[0] + 0.5 * h * dq[0], b.q[1] + 0.5 * h * dq[1], b.q[2] + 0.5 * h * dq[2], b.q[3] + 0.5 * h * dq[3]]);
        }
      }
      passos++; gravar();
      const quieto = corpos.every((b) => Math.hypot(b.v[0], b.v[1], b.v[2]) < 0.06 && Math.hypot(b.w[0], b.w[1], b.w[2]) < 0.12 && b.p[1] <= b.f.repouso + 0.35);
      parados = quieto ? parados + 1 : 0;
    }
    return finalizar(corpos, amostras, specs, T);
  }

  // ---------- arremate: deita cada dado numa face, afasta sobreposições e ajusta os rótulos ----------
  const FRAME = 7, ARREMATE = 10;
  function faceDeCima(f, q) { const alt = f.faces.map((fa) => qRot(q, fa.normal)[1]); return alt.indexOf(Math.max(...alt)); }
  function oposta(f, i) { const al = f.faces.map((fa) => dot(fa.normal, f.faces[i].normal)); return al.indexOf(Math.min(...al)); }
  function rotular(f, cima, valor) {
    const r = f.faces.map((fa) => fa.rotulo), orig = f.faces.findIndex((fa) => fa.rotulo === valor);
    if (orig === cima) return r;
    const oc = oposta(f, cima), oo = oposta(f, orig), troca = (i, j) => { const t = r[i]; r[i] = r[j]; r[j] = t; };
    troca(cima, orig); if (oc !== orig) troca(oc, oo);
    return r;
  }
  function finalizar(corpos, amostras, specs, T) {
    const total = amostras[0].length / FRAME;
    // alvos: orientação perfeitamente deitada e posição sem sobreposição
    const alvos = corpos.map((b, i) => {
      const f = b.f, ult = amostras[i].slice(-FRAME), q = [ult[3], ult[4], ult[5], ult[6]], p = [ult[0], ult[1], ult[2]];
      const cima = faceDeCima(f, q), nMundo = qRot(q, f.faces[cima].normal), alinha = qEntre(nMundo, [0, 1, 0]);
      return { cima, q: qNorm(qMul(alinha, q)), p: [p[0], f.repouso, p[2]], r: RAIO_PLANO[b.spec.tipo] };
    });
    for (let it = 0; it < 40; it++) {
      let mexeu = false;
      for (let i = 0; i < alvos.length; i++) for (let j = i + 1; j < alvos.length; j++) {
        const A = alvos[i], B = alvos[j], dx = B.p[0] - A.p[0], dz = B.p[2] - A.p[2], d = Math.hypot(dx, dz), min = A.r + B.r + 0.05;
        if (d < min) { const nx = d > 1e-6 ? dx / d : 1, nz = d > 1e-6 ? dz / d : 0, e = (min - d) / 2; A.p[0] -= nx * e; A.p[2] -= nz * e; B.p[0] += nx * e; B.p[2] += nz * e; mexeu = true; }
      }
      for (const A of alvos) {
        const mx = Math.max(0, T.meiaLargura - A.r), mz = Math.max(0, T.meiaProf - A.r);
        A.p[0] = Math.min(mx, Math.max(-mx, A.p[0])); A.p[2] = Math.min(mz, Math.max(-mz, A.p[2]));
      }
      if (!mexeu) break;
    }
    // trecho final suave do último quadro simulado até a pose-alvo
    const extra = ARREMATE, quadros = total + extra;
    const dados = corpos.map((b, i) => {
      const f = b.f, src = amostras[i], out = new Float32Array(quadros * FRAME), al = alvos[i];
      out.set(src);
      const pi = [src[(total - 1) * FRAME], src[(total - 1) * FRAME + 1], src[(total - 1) * FRAME + 2]], qi = [src[(total - 1) * FRAME + 3], src[(total - 1) * FRAME + 4], src[(total - 1) * FRAME + 5], src[(total - 1) * FRAME + 6]];
      for (let k = 1; k <= extra; k++) {
        const t = k / extra, e = t * t * (3 - 2 * t), p = [pi[0] + (al.p[0] - pi[0]) * e, pi[1] + (al.p[1] - pi[1]) * e, pi[2] + (al.p[2] - pi[2]) * e], q = qMistura(qi, al.q, e), base = (total - 1 + k) * FRAME;
        out[base] = p[0]; out[base + 1] = p[1]; out[base + 2] = p[2]; out[base + 3] = q[0]; out[base + 4] = q[1]; out[base + 5] = q[2]; out[base + 6] = q[3];
      }
      // nunca atravessa o chão (tombos durante o voo)
      for (let k = 0; k < quadros; k++) {
        const base = k * FRAME, q = [out[base + 3], out[base + 4], out[base + 5], out[base + 6]];
        const baixo = out[base + 1] + Math.min(...f.vertices.map((v) => qRot(q, v)[1]));
        if (baixo < 0) out[base + 1] -= baixo;
      }
      return { rotulos: rotular(f, al.cima, specs[i].rotulo), face: al.cima, quadros: out };
    });
    return { dados, quadros: quadros + 0, duracaoMs: (quadros / FPS) * 1000, ...T };
  }

  const api = { FPS, P, forma, buffers, indiceFace, simular, semente, unidade, bandeja, qRot, qMul, PEGADA, LARG_MIN, RAZAO_PROF, D12_UV, D6_UV };
  if (typeof window !== 'undefined') window.DadosFisica = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
