// ============ Aba "Cenas" do jogador: vê o que o Historiador mostra e todas as rolagens da mesa ============
(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const FASES = { saraivada: 'Saraivadas de Abertura', posicao: 'Posição', engajamento: 'Engajamento', resolucao: 'Resolução' };
  const imgs = new Map(), pedidas = new Map(); let cena = null, gmId = null, ultimaCena = '', seguir = true;
  // GIF/vídeo: o arquivo vem da nuvem em pedaços e vira um endereço blob: (midias); estadoM guarda o que o Historiador mandou (tocando, ponto, versão)
  const midias = new Map(), lendoM = new Set(), tentM = new Map(); let estadoM = null, prefMudo = null;
  const meuNome = () => String((typeof state !== 'undefined' && state && state.nome) || '').trim();
  const visor = criarVisor($('#cena-visor'), { editavel: false, vazio: 'O Historiador ainda não mostrou nenhuma cena.', aoSelecionar: info, midiaMudoPadrao: true, aoMudo: (m) => { prefMudo = m; },
    podeMover: (t) => !!(cena && cena.moverLivre && t.meu), encaixar: () => !!(cena && cena.encaixar),
    aoMover: (id, x, y) => { if (gmId && Rede.conectado()) Rede.enviar('token-mover', { id, x, y, heroi: meuNome() }, gmId); } });
  Palco.ligar($('#cena-visor'), visor, { chave: 'jogador', grade: document.querySelector('#vista-cenas .cena-grade') });
  RedeUI.cenaJogador = { visor, imgs, midias, perfInfo, get cena() { return cena; } };
  RedeUI.feedVisivel = () => !$('#vista-cenas').hidden;
  RedeUI.montarFeed($('#cena-feed'));

  // ---------- ataque a partir do token: escolhe a arma, o Historiador autoriza, a rolagem sai com a sua ficha ----------
  let atq = null, selTok = null; // atq: { rid, tokenId, i, alvo, estado: 'esperando' | 'rolando' }
  const caixaAtq = document.createElement('div'); caixaAtq.id = 'cena-atq'; caixaAtq.className = 'cena-atq'; caixaAtq.setAttribute('aria-live', 'polite');
  $('#cena-info').insertAdjacentElement('afterend', caixaAtq);
  const armas = () => (typeof armaAtual === 'function' ? [0, 1, 2, 3].map((i) => [i, armaAtual(i)]).filter(([, a]) => a) : []);
  const PODE_PERFURAR = ['Arcos', 'Lanças', 'Espadas'];
  const BLOQUEIO_DEFENDER = { Machados: 1, Briga: 1, Espadas: 2, Lanças: 3 };
  // Perfurar (livro, p. 99, conforme o texto conferido pelo Historiador): cada ícone gasto soma ao resultado numérico do Dado de Façanha +1 (Espadas), +2 (Arcos) ou +3 (Lanças),
  // no máximo 10; com 10 o golpe é Perfurante. Runa e Olho não são alterados. Adversários: +2 por ícone, qualquer arma (p. 144). Mãos Inclementes soma +1 ao usar Perfurar.
  function perfInfo(r, g) {
    const at = r.atq || {}, fac = Number(at.fac) || 0, minP = at.minPerf || 10, n = r.icones || 0, por = at.porIcone || 1, facCom = (k) => (k ? Math.min(10, fac + por * k + (at.maos ? 1 : 0)) : fac);
    let precisa = 0; for (let k = 1; k <= n && !precisa; k++) if (facCom(k) >= minP) precisa = k;
    return { at, fac, minP, por, facCom, precisa, perfOk: !!at.perf || facCom(g.perfN) >= minP };
  }
  const livres = (r, g) => (r.icones || 0) - g.perfN - (g.defender ? 1 : 0) - (g.pancada ? 1 : 0);
  function pintarGasto() {
    const r = atq.r, g = atq.gasto, n = r.icones || 0, a = r.arma || {}, pes = (r.atq && r.atq.pesado) || 0;
    const pf = perfInfo(r, g), podePerf = (PODE_PERFURAR.includes(a.p) || a.n === 'Adaga') && !r.olho && n > 0, bonusDef = BLOQUEIO_DEFENDER[a.p] || 0, podeDef = bonusDef > 0 && !a.dist && !/à distância/i.test(a.nt || ''), podePanc = !!(r.atq && r.atq.escudo) && !/à distância/i.test(a.nt || ''), max = livres(r, g);
    caixaAtq.hidden = false;
    caixaAtq.innerHTML = `<h4>Acertou ${esc(atq.alvo)}! ${(window.Saber ? Saber.btn : () => '')('ataque')}</h4><p class="atq-msg">Você tem <b>${n}</b> ícone${n > 1 ? 's' : ''} de Sucesso. Como gastá-lo${n > 1 ? 's' : ''}?</p>
      <div class="atq-gasto"><span>Golpe Pesado ${(window.Saber ? Saber.btn : () => '')('pesado')} <small>(+${pes} de dano cada)</small></span><span class="atq-step"><button type="button" data-atq="menos" aria-label="Menos Golpe Pesado" ${g.pesado <= 0 ? 'disabled' : ''}>−</button><b>${g.pesado}</b><button type="button" data-atq="mais" aria-label="Mais Golpe Pesado" ${g.pesado >= max ? 'disabled' : ''}>+</button></span></div>
      ${podePerf ? (pf.at.perf ? '<p class="nota">Seu Dado de Façanha já produz um Golpe Perfurante: não é preciso gastar ícones em Perfurar.</p>' : `<div class="atq-gasto"><span>Perfurar ${(window.Saber ? Saber.btn : () => '')('perfurar')} <small>(Dado de Façanha ${pf.fac} → <b>${pf.facCom(g.perfN)}</b>, máximo 10; cada ícone soma +${pf.por} com esta arma${pf.at.maos ? ', mais +1 de Mãos Inclementes' : ''}. ${pf.precisa ? `Para o Golpe Perfurante você precisa de ${pf.precisa} ícone${pf.precisa > 1 ? 's' : ''}.` : `Mesmo com todos os ícones não chega a ${pf.minP}.`})</small></span><span class="atq-step"><button type="button" data-atq="perfmenos" aria-label="Menos ícones em Perfurar" ${g.perfN <= 0 ? 'disabled' : ''}>−</button><b>${g.perfN}</b><button type="button" data-atq="perfmais" aria-label="Mais ícones em Perfurar" ${max < 1 || pf.facCom(g.perfN) >= pf.minP ? 'disabled' : ''}>+</button></span></div>`) : ''}
      ${podeDef ? `<label class="atq-perf"><input type="checkbox" data-atq="defender" ${g.defender ? 'checked' : ''} ${!g.defender && max < 1 ? 'disabled' : ''}> Defender (1 ícone): seu Bloqueio sobe +${bonusDef} até o fim da rodada</label>${(window.Saber ? Saber.btn : () => '')('defender')}` : ''}
      ${podePanc ? `<label class="atq-perf"><input type="checkbox" data-atq="pancada" ${g.pancada ? 'checked' : ''} ${!g.pancada && max < 1 ? 'disabled' : ''}> Pancada de Escudo (1 ícone): se sua FORÇA superar o nível dele, ele perde 1 dado na rodada</label>${(window.Saber ? Saber.btn : () => '')('pancada')}` : ''}
      <p class="nota atq-previa">Previsto: o adversário perde <b>${(Number(a.d) || 0) + g.pesado * pes}</b> de Resistência${pf.perfOk ? ', com Golpe Perfurante (ele faz a Proteção)' : ''}${g.defender ? `. Defender: Bloqueio +${bonusDef} até o fim da rodada (aparece em "Efeitos ativos")` : ''}${g.pancada ? '. Pancada de Escudo: vale só até o fim da rodada' : ''}. Nada é aplicado até você confirmar.</p>
      <button type="button" data-atq="confirmar">Confirmar e aplicar o dano</button>`;
  }
  function pintarAtq() {
    if (atq && atq.estado === 'gastando') return pintarGasto();
    const t = selTok && cena && cena.tokens.find((x) => x.id === selTok);
    if (!t || t.tp !== 'a' || t.fora || !Rede.conectado() || !gmId) { caixaAtq.hidden = true; caixaAtq.innerHTML = ''; return; }
    caixaAtq.hidden = false;
    if (atq && atq.tokenId === t.id) {
      caixaAtq.innerHTML = atq.estado === 'esperando' ? `<p class="atq-msg"><span class="atq-pulso" aria-hidden="true"></span>Aguardando o Historiador autorizar o ataque a <b>${esc(t.nome)}</b>…</p><button type="button" class="sec" data-atq="cancelar">Cancelar</button>` : `<p class="atq-msg">Rolando o ataque a <b>${esc(t.nome)}</b>…</p>`;
      return;
    }
    const ar = armas();
    caixaAtq.innerHTML = `<h4>Atacar ${esc(t.nome)} ${(window.Saber ? Saber.btn : () => '')('ataque')}</h4>` + (ar.length ? `<div class="atq-armas">${ar.map(([i, a]) => `<button type="button" class="atq-arma" data-atq="arma" data-i="${i}"><b>${esc(a.n)}</b><small>Dano ${a.d} · Ferimento ${a.f}</small></button>`).join('')}</div><p class="nota">Usa as armas e os valores da sua ficha. O Historiador precisa autorizar a rolagem; o dano é aplicado ao acertar.</p>` : '<p class="nota">Escolha uma arma na sua ficha (seção de combate) para poder atacar.</p>');
  }
  caixaAtq.addEventListener('change', (e) => { const k = e.target.dataset.atq; if (['defender', 'pancada'].includes(k) && atq && atq.gasto) { const g = atq.gasto; g[k] = e.target.checked; g.pesado = Math.max(0, Math.min(g.pesado, livres(atq.r, g))); pintarGasto(); } });
  caixaAtq.addEventListener('click', (e) => {
    const b = e.target.closest('[data-atq]'); if (!b) return;
    if (atq && atq.estado === 'gastando' && atq.gasto) { const g = atq.gasto;
      if (b.dataset.atq === 'mais') { if (g.pesado < livres(atq.r, g)) g.pesado++; return pintarGasto(); }
      if (b.dataset.atq === 'perfmais') { if (livres(atq.r, g) >= 1 && !perfInfo(atq.r, g).perfOk) { g.perfN++; g.pesado = Math.max(0, Math.min(g.pesado, livres(atq.r, g))); } return pintarGasto(); }
      if (b.dataset.atq === 'perfmenos') { if (g.perfN > 0) g.perfN--; return pintarGasto(); }
      if (b.dataset.atq === 'menos') { if (g.pesado > 0) g.pesado--; return pintarGasto(); }
      if (b.dataset.atq === 'confirmar') return enviarResultadoAtq();
      return; }
    if (b.dataset.atq === 'cancelar') { if (atq) Rede.enviar('ataque-cancelar', { rid: atq.rid }, gmId); atq = null; return pintarAtq(); }
    const t = cena && cena.tokens.find((x) => x.id === selTok), i = +b.dataset.i, a = armaAtual(i); if (!t || !a || atq) return;
    atq = { rid: Math.random().toString(36).slice(2, 9), tokenId: t.id, i, alvo: t.nome, estado: 'esperando' };
    Rede.enviar('ataque-pedir', { rid: atq.rid, tokenId: t.id, alvo: t.nome, arma: a.n, dist: /à distância/i.test(a.nt || ''), heroi: (typeof state !== 'undefined' && state.nome) || 'Jogador' }, gmId); pintarAtq();
  });
  RedeUI.on('ataque-ok', (env) => {
    const d = env.d || {}; if (!atq || d.rid !== atq.rid) return; atq.estado = 'rolando'; pintarAtq();
    const bt = document.querySelector(`.atacar[data-i="${atq.i}"]`); if (!bt) { atq = null; return pintarAtq(); }
    bt.click(); const m = document.querySelector('#r-mod'); if (m) m.value = d.bloqueio || 0; // Bloqueio do adversário soma ao NA
    document.querySelector('#r-rolar').click();
  });
  RedeUI.on('ataque-negado', (env) => { const d = env.d || {}; if (!atq || d.rid !== atq.rid) return; atq = null; pintarAtq(); RedeUI.aviso(d.motivo || 'O Historiador não autorizou este ataque.'); });
  RedeUI.on('ataque-aplicado', (env) => { if (env.d && env.d.texto) RedeUI.aviso(env.d.texto); });
  // a rolagem normal da ficha avisa quando um ataque termina: manda o resultado ao Historiador, que aplica dano e ferimento
  window.aoAtaqueRolado = (r) => {
    if (!atq || atq.estado !== 'rolando') return; atq.r = r;
    if (r.ok && (r.icones || 0) > 0) { atq.estado = 'gastando'; atq.gasto = { pesado: r.icones, perfN: 0, defender: false, pancada: false }; pintarAtq(); return; } // escolhe como gastar os ícones
    enviarResultadoAtq();
  };
  function enviarResultadoAtq() {
    const r = atq.r, a = r.arma || {}, g = atq.gasto || { pesado: 0, perfN: 0, defender: false, pancada: false };
    Rede.enviar('ataque-resultado', { rid: atq.rid, tokenId: atq.tokenId, heroi: (typeof state !== 'undefined' && state.nome) || 'Jogador', arma: a.n, dano: a.d, ferim: a.f, ok: !!r.ok, grau: r.grau, icones: r.ok ? g.pesado : 0, pesado: r.atq ? r.atq.pesado : 0, perf: perfInfo(r, g).perfOk, defender: g.defender ? (BLOQUEIO_DEFENDER[a.p] || 0) : 0, pancada: !!g.pancada, forca: r.atq ? r.atq.forca : 0 }, gmId);
    atq = null; setTimeout(pintarAtq, 0);
  }

  function info(id) {
    selTok = id;
    const t = cena && cena.tokens.find((x) => x.id === id), el = $('#cena-info'); if (!t) { el.textContent = ''; pintarAtq(); return; }
    const partes = [`${t.nome}`]; if (t.res != null) partes.push(`Resistência ${t.res}/${t.resMax}`); if (t.fora) partes.push('fora de combate'); if (t.estados?.length) partes.push(t.estados.join(', '));
    el.textContent = partes.join(' · '); pintarAtq();
  }
  const tentativas = new Map(), parciais = new Map();
  function pedir(keys) {
    const k = [...new Set(keys)].filter((x) => !imgs.has(x) && !parciais.has(x) && (!pedidas.get(x) || Date.now() - pedidas.get(x) > 6000)); if (!k.length || !gmId || !Rede.conectado()) return;
    k.forEach((x) => {
      pedidas.set(x, Date.now()); const t = (tentativas.get(x) || 0) + 1; tentativas.set(x, t);
      if (t <= 8) setTimeout(() => { if (!imgs.has(x) && !parciais.has(x)) pedir([x]); }, 6500); // nada chegou: pede de novo
    });
    k.forEach(async (x) => { if (!window.Nuvem) return; const src = await Nuvem.ler(Rede.sala, x); if (src && !imgs.has(x)) { imgs.set(x, src); aplicar(); } });
    Rede.enviar('cena-pedir', { keys: k }, gmId);
  }
  function retomar(key) {
    const m = parciais.get(key); if (!m || imgs.has(key)) return; if (++m.tent > 12) { parciais.delete(key); pedidas.delete(key); return; }
    const faltam = []; for (let i = 0; i < m.n; i++) if (m.p[i] === undefined) faltam.push(i);
    if (gmId && Rede.conectado()) Rede.enviar('cena-pedir', { faltam: { [key]: faltam } }, gmId); m.t = setTimeout(() => retomar(key), 3000);
  }
  function pedirMidia(f) {
    const key = f.key; if (!key || f.url || midias.has(key) || lendoM.has(key) || !gmId || !Rede.conectado() || !window.Nuvem) return;
    lendoM.add(key);
    Nuvem.lerMidia(Rede.sala, key, (p) => { if (cena && cena.fundo && cena.fundo.key === key && !midias.has(key)) visor.aviso(`Carregando o vídeo… ${Math.round(p * 100)}%`); }).then((url) => {
      lendoM.delete(key); if (url) { midias.set(key, url); aplicar(); return; }
      const t = (tentM.get(key) || 0) + 1; tentM.set(key, t); if (!(cena && cena.fundo && cena.fundo.key === key)) return;
      if (t > 12) { visor.aviso('Não consegui carregar o vídeo da cena.'); return; }
      if (gmId && Rede.conectado()) Rede.enviar('cena-pedir', { midias: [key] }, gmId); // ainda não está na nuvem: o Historiador envia e avisa
      setTimeout(() => { if (cena && cena.fundo && cena.fundo.key === key && !midias.has(key)) pedirMidia(cena.fundo); }, 7000);
    });
  }
  RedeUI.on('cena-midia-ok', (env) => { const key = env.d && env.d.key; if (cena && cena.fundo && cena.fundo.key === key) { tentM.delete(key); pedirMidia(cena.fundo); } });
  RedeUI.on('cena-midia', (env) => { const d = env.d || {}; if (cena && cena.fundo && cena.fundo.key === d.key) { estadoM = { ...d, quando: performance.now(), aplicado: false }; aplicar(); } });
  RedeUI.on('cena-img-nuvem', async (env) => {
    const key = env.d && env.d.key; if (!key || imgs.has(key)) return;
    const src = window.Nuvem ? await Nuvem.ler(Rede.sala, key) : null;
    if (src) { imgs.set(key, src); aplicar(); } else if (gmId && Rede.conectado()) Rede.enviar('cena-pedir', { keys: [key], semNuvem: true }, gmId); // nuvem falhou: pede em pedaços
  });
  RedeUI.on('cena-img-p', (env) => {
    const { key, i, n, d } = env.d || {}; if (!key || imgs.has(key) || !(n > 0)) return;
    let m = parciais.get(key); if (!m) { m = { n, p: [], cnt: 0, tent: 0 }; parciais.set(key, m); }
    if (m.p[i] === undefined) { m.p[i] = d; m.cnt++; }
    clearTimeout(m.t); if (m.cnt >= m.n) { parciais.delete(key); imgs.set(key, m.p.join('')); aplicar(); return; }
    m.t = setTimeout(() => retomar(key), 2500);
  });
  function aplicar() {
    const faltam = [];
    if (!cena) { visor.definirFundo(null); visor.aviso(''); visor.definirTokens([]); visor.definirTracos([]); $('#cena-titulo').textContent = 'Cenas'; $('#cena-combate').hidden = true; $('#cena-info').textContent = ''; return; }
    let fundo = null; const fv = cena.fundo && cena.fundo.tipo === 'video' ? cena.fundo : null;
    if (fv) { // GIF ou vídeo: link direto, ou arquivo lido da nuvem
      const src = fv.url || midias.get(fv.key);
      if (src) { fundo = { tipo: 'video', src, w: fv.w, h: fv.h, mime: fv.mime, loop: fv.loop !== false }; visor.midiaMudo(prefMudo != null ? prefMudo : !fv.som); } else faltam.push(fv);
    } else if (cena.fundo) { if (cena.fundo.tipo === 'mapa') fundo = { tipo: 'mapa', modo: cena.fundo.modo }; else { const src = imgs.get(cena.fundo.key); if (src) fundo = { tipo: 'imagem', src, w: cena.fundo.w, h: cena.fundo.h }; else faltam.push(cena.fundo.key); } }
    visor.definirFundo(fundo);
    if (fv && fundo && estadoM && estadoM.key === fv.key && !estadoM.aplicado) { estadoM.aplicado = true; visor.midiaEstado(estadoM); }
    visor.aviso(fv && !fundo ? 'Carregando o vídeo…' : '');
    visor.definirTokens(cena.tokens.map((t) => { const src = t.k ? imgs.get(t.k) : ''; if (t.k && !src) faltam.push(t.k); return { ...t, img: src || '', meu: t.tp === 'h' && !!meuNome() && String(t.nome).trim() === meuNome() }; }));
    visor.definirTracos(cena.desenhos || []);
    pedir(faltam.filter((x) => typeof x === 'string')); faltam.filter((x) => typeof x === 'object').forEach(pedirMidia); $('#cena-titulo').textContent = cena.titulo || 'Cena';
    const c = cena.combate, box = $('#cena-combate');
    if (c && c.ativo) { box.hidden = false; box.innerHTML = `<div class="cena-rodada"><small>Rodada</small><b>${c.fase === 'saraivada' ? '–' : c.rodada}</b></div><div><strong>${esc(FASES[c.fase] || '')}</strong><ol class="cena-ordem">${(c.ordem || []).map((o) => `<li class="${o.agiu ? 'feito' : ''}${o.tp === 'a' ? ' adv' : ''}${o.fora ? ' fora' : ''}">${esc(o.nome)}</li>`).join('')}</ol></div>`; } else box.hidden = true;
    if (seguir && cena.vista) visor.irPara(cena.vista);
    if (visor.selecionado() && !cena.tokens.find((t) => t.id === visor.selecionado())) { visor.selecionar(null); $('#cena-info').textContent = ''; } else if (visor.selecionado()) info(visor.selecionado());
  }
  function avisoConexao() { $('#cena-aviso').innerHTML = Rede.conectado() ? (cena ? '' : 'Conectado à sala. Quando o Historiador mostrar uma cena, ela aparece aqui.') : 'Você não está conectado a uma sala. <button type="button" class="link-btn" id="cena-conectar">Conectar à mesa</button> para ver as cenas e as rolagens dos outros jogadores.'; }
  document.addEventListener('click', (e) => { if (e.target.id === 'cena-conectar') RedeUI.abrirConexao(); });
  Rede.on('estado', avisoConexao); avisoConexao();

  RedeUI.on('cena', (env) => {
    gmId = env.de; const nova = !cena || cena.id !== env.d.id; cena = env.d;
    const m = cena.midia, fk = cena.fundo && cena.fundo.key; if (m && fk && (!estadoM || estadoM.key !== fk || estadoM.ver !== m.ver)) estadoM = { ...m, key: fk, quando: performance.now(), aplicado: false };
    aplicar(); avisoConexao(); pintarAtq();
    const marca = JSON.stringify([env.d.id, env.d.fundo]); if (marca !== ultimaCena) { ultimaCena = marca; if ($('#vista-cenas').hidden) RedeUI.aviso('O Historiador mostrou uma cena. Abra a aba Cenas.'); }
  });
  RedeUI.on('cena-img', (env) => { imgs.set(env.d.key, env.d.src); aplicar(); });
  RedeUI.on('cena-fim', () => { cena = null; estadoM = null; ultimaCena = ''; aplicar(); avisoConexao(); });
  RedeUI.on('cena-foco', (env) => { if (cena) visor.irPara(env.d.vista); });
  $('#cena-seguir').checked = seguir; $('#cena-seguir').onchange = (e) => { seguir = e.target.checked; if (seguir && cena && cena.vista) visor.irPara(cena.vista); };
  $('#cena-ajustar').onclick = () => visor.ajustar();
  // ao entrar na sala depois que o Historiador já estava projetando, pede o estado atual
  Rede.on('presenca', (p) => { if (!cena && [...p.values()].some((x) => x.papel === 'gm')) Rede.enviar('cena-pedir', { keys: [], estado: true }); });
})();
