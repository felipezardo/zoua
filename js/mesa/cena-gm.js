// ============ Cenas do Historiador: mapa ou imagem com tokens por cima, mostrado aos jogadores ============
(() => {
  const C = () => mesa.cena, esc2 = esc;
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + s.length.toString(36); };
  const imgPorKey = new Map(); let visor = null, sel = null, tSync, tVista;
  // GIF/vídeo da biblioteca: o endereço blob: de cada arquivo é criado uma vez por sessão; a chave na nuvem é estável por item
  const urlsLib = new Map(), midiasOk = new Set(), midiaSubindo = new Map();
  const srcMidia = (it) => { if (it.url) return it.url; if (!urlsLib.has(it.id)) urlsLib.set(it.id, URL.createObjectURL(it.blob)); return urlsLib.get(it.id); };
  const chaveMidia = (f) => 'm' + f.lib;
  const rotuloMidia = (o) => (o && o.tipo === 'video' ? (/^image\//.test(o.mime || '') ? 'GIF' : 'Vídeo') : '');
  C().ativa = false; // a cena sempre volta oculta ao abrir a página
  C().aoVivo = true; // a vista do Historiador sempre acompanha os jogadores (sem botão de "levar até aqui")

  // ---------- tokens da cena ----------
  function resolver(t) {
    if (t.tp === 'h') { const h = mesa.herois[t.ref]; if (!h) return null; const d = derivar(h.ficha);
      return { id: t.id, tp: 'h', ref: t.ref, nome: h.nome, x: t.x, y: t.y, esc: t.esc || 1, img: h.ficha.retrato || Arte.heroi(h.ficha.cultura), cor: COR_HEROI, pct: d.resMax ? Math.round(h.res / d.resMax * 100) : null, res: h.res, resMax: d.resMax, fora: h.res <= 0, badges: [h.exausto && 'E', h.arrasado && 'A', h.ferido && 'F', ...(h.efeitos || []).map((e) => e.sigla || '!')].filter(Boolean), estados: COND.filter(([k]) => h[k]).map(([, n]) => n), oculto: !!t.oculto }; }
    const a = mesa.advs.find((x) => x.id === t.ref); if (!a) return null;
    return { id: t.id, tp: 'a', ref: t.ref, nome: a.nome, x: t.x, y: t.y, esc: t.esc || 1, img: a.img || ((Arte.adv(a.baseId, a.categoria) || {}).rosto || ''), cor: a.cor, pct: a.resMax ? Math.round(a.res / a.resMax * 100) : null, res: a.res, resMax: a.resMax, fora: a.res <= 0, badges: a.feridas ? ['F'] : [], estados: [], oculto: !!t.oculto };
  }
  // número de iniciativa no token (só com o combate em andamento): a ordem de resolução da Mesa
  const tokensGM = () => { const om = {}; if (mesa.combate && mesa.combate.ativo) ordemCombate().forEach(([tp, e], i) => { om[tp + ':' + e.id] = i + 1; }); return C().tokens.map(resolver).filter(Boolean).map((t) => { const e = entidade(t.tp, t.ref); return { ...t, ord: om[t.tp + ':' + t.ref] || 0, agiu: !!(e && e.agiu) }; }); };
  const fundoLocal = () => { const f = C().fundo; return !f || f.tipo === 'nenhum' ? null : f.tipo === 'mapa' ? { tipo: 'mapa', modo: f.modo } : f.tipo === 'video' ? (f.src ? { tipo: 'video', src: f.src, w: f.w, h: f.h, mime: f.mime, loop: f.loop !== false } : null) : { tipo: 'imagem', src: f.src, w: f.w, h: f.h }; };

  // ---------- estrutura ----------
  function montar() {
    $('#v-cenas').innerHTML = `<header class="mesa-topo"><h2>Cenas</h2><div class="acoes"><button type="button" id="cena-proj" aria-pressed="false">Mostrar cena</button></div></header>
      <section class="cena-fila" aria-label="Imagens, GIFs e vídeos da cena"><div class="fila-topo"><h3>Imagens, GIFs e vídeos</h3><div class="mus-add fila-add"><label class="btn-arq">Adicionar imagens, GIFs ou vídeos<input type="file" id="bib-arq" accept="image/*,video/*" multiple hidden></label><input id="fila-link" aria-label="Link de uma imagem, GIF ou vídeo" placeholder="…ou cole o link de uma imagem, GIF ou vídeo" autocomplete="off"><button type="button" id="fila-add-link">Adicionar link</button></div></div><p class="nota">Clique num item para mostrá-lo aos jogadores na hora, com a mesma vista que você está usando. GIFs e vídeos (até ${Midia.tam(Midia.LIMITE)}) tocam em todas as telas; para arquivos maiores, use o link direto do arquivo (.mp4, .webm ou .gif). (Os mapas de Eriador ficam na aba Jornada.)</p><div id="fila-grade" class="bib-grade fila" role="list"></div></section>
      <section class="cena-fila salvas" aria-label="Cenas salvas"><div class="fila-topo"><h3>Cenas salvas</h3><div class="mus-add"><button type="button" id="cs-salvar">Salvar a cena atual</button></div></div><p class="nota">Guarda o fundo, os tokens e os desenhos de agora para abrir depois com um clique (se a cena estiver sendo mostrada, os jogadores já veem a nova).</p><ul id="cs-lista" class="mus-faixas"></ul></section>
      <section class="cena-fila trilha" aria-label="Trilha sonora"><div class="fila-topo"><h3>Trilha sonora</h3></div><div id="cena-trilha-corpo"></div></section>
      <div class="cena-barra"><label class="cond-lbl" id="cena-encaixar-l" hidden><input type="checkbox" id="cena-encaixar"> Encaixar nos hexágonos</label><label class="cond-lbl"><input type="checkbox" id="cena-vida"> Mostrar a vida dos adversários</label><label class="cond-lbl"><input type="checkbox" id="cena-mover-livre"> Jogadores movem o próprio token</label>
        <span class="cena-midia-opc" id="cena-midia-opc" hidden><label class="cond-lbl"><input type="checkbox" id="cena-midia-loop"> Repetir o vídeo</label><label class="cond-lbl"><input type="checkbox" id="cena-midia-som"> Com som para os jogadores</label></span>
        <label class="campo cena-tit">Título<input id="cena-titulo-in" autocomplete="off"></label></div>
      <div class="cena-grade"><div class="cena-palco"><div id="cena-visor-gm"></div><div id="cena-sel" class="cena-sel" aria-live="polite"></div></div>
        <aside class="cena-lado"><h3>Colocar na cena</h3><div id="cena-paleta"></div><div id="cena-combate-gm" class="cena-combate-gm"></div><h3>Rolagens da mesa</h3><ol id="cena-feed-gm" class="rede-feed-lista cena-feed"></ol></aside></div>`;
    visor = criarVisor($('#cena-visor-gm'), { editavel: true, vazio: 'Escolha um fundo e coloque os tokens.', encaixar: () => C().encaixar, controlaMidia: true, midiaMudoPadrao: true, aoMidia: enviarEstadoMidia,
      aoSelecionar: (id) => { sel = id; renderSel(); }, aoAbrir: (id) => { const t = C().tokens.find((x) => x.id === id); if (t) abrirToken(t.tp, t.ref); },
      aoMover: (id, x, y) => { const t = C().tokens.find((q) => q.id === id); if (t) { t.x = x; t.y = y; salvar(); sincronizar(); } },
      aoTraco: (t) => { const c = C(); c.desenhos = (c.desenhos || []).concat([t]).slice(-250); salvar(); sincronizar(true); },
      aoApagar: (ids) => { const c = C(); c.desenhos = (c.desenhos || []).filter((t) => !ids.includes(t.id)); salvar(); sincronizar(true); },
      aoVista: () => { if (C().aoVivo) { clearTimeout(tVista); tVista = setTimeout(() => sincronizar(), 250); } } });
    reidratarFundo(); visor.definirTracos(C().desenhos || []); montarFerramentas(); renderSalvas(); Palco.ligar($('#cena-visor-gm'), visor, { chave: 'gm', grade: $('#v-cenas .cena-grade') });
    RedeUI.montarFeed($('#cena-feed-gm'));
    atualizar(); carregarBib(); if (window.desenharMusica) desenharMusica();
  }
  RedeUI.feedVisivel = () => !$('#v-cenas').hidden;

  // ---------- atualização da tela ----------
  function atualizar() {
    if (!visor) return; const c = C();
    renderFila();
    $('#cena-proj').setAttribute('aria-pressed', String(c.ativa)); $('#cena-proj').textContent = c.ativa ? 'Esconder cena' : 'Mostrar cena'; $('#cena-proj').classList.toggle('on', c.ativa);
    const set = (id, v) => { const e = $('#' + id); if (e && e !== document.activeElement) e.checked = v; };
    set('cena-encaixar', c.encaixar); set('cena-vida', c.mostrarVida); set('cena-mover-livre', c.moverLivre); set('cena-ao-vivo', c.aoVivo); if ($('#cena-titulo-in') !== document.activeElement) $('#cena-titulo-in').value = c.titulo;
    const fv = c.fundo && c.fundo.tipo === 'video' && rotuloMidia(c.fundo) === 'Vídeo' ? c.fundo : null; $('#cena-midia-opc').hidden = !fv; if (fv) { set('cena-midia-loop', fv.loop !== false); set('cena-midia-som', !!fv.som); }
    visor.definirFundo(fundoLocal()); visor.definirTokens(tokensGM()); renderPaleta(); renderSel(); renderCombateGM();
  }
  function renderPaleta() {
    const naCena = new Set(C().tokens.map((t) => t.ref)), item = (tp, e) => `<li><button type="button" class="pal-item${naCena.has(e.id) ? ' na-cena' : ''}" data-pal="${tp}:${e.id}" aria-label="${naCena.has(e.id) ? 'Tirar' : 'Colocar'} ${esc2(e.nome)} ${naCena.has(e.id) ? 'da' : 'na'} cena">${avatar(tp, e, 'mini')} <span class="pal-nome">${esc2(e.nome)}</span> <small>${naCena.has(e.id) ? 'tirar' : '+ colocar'}</small></button></li>`;
    const hs = Object.values(mesa.herois), as = mesa.advs;
    $('#cena-paleta').innerHTML = `<ul class="pal-lista"><li class="pal-t">Heróis</li>${hs.map((h) => item('h', h)).join('') || '<li class="nota">Nenhum herói (importe na Companhia ou aguarde os jogadores se conectarem).</li>'}<li class="pal-t">Adversários em jogo</li>${as.map((a) => item('a', a)).join('') || '<li class="nota">Adicione adversários pela aba Adversários.</li>'}</ul>`;
  }
  function renderSel() {
    const t = sel && C().tokens.find((x) => x.id === sel), d = t && resolver(t), el = $('#cena-sel');
    if (!t || !d) { el.innerHTML = '<p class="nota">Toque num token para selecioná-lo. Dê dois toques para abrir o painel dele (ataques, vida, condições).</p>'; return; }
    el.innerHTML = `<strong>${esc2(d.nome)}</strong> <span class="nota">${d.tp === 'a' ? (t.oculto ? 'oculto dos jogadores' : 'visível aos jogadores') : ''}</span>
      <div class="ch-acoes"><button type="button" data-csel="abrir">Abrir painel</button><button type="button" class="sec" data-csel="maior" aria-label="Aumentar o token">Maior</button><button type="button" class="sec" data-csel="menor" aria-label="Diminuir o token">Menor</button>${d.tp === 'a' ? `<button type="button" class="sec" data-csel="ocultar">${t.oculto ? 'Mostrar aos jogadores' : 'Ocultar dos jogadores'}</button>` : ''}<button type="button" class="sec perigo" data-csel="remover">Tirar da cena</button></div>`;
  }
  function renderCombateGM() {
    const c = mesa.combate, el = $('#cena-combate-gm');
    el.innerHTML = c.ativo ? `<p><strong>Rodada ${c.fase === 'saraivada' ? '–' : c.rodada}</strong> · ${esc2(FASES.find(([id]) => id === c.fase)[1])}</p><button type="button" data-acao="proxima">Próxima fase</button>` : '<button type="button" class="sec" data-acao="iniciar">Iniciar combate</button>';
  }

  // ---------- ações ----------
  function colocar(tp, ref) {
    if (C().tokens.some((t) => t.ref === ref)) { C().tokens = C().tokens.filter((t) => t.ref !== ref); if (sel && !C().tokens.find((t) => t.id === sel)) sel = null; }
    else { let [x, y] = visor.centro(); const j = () => (Math.random() - 0.5) * 120; x += j(); y += j(); C().tokens.push({ id: 't' + uid(), tp, ref, x: Math.round(x), y: Math.round(y), esc: 1, oculto: false }); }
    salvar(); atualizar(); sincronizar();
  }
  function lerImagem(file, max) { return reduzirImagem(file, max).then((src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok({ src, w: im.width, h: im.height }); im.onerror = no; im.src = src; })); }
  document.addEventListener('click', (e) => {
    const t = e.target;
    const f = t.closest('[data-fundo]'); if (f) { const k = f.dataset.fundo; if (k === 'imagem') { abrirBibImg(); } else { const antes = C().fundo; C().fundo = k === 'nenhum' ? { tipo: 'nenhum' } : { tipo: 'mapa', modo: k }; fundoMudou(antes); salvar(); mostrar(); } return; }
    const p = t.closest('[data-pal]'); if (p) { const [tp, ref] = p.dataset.pal.split(':'); colocar(tp, ref); return; }
    const s = t.closest('[data-csel]'); if (s) { const tk = C().tokens.find((x) => x.id === sel); if (!tk) return; const k = s.dataset.csel;
      if (k === 'abrir') abrirToken(tk.tp, tk.ref); else if (k === 'maior') tk.esc = Math.min(4, +((tk.esc || 1) + 0.25).toFixed(2)); else if (k === 'menor') tk.esc = Math.max(0.5, +((tk.esc || 1) - 0.25).toFixed(2)); else if (k === 'ocultar') tk.oculto = !tk.oculto; else if (k === 'remover') { C().tokens = C().tokens.filter((x) => x.id !== sel); sel = null; visor.selecionar(null); }
      salvar(); atualizar(); sincronizar(); return; }
    if (t.id === 'cena-proj') { C().ativa = !C().ativa; if (C().ativa) { if (!redeOn()) { C().ativa = false; RedeUI.aviso('Conecte-se a uma sala (botão de sinal na barra) para mostrar a cena aos jogadores.'); RedeUI.abrirConexao(); } else { enviarCena(); Rede.enviar('cena-foco', { vista: visor.vista() }); RedeUI.aviso('Cena visível para os jogadores.'); } } else if (redeOn()) { Rede.enviar('cena-fim', {}); RedeUI.aviso('Cena oculta dos jogadores.'); } atualizar(); return; }
  });
  document.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.id === 'cena-encaixar') { C().encaixar = t.checked; salvar(); } else if (t.id === 'cena-vida') { C().mostrarVida = t.checked; salvar(); sincronizar(); } else if (t.id === 'cena-ao-vivo') { C().aoVivo = t.checked; salvar(); sincronizar(); } else if (t.id === 'cena-mover-livre') { C().moverLivre = t.checked; salvar(); sincronizar(true); RedeUI.aviso(t.checked ? 'Os jogadores agora movem o próprio token.' : 'Só você move os tokens.'); }
    else if (t.id === 'cena-titulo-in') { C().titulo = t.value.trim() || 'Cena'; salvar(); sincronizar(); }
    else if (t.id === 'cena-midia-loop' || t.id === 'cena-midia-som') { const f = C().fundo; if (f && f.tipo === 'video') { if (t.id === 'cena-midia-loop') f.loop = t.checked; else f.som = t.checked; salvar(); atualizar(); sincronizar(true); } }
  });

  // ---------- sincronização com os jogadores ----------
  // a mesa guardada não repete a imagem de fundo: ao abrir, ela volta da biblioteca (ou do arquivo de mesa, que é completo)
  function reidratarFundo() {
    const f = C().fundo;
    if (f && f.tipo === 'video' && !f.src) { // GIF/vídeo: o endereço blob: não sobrevive ao recarregar; refaz a partir da biblioteca (ou do link)
      if (f.url) { f.src = f.url; return; } if (!f.lib || !window.Biblioteca) return;
      Biblioteca.obter(f.lib).then((it) => { if (C().fundo !== f) return; if (it && it.blob) { f.src = srcMidia(it); atualizar(); } else { C().fundo = { tipo: 'nenhum' }; salvar(); atualizar(); RedeUI.aviso('O GIF ou vídeo de fundo da cena não está mais na biblioteca deste navegador.'); } }).catch(() => {}); return;
    }
    if (!f || f.tipo !== 'imagem' || f.src || !f.lib || !window.Biblioteca) return;
    Biblioteca.obter(f.lib).then((it) => { if (it && C().fundo === f) { f.src = it.src; atualizar(); } else if (!it && C().fundo === f) { C().fundo = { tipo: 'nenhum' }; salvar(); atualizar(); RedeUI.aviso('A imagem de fundo da cena não está mais na biblioteca deste navegador.'); } }).catch(() => {});
  }

  // ---------- cenas salvas: preparar antes da sessão e abrir com um clique ----------
  const clonar = (o) => JSON.parse(JSON.stringify(o));
  const fundoSemSrc = (f) => { const c = clonar(f || { tipo: 'nenhum' }); if (c.tipo === 'imagem' && c.lib) delete c.src; if (c.tipo === 'video' && String(c.src || '').startsWith('blob:')) delete c.src; return c; };
  const salvaDe = (id) => (mesa.cenas || []).find((x) => x.id === id);
  function instantaneo(idAntigo) { const c = C(); return { id: idAntigo || 's' + Math.random().toString(36).slice(2, 8), titulo: c.titulo || 'Cena', fundo: fundoSemSrc(c.fundo), tokens: clonar(c.tokens), desenhos: clonar(c.desenhos || []), atualizada: Date.now() }; }
  function renderSalvas() {
    const ul = $('#cs-lista'); if (!ul) return; const l = mesa.cenas || [];
    ul.innerHTML = l.length ? l.map((s) => `<li class="mus-faixa"><button type="button" class="mus-play" data-cs="abrir" data-id="${esc2(s.id)}" aria-label="Abrir a cena ${esc2(s.titulo)}">▶</button><span class="mus-nome">${esc2(s.titulo)}</span><small>${s.tokens.length} token${s.tokens.length === 1 ? '' : 's'}${(s.desenhos || []).length ? ' · desenhos' : ''}${s.fundo && s.fundo.tipo === 'imagem' ? ' · imagem' : ''}${s.fundo && s.fundo.tipo === 'video' ? ' · ' + rotuloMidia(s.fundo).toLowerCase() : ''}</small><button type="button" class="mini-b" data-cs="atualizar" data-id="${esc2(s.id)}" title="Substituir esta cena guardada pela cena atual">Atualizar</button><button type="button" class="mus-x" data-cs="excluir" data-id="${esc2(s.id)}" aria-label="Excluir a cena ${esc2(s.titulo)}">×</button></li>`).join('') : '<li class="nota">Nenhuma cena salva ainda. Monte uma cena, dê um nome em "Título" e use "Salvar a cena atual".</li>';
  }
  async function abrirSalva(id) {
    const s = salvaDe(id); if (!s) return; const c = C(), f = clonar(s.fundo);
    if (f.tipo === 'imagem' && !f.src && f.lib) { const it = window.Biblioteca ? await Biblioteca.obter(f.lib).catch(() => null) : null; if (it) f.src = it.src; else { f.tipo = 'nenhum'; delete f.lib; RedeUI.aviso('A imagem desta cena não está mais na biblioteca; ela abre sem fundo.'); } }
    if (f.tipo === 'video' && !f.src) { if (f.url) f.src = f.url; else { const it = f.lib && window.Biblioteca ? await Biblioteca.obter(f.lib).catch(() => null) : null; if (it && it.blob) f.src = srcMidia(it); else { f.tipo = 'nenhum'; delete f.lib; RedeUI.aviso('O GIF ou vídeo desta cena não está mais na biblioteca; ela abre sem fundo.'); } } }
    c.id = 'c' + Math.random().toString(36).slice(2, 7); c.titulo = s.titulo; c.fundo = f; c.tokens = clonar(s.tokens).filter((t) => entidade(t.tp, t.ref)); c.desenhos = clonar(s.desenhos || []);
    visor.definirTracos(c.desenhos); salvar(); atualizar();
    if (c.ativa && redeOn()) mostrar(); else if (c.ativa) RedeUI.aviso('Cena aberta. Conecte-se a uma sala para os jogadores verem.');
    RedeUI.aviso('Cena aberta: ' + s.titulo);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cs]'); if (!b && e.target.id !== 'cs-salvar') return;
    if (e.target.id === 'cs-salvar') { (mesa.cenas = mesa.cenas || []).unshift(instantaneo()); mesa.cenas = mesa.cenas.slice(0, 60); salvar(); renderSalvas(); return RedeUI.aviso('Cena salva: ' + C().titulo); }
    const id = b.dataset.id, k = b.dataset.cs;
    if (k === 'abrir') abrirSalva(id);
    else if (k === 'atualizar') { const i = mesa.cenas.findIndex((x) => x.id === id); if (i >= 0) { mesa.cenas[i] = instantaneo(id); salvar(); renderSalvas(); RedeUI.aviso('Cena guardada atualizada.'); } }
    else if (k === 'excluir') { const s = salvaDe(id); if (s) confirmar('Excluir a cena salva?', `"${s.titulo}" some da lista (a cena em uso não muda).`, () => { mesa.cenas = mesa.cenas.filter((x) => x.id !== id); salvar(); renderSalvas(); }, 'Excluir'); }
  });

  // ---------- ferramentas sobre a cena: mover, desenhar, apagar ----------
  const CORES = [['#b3322c', 'Vermelho'], ['#2a1c14', 'Tinta escura'], ['#f2e9d4', 'Papel'], ['#b08a45', 'Ouro velho']];
  let ferr = { tipo: 'mao', cor: CORES[0][0], esp: 3 };
  function montarFerramentas() {
    const box = $('#cena-visor-gm'); if (box.querySelector('.visor-ferr')) return;
    box.insertAdjacentHTML('beforeend', `<div class="visor-ferr" role="toolbar" aria-label="Ferramentas da cena">
      <button type="button" data-f="mao" class="on" aria-pressed="true" title="Mover tokens e a vista">Mover</button><button type="button" data-f="pena" aria-pressed="false" title="Desenhar sobre a cena (os jogadores veem)">Desenhar</button><button type="button" data-f="borracha" aria-pressed="false" title="Apagar traços">Borracha</button>
      <span class="ferr-opc" hidden><span class="ferr-cores">${CORES.map(([c, n], i) => `<button type="button" class="cor${i ? '' : ' on'}" data-cor="${c}" style="--c:${c}" aria-label="${n}" title="${n}"></button>`).join('')}</span><input type="range" id="ferr-esp" min="1" max="10" value="3" aria-label="Espessura do traço" title="Espessura"></span>
      <button type="button" data-f="desfazer" title="Desfazer o último traço">Desfazer</button><button type="button" data-f="limpar" title="Apagar todos os desenhos">Limpar</button></div>`);
    box.querySelector('.visor-ferr').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.cor) { ferr.cor = b.dataset.cor; box.querySelectorAll('.cor').forEach((x) => x.classList.toggle('on', x === b)); if (ferr.tipo !== 'pena') escolher('pena'); else visor.modoDesenho({ tipo: 'pena', cor: ferr.cor, esp: ferr.esp }); return; }
      const f = b.dataset.f; if (f === 'desfazer') { if (!visor.desfazerTraco()) RedeUI.aviso('Não há traços para desfazer.'); }
      else if (f === 'limpar') { if (visor.tracos().length) confirmar('Apagar os desenhos?', 'Todos os traços desta cena somem para você e para os jogadores.', () => visor.limparTracos(), 'Apagar'); }
      else escolher(f);
    });
    box.querySelector('#ferr-esp').addEventListener('input', (e) => { ferr.esp = +e.target.value; if (ferr.tipo === 'pena') visor.modoDesenho({ tipo: 'pena', cor: ferr.cor, esp: ferr.esp }); });
  }
  function escolher(f) {
    ferr.tipo = f; const box = $('#cena-visor-gm');
    box.querySelectorAll('[data-f="mao"],[data-f="pena"],[data-f="borracha"]').forEach((b) => { const on = b.dataset.f === f; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    box.querySelector('.ferr-opc').hidden = f !== 'pena';
    visor.modoDesenho(f === 'pena' ? { tipo: 'pena', cor: ferr.cor, esp: ferr.esp } : f === 'borracha' ? { tipo: 'borracha' } : null);
  }
  const identFundo = (f) => (f ? JSON.stringify([f.tipo, f.modo, f.lib, f.w, f.h, (f.src || '').length]) : '');
  function fundoMudou(antes) { if (identFundo(antes) !== identFundo(C().fundo) && (C().desenhos || []).length) { C().desenhos = []; visor.definirTracos([]); } }

  // ---------- fila de imagens: um clique mostra a imagem aos jogadores ----------
  let bibImgs = [];
  const MAPAS = []; // os mapas de Eriador ficam na Jornada; aqui só as imagens do Historiador
  async function carregarBib() { try { const [a, b] = await Promise.all([Biblioteca.listar('img'), Biblioteca.listar('video')]); bibImgs = a.concat(b).sort((x, y) => y.criado - x.criado); } catch { bibImgs = []; } renderFila(); }
  function renderFila() {
    const g = $('#fila-grade'); if (!g) return; const f = C().fundo, mapa = f && f.tipo === 'mapa' ? f.modo : '', lib = f && (f.tipo === 'imagem' || f.tipo === 'video') ? f.lib : '';
    const mapas = MAPAS.map(([k, n, src]) => `<figure class="bib-item${mapa === k ? ' on' : ''}" role="listitem"><button type="button" class="bib-usar" data-fundo="${k}" title="Mostrar aos jogadores: ${n}"><img src="${src}" alt="${n}"></button><figcaption>${n}</figcaption></figure>`);
    const imgs = bibImgs.map((i) => { const tipo = rotuloMidia(i), nome = esc2(i.nome) + (tipo ? ` (${tipo})` : ''); return `<figure class="bib-item${i.id === lib ? ' on' : ''}" role="listitem"><button type="button" class="bib-usar" data-bib="usar" data-id="${esc2(i.id)}" title="Mostrar aos jogadores: ${nome}"><img src="${esc2(i.mini)}" alt="${nome}" loading="lazy"></button>${tipo ? `<span class="bib-tipo" aria-hidden="true">${tipo}</span>` : ''}<figcaption>${esc2(i.nome)}</figcaption><button type="button" class="bib-x" data-bib="del" data-id="${esc2(i.id)}" aria-label="Remover ${esc2(i.nome)} da lista">×</button></figure>`; });
    g.innerHTML = mapas.concat(imgs).join('');
  }
  // Troca o que os jogadores veem (se houver sala) e leva a vista do Historiador junto.
  function mostrar() {
    atualizar();
    if (!redeOn()) { RedeUI.aviso('Fundo trocado. Conecte-se a uma sala (ícone de sinal) para os jogadores verem.'); return; }
    C().ativa = true; atualizar(); enviarCena(); Rede.enviar('cena-foco', { vista: visor.vista() });
  }
  async function usarImgBib(id) {
    const it = await Biblioteca.obter(id); if (!it) return RedeUI.aviso('Imagem não encontrada.');
    if (it.tipo === 'video') return usarMidiaBib(it);
    const antes = C().fundo; C().fundo = { tipo: 'imagem', src: it.src, w: it.w, h: it.h, lib: it.id }; fundoMudou(antes); C().tokens.forEach((k) => { k.x = Math.min(k.x, it.w); k.y = Math.min(k.y, it.h); });
    salvar(); mostrar();
  }
  // GIF ou vídeo: vira o fundo; o arquivo sobe para a nuvem (links externos não precisam subir: cada jogador abre o link)
  function usarMidiaBib(it) {
    const antes = C().fundo; C().fundo = { tipo: 'video', lib: it.id, url: it.url || undefined, src: srcMidia(it), w: it.w, h: it.h, mime: it.mime, loop: true, som: false };
    fundoMudou(antes); C().tokens.forEach((k) => { k.x = Math.min(k.x, it.w); k.y = Math.min(k.y, it.h); }); salvar(); mostrar();
  }
  async function adicionarLinkImg() {
    const url = ($('#fila-link').value || '').trim(); if (!/^https?:\/\//i.test(url)) return RedeUI.aviso('Cole um endereço que comece com http:// ou https://');
    if (Midia.ehYoutube(url)) return RedeUI.aviso('Links do YouTube não abrem aqui. Use o link direto de um arquivo .mp4, .webm ou .gif; para o som, a Trilha sonora aceita YouTube.');
    const tipoM = Midia.tipoUrl(url);
    if (tipoM) {
      let m; try { m = await Midia.prepararLink(url); } catch { return RedeUI.aviso(`Não consegui abrir ${tipoM === 'gif' ? 'esse GIF' : 'esse vídeo'}. O link precisa apontar direto para o arquivo.`); }
      const nome = decodeURIComponent(url.split('/').pop().split('?')[0] || 'Vídeo').replace(/\.[^.]+$/, '') || 'Vídeo';
      await Biblioteca.adicionar({ id: Biblioteca.id(), tipo: 'video', nome, url, mime: m.mime, w: m.w, h: m.h, dur: m.dur, tam: 0, mini: m.mini, criado: Date.now() });
      $('#fila-link').value = ''; await carregarBib(); return RedeUI.aviso(tipoM === 'gif' ? 'GIF adicionado.' : 'Vídeo adicionado.');
    }
    const dim = await new Promise((ok) => { const im = new Image(); im.onload = () => ok({ w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => ok(null); im.src = url; });
    if (!dim) return RedeUI.aviso('Não consegui abrir essa imagem. Confira o link.');
    const nome = decodeURIComponent(url.split('/').pop().split('?')[0] || 'Imagem').replace(/\.[^.]+$/, '') || 'Imagem';
    await Biblioteca.adicionar({ id: Biblioteca.id(), tipo: 'img', nome, src: url, w: dim.w, h: dim.h, mini: url, criado: Date.now() });
    $('#fila-link').value = ''; await carregarBib(); RedeUI.aviso('Imagem adicionada.');
  }
  document.addEventListener('click', async (e) => {
    const t = e.target; if (t.id === 'fila-add-link') return adicionarLinkImg();
    const b = t.closest('[data-bib]'); if (!b) return;
    if (b.dataset.bib === 'usar') usarImgBib(b.dataset.id);
    else if (b.dataset.bib === 'del') { await Biblioteca.remover(b.dataset.id); if (C().fundo && C().fundo.lib === b.dataset.id) delete C().fundo.lib; carregarBib(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'fila-link') { e.preventDefault(); adicionarLinkImg(); } });
  document.addEventListener('change', async (e) => {
    if (e.target.id !== 'bib-arq') return; const fs = [...e.target.files]; e.target.value = ''; let n = 0;
    for (const f of fs) {
      const nome = f.name.replace(/\.[^.]+$/, ''); let animado = false;
      try { animado = Midia.ehVideoArquivo(f) || (/^image\//.test(f.type) && await Midia.animada(f)); } catch {}
      if (animado) { // GIF animado ou vídeo: vai inteiro, sem virar JPEG parado
        if (f.size > Midia.LIMITE) { RedeUI.aviso(`${f.name} tem ${Midia.tam(f.size)}; o limite é ${Midia.tam(Midia.LIMITE)}. Reduza o arquivo (menos resolução ou duração) ou use o link direto dele.`); continue; }
        try { const m = await Midia.preparar(f); await Biblioteca.adicionar({ id: Biblioteca.id(), tipo: 'video', nome, blob: f, mime: m.mime, tam: f.size, w: m.w, h: m.h, dur: m.dur, mini: m.mini, criado: Date.now() }); n++; }
        catch { RedeUI.aviso(`Não consegui abrir ${f.name}. Prefira vídeos MP4 (H.264) ou WebM.`); }
        continue;
      }
      if (!/^image\//.test(f.type)) continue;
      try { const im = await lerImagem(f, 1280), mini = await Biblioteca.miniatura(im.src); await Biblioteca.adicionar({ id: Biblioteca.id(), tipo: 'img', nome, src: im.src, w: im.w, h: im.h, mini, criado: Date.now() }); n++; } catch { RedeUI.aviso('Não consegui ler ' + f.name); }
    }
    if (n) RedeUI.aviso(`${n} ${n === 1 ? 'item adicionado' : 'itens adicionados'}.`); await carregarBib();
  });
  function sincronizar(agora) { if (!C().ativa || !redeOn()) return; clearTimeout(tSync); tSync = setTimeout(enviarCena, agora ? 0 : 150); }
  function chaveImg(src) { if (!src) return ''; const k = 'i' + hash(src); imgPorKey.set(k, src); return k; }
  function dadosCena() {
    const c = C(), f = c.fundo;
    const fundo = !f || f.tipo === 'nenhum' ? null : f.tipo === 'mapa' ? { tipo: 'mapa', modo: f.modo } : f.tipo === 'video' ? { tipo: 'video', key: chaveMidia(f), url: f.url || undefined, w: f.w, h: f.h, mime: f.mime, loop: f.loop !== false, som: !!f.som } : { tipo: 'imagem', key: chaveImg(f.src), w: f.w, h: f.h };
    const cb = mesa.combate, escondidos = new Set(c.tokens.filter((t) => t.tp === 'a' && t.oculto).map((t) => t.ref));
    // a ordem que os jogadores veem não inclui adversários escondidos ou ainda na reserva; o número no token segue essa mesma ordem
    const visiveis = cb.ativo ? [...LANES.flatMap(([id]) => Object.values(mesa.herois).filter((h) => (h.postura || '') === id).map((h) => ['h', h])), ...mesa.advs.filter((a) => a.zona !== 'reserva' && !escondidos.has(a.id)).map((a) => ['a', a])] : [], posicao = new Map(visiveis.map(([tp, e], i) => [tp + ':' + e.id, i + 1]));
    const tokens = tokensGM().filter((t) => !t.oculto).map((t) => { const vida = t.tp === 'h' || c.mostrarVida; return { id: t.id, tp: t.tp, nome: t.nome, x: t.x, y: t.y, esc: t.esc, cor: t.cor, k: chaveImg(t.img), pct: vida ? t.pct : null, res: vida ? t.res : null, resMax: vida ? t.resMax : null, fora: t.fora, badges: t.tp === 'h' ? t.badges : [], estados: t.tp === 'h' ? t.estados : [], ord: posicao.get(t.tp + ':' + t.ref) || 0, agiu: t.agiu }; });
    const ordem = cb.ativo ? [...LANES.flatMap(([id]) => Object.values(mesa.herois).filter((h) => (h.postura || '') === id).map((h) => ({ nome: h.nome, tp: 'h', agiu: h.agiu, fora: h.res <= 0 }))), ...mesa.advs.filter((a) => a.zona !== 'reserva' && !escondidos.has(a.id)).map((a) => ({ nome: a.nome, tp: 'a', agiu: a.agiu, fora: a.res <= 0 }))] : [];
    return { id: c.id, titulo: c.titulo, fundo, midia: f && f.tipo === 'video' && visor ? visor.midiaAtual() : null, tokens, desenhos: c.desenhos || [], moverLivre: !!c.moverLivre, encaixar: !!c.encaixar, combate: { ativo: cb.ativo, rodada: cb.rodada, fase: cb.fase, ordem }, vista: c.aoVivo && visor ? visor.vista() : null };
  }
  function enviarCena() { if (!C().ativa || !redeOn()) return; const d = dadosCena(); preSubir(d); Rede.enviar('cena', d); }
  // Imagens vão em pedaços pequenos (cada mensagem leve chega bem nos servidores públicos). O jogador pede de volta só os que faltarem.
  const PEDACO = 9000, pausa = (ms) => new Promise((r) => setTimeout(r, ms));
  async function enviarImg(key, indices, para) {
    const src = imgPorKey.get(key); if (!src || !redeOn()) return; const n = Math.ceil(src.length / PEDACO);
    const lista = indices && indices.length ? indices.filter((i) => i >= 0 && i < n) : Array.from({ length: n }, (_, i) => i);
    for (const i of lista) { if (!redeOn()) return; await Rede.enviar('cena-img-p', { key, i, n, d: src.slice(i * PEDACO, (i + 1) * PEDACO) }, para); await pausa(30); }
  }
  // Caminho principal: a imagem vai para a nuvem (Firebase) e o jogador a lê de lá. Se a nuvem falhar, usa os pedaços.
  async function entregarImg(key, para, semNuvem) {
    const src = imgPorKey.get(key); if (!src || !redeOn()) return;
    if (!semNuvem && window.Nuvem && await Nuvem.salvar(Rede.sala, key, src)) { if (redeOn()) Rede.enviar('cena-img-nuvem', { key }, para); return; }
    enviarImg(key, null, para);
  }
  // GIF/vídeo: sobe em pedaços para a nuvem uma vez só; quando termina, avisa a sala (cena-midia-ok) e os jogadores leem de lá
  function subirMidia(key) {
    const f = C().fundo; if (!f || f.tipo !== 'video' || f.url || chaveMidia(f) !== key) return Promise.resolve(false);
    if (midiasOk.has(key)) return Promise.resolve(true); if (midiaSubindo.has(key)) return midiaSubindo.get(key);
    const p = (async () => {
      const it = await Biblioteca.obter(f.lib).catch(() => null); if (!it || !it.blob) return false;
      if (!window.Nuvem || !Nuvem.db()) { RedeUI.aviso('GIFs e vídeos só chegam aos jogadores pelo Firebase (veja docs/FIREBASE.md). Por enquanto só você o vê.'); return false; }
      RedeUI.aviso(`Enviando ${Midia.tam(it.tam || it.blob.size)} para os jogadores…`);
      const ok = await Nuvem.salvarMidia(Rede.sala, key, it.blob);
      if (ok) { midiasOk.add(key); RedeUI.aviso('Enviado: os jogadores já podem ver.'); if (redeOn()) Rede.enviar('cena-midia-ok', { key }); } else RedeUI.aviso('Não consegui enviar o arquivo pelo Firebase. Só você o vê.');
      return ok;
    })().finally(() => midiaSubindo.delete(key));
    midiaSubindo.set(key, p); return p;
  }
  // pausar, tocar ou reiniciar no visor do Historiador vale para todos
  function enviarEstadoMidia(est) { const f = C().fundo; if (est && f && f.tipo === 'video' && C().ativa && redeOn()) Rede.enviar('cena-midia', { key: chaveMidia(f), ...est }); }
  RedeUI.on('cena-pedir', (env) => { const d = env.d || {}; if (d.estado && C().ativa) sincronizar(true); (d.midias || []).forEach((k) => subirMidia(k).then((ok) => { if (ok && redeOn()) Rede.enviar('cena-midia-ok', { key: k }, env.de); })); (d.keys || []).forEach((k) => entregarImg(k, env.de, d.semNuvem)); Object.entries(d.faltam || {}).forEach(([k, idx]) => enviarImg(k, idx, env.de)); });
  // jogador move o próprio token (só quando o Historiador liga essa opção)
  RedeUI.on('token-mover', (env) => {
    const d = env.d || {}; if (!C().moverLivre || !C().ativa || !isFinite(d.x) || !isFinite(d.y)) return;
    const t = C().tokens.find((q) => q.id === d.id); if (!t || t.tp !== 'h') return; const h = mesa.herois[t.ref];
    if (!h || String(h.nome).trim() !== String(d.heroi || '').trim()) return; // cada um só move o próprio herói
    t.x = Math.round(d.x); t.y = Math.round(d.y); salvar(); atualizar();
    const dd = dadosCena(); dd.vista = null; if (redeOn()) Rede.enviar('cena', dd); // sem mexer na vista de ninguém
  });
  // adianta o serviço: assim que a cena é mostrada, sobe as imagens para a nuvem (o jogador já encontra tudo pronto)
  const subidas = new Set();
  function preSubir(d) { if (!window.Nuvem) return; if (d.fundo && d.fundo.tipo === 'video' && !d.fundo.url) subirMidia(d.fundo.key); [d.fundo && d.fundo.key, ...(d.tokens || []).map((t) => t.k)].filter(Boolean).forEach((k) => { if (!subidas.has(k)) { subidas.add(k); Nuvem.salvar(Rede.sala, k, imgPorKey.get(k)).then((ok) => { if (!ok) subidas.delete(k); }); } }); }
  Rede.on('presenca', () => { if (C().ativa) { const n = [...Rede.presentes.values()].filter((p) => p.papel === 'jogador').length; if (n !== (enviarCena.n || 0)) { enviarCena.n = n; sincronizar(true); } } });
  Rede.on('estado', () => { if (!redeOn()) midiasOk.clear(); if (!redeOn() && C().ativa) { C().ativa = false; atualizar(); } });

  // a cena acompanha tudo que muda na mesa (vida, condições, posições, adversários)
  const renderOriginal = render;
  render = function () { renderOriginal(); atualizar(); sincronizar(); };
  montar();
  window.CenaGM = { get visor() { return visor; }, sincronizar, C, atualizar };
})();
