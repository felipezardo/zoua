// ============ Cenas do Historiador: mapa, imagem, GIF ou vídeo com tokens por cima, mostrado aos jogadores ============
(() => {
  const C = () => mesa.cena, esc2 = esc;
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + s.length.toString(36); };
  const imgPorKey = new Map(), blobPorKey = new Map(), urlCache = new Map();
  const LIMITE_VID = 5 * 1048576;
  let visor = null, sel = null, tSync, tVista;
  C().ativa = false; // a cena sempre volta oculta ao abrir a página
  C().aoVivo = true; // a vista do Historiador sempre acompanha os jogadores (sem botão de "levar até aqui")

  // ---------- tokens da cena ----------
  function resolver(t) {
    if (t.tp === 'h') { const h = mesa.herois[t.ref]; if (!h) return null; const d = derivar(h.ficha);
      return { id: t.id, tp: 'h', ref: t.ref, nome: h.nome, x: t.x, y: t.y, esc: t.esc || 1, img: h.ficha.retrato || Arte.heroi(h.ficha.cultura), cor: COR_HEROI, pct: d.resMax ? Math.round(h.res / d.resMax * 100) : null, res: h.res, resMax: d.resMax, fora: h.res <= 0, badges: [h.exausto && 'E', h.arrasado && 'A', h.ferido && 'F'].filter(Boolean), estados: COND.filter(([k]) => h[k]).map(([, n]) => n), oculto: !!t.oculto }; }
    const a = mesa.advs.find((x) => x.id === t.ref); if (!a) return null;
    return { id: t.id, tp: 'a', ref: t.ref, nome: a.nome, x: t.x, y: t.y, esc: t.esc || 1, img: a.img || ((Arte.adv(a.baseId, a.categoria) || {}).rosto || ''), cor: a.cor, pct: a.resMax ? Math.round(a.res / a.resMax * 100) : null, res: a.res, resMax: a.resMax, fora: a.res <= 0, badges: a.feridas ? ['F'] : [], estados: [], oculto: !!t.oculto };
  }
  // número de iniciativa no token (só com o combate em andamento): a ordem de resolução da Mesa
  const tokensGM = () => { const om = {}; if (mesa.combate && mesa.combate.ativo) ordemCombate().forEach(([tp, e], i) => { om[tp + ':' + e.id] = i + 1; }); return C().tokens.map(resolver).filter(Boolean).map((t) => { const e = entidade(t.tp, t.ref); return { ...t, ord: om[t.tp + ':' + t.ref] || 0, agiu: !!(e && e.agiu) }; }); };
  const fundoLocal = () => {
    const f = C().fundo;
    if (!f || f.tipo === 'nenhum') return null;
    if (f.tipo === 'mapa') return { tipo: 'mapa', modo: f.modo };
    if (f.tipo === 'video') return { tipo: 'video', src: f.src, yt: f.yt || '', w: f.w, h: f.h, playing: !!f.playing, loop: !!f.loop, tempo: f.tempo || 0, mudo: !!f.mudo, seq: f.seq || 0 };
    return { tipo: 'imagem', src: f.src, w: f.w, h: f.h, gif: !!f.gif };
  };

  // ---------- estrutura ----------
  function montar() {
    $('#v-cenas').innerHTML = `<header class="mesa-topo"><h2>Cenas</h2><div class="acoes"><button type="button" id="cena-proj" aria-pressed="false">Mostrar cena</button></div></header>
      <section class="cena-fila" aria-label="Imagens e vídeos da cena"><div class="fila-topo"><h3>Imagens e vídeos</h3><div class="mus-add fila-add"><label class="btn-arq">Adicionar mídia<input type="file" id="bib-arq" accept="image/*,video/*" multiple hidden></label><input id="fila-link" placeholder="…ou cole o link de imagem, GIF, vídeo ou YouTube" autocomplete="off"><button type="button" id="fila-add-link">Adicionar link</button></div></div><p class="nota">Clique numa mídia para mostrá-la aos jogadores na hora, com a mesma vista que você está usando. (Os mapas de Eriador ficam na aba Jornada; vídeos locais até 5 MB vão pela nuvem.)</p><div id="fila-grade" class="bib-grade fila" role="list"></div></section>
      <section class="cena-fila salvas" aria-label="Cenas salvas"><div class="fila-topo"><h3>Cenas salvas</h3><div class="mus-add"><button type="button" id="cs-salvar">Salvar a cena atual</button></div></div><p class="nota">Guarda o fundo, os tokens e os desenhos de agora para abrir depois com um clique (se a cena estiver sendo mostrada, os jogadores já veem a nova).</p><ul id="cs-lista" class="mus-faixas"></ul></section>
      <section class="cena-fila trilha" aria-label="Trilha sonora"><div class="fila-topo"><h3>Trilha sonora</h3></div><div id="cena-trilha-corpo"></div></section>
      <div class="cena-barra"><label class="cond-lbl" id="cena-encaixar-l" hidden><input type="checkbox" id="cena-encaixar"> Encaixar nos hexágonos</label><label class="cond-lbl"><input type="checkbox" id="cena-vida"> Mostrar a vida dos adversários</label><label class="cond-lbl"><input type="checkbox" id="cena-mover-livre"> Jogadores movem o próprio token</label>
        <label class="campo cena-tit">Título<input id="cena-titulo-in" autocomplete="off"></label>
        <span id="cena-video-ctl" class="cena-video-ctl" hidden><button type="button" id="vid-pp">Executar vídeo</button><button type="button" id="vid-parar" class="sec">Parar</button><label class="cond-lbl"><input type="checkbox" id="vid-loop"> Repetir</label><label class="cond-lbl"><input type="checkbox" id="vid-mudo"> Silenciar aqui</label></span></div>
      <div class="cena-grade"><div class="cena-palco"><div id="cena-visor-gm"></div><div id="cena-sel" class="cena-sel" aria-live="polite"></div></div>
        <aside class="cena-lado"><h3>Colocar na cena</h3><div id="cena-paleta"></div><div id="cena-combate-gm" class="cena-combate-gm"></div><h3>Rolagens da mesa</h3><ol id="cena-feed-gm" class="rede-feed-lista cena-feed"></ol></aside></div>`;
    visor = criarVisor($('#cena-visor-gm'), { editavel: true, vazio: 'Escolha um fundo e coloque os tokens.', encaixar: () => C().encaixar,
      aoSelecionar: (id) => { sel = id; renderSel(); }, aoAbrir: (id) => { const t = C().tokens.find((x) => x.id === id); if (t) abrirToken(t.tp, t.ref); },
      aoMover: (id, x, y) => { const t = C().tokens.find((q) => q.id === id); if (t) { t.x = x; t.y = y; salvar(); sincronizar(); } },
      aoTraco: (t) => { const c = C(); c.desenhos = (c.desenhos || []).concat([t]).slice(-250); salvar(); sincronizar(true); },
      aoApagar: (ids) => { const c = C(); c.desenhos = (c.desenhos || []).filter((t) => !ids.includes(t.id)); salvar(); sincronizar(true); },
      aoVista: () => { if (C().aoVivo) { clearTimeout(tVista); tVista = setTimeout(() => sincronizar(), 250); } },
      aoVideoFim: () => { const f = C().fundo; if (f && f.tipo === 'video' && f.playing && !f.loop) { f.playing = false; f.tempo = 0; salvar(); renderVideoCtl(); } } });
    reidratarFundo(); visor.definirTracos(C().desenhos || []); montarFerramentas(); renderSalvas(); Palco.ligar($('#cena-visor-gm'), visor, { chave: 'gm', grade: $('#v-cenas .cena-grade') });
    RedeUI.montarFeed($('#cena-feed-gm'));
    atualizar(); carregarBib(); if (window.desenharMusica) desenharMusica();
  }
  RedeUI.feedVisivel = () => !$('#v-cenas').hidden;

  // ---------- atualização da tela ----------
  function renderVideoCtl() {
    const box = $('#cena-video-ctl'); if (!box) return;
    const f = C().fundo, vid = !!(f && f.tipo === 'video');
    box.hidden = !vid; if (!vid) return;
    const pp = $('#vid-pp'); pp.textContent = f.playing ? 'Pausar vídeo' : 'Executar vídeo'; pp.classList.toggle('on', !!f.playing);
    $('#vid-loop').checked = !!f.loop; $('#vid-mudo').checked = !!f.mudo;
  }
  function atualizar() {
    if (!visor) return; const c = C();
    renderFila(); renderVideoCtl();
    $('#cena-proj').setAttribute('aria-pressed', String(c.ativa)); $('#cena-proj').textContent = c.ativa ? 'Esconder cena' : 'Mostrar cena'; $('#cena-proj').classList.toggle('on', c.ativa);
    const set = (id, v) => { const e = $('#' + id); if (e && e !== document.activeElement) e.checked = v; };
    set('cena-encaixar', c.encaixar); set('cena-vida', c.mostrarVida); set('cena-mover-livre', c.moverLivre); set('cena-ao-vivo', c.aoVivo); if ($('#cena-titulo-in') !== document.activeElement) $('#cena-titulo-in').value = c.titulo;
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
  function lerGif(file) {
    return new Promise((ok, no) => {
      const fr = new FileReader();
      fr.onload = () => {
        const src = String(fr.result || ''), im = new Image();
        im.onload = async () => { const mini = await Biblioteca.miniatura(src); ok({ src, w: im.naturalWidth || im.width, h: im.naturalHeight || im.height, mini: mini || src }); };
        im.onerror = no; im.src = src;
      };
      fr.onerror = no; fr.readAsDataURL(file);
    });
  }
  function lerVideo(fonte, isUrl) {
    return new Promise((ok, no) => {
      const url = isUrl ? fonte : URL.createObjectURL(fonte), v = document.createElement('video');
      let feito = false;
      const limpar = () => { if (!isUrl) URL.revokeObjectURL(url); v.removeAttribute('src'); try { v.load(); } catch {} };
      const concluir = (mini) => {
        if (feito) return; feito = true; clearTimeout(tm);
        const w = v.videoWidth || 1280, h = v.videoHeight || 720; limpar(); ok({ w, h, mini });
      };
      const falhar = () => { if (feito) return; feito = true; clearTimeout(tm); limpar(); no(new Error('video')); };
      const tm = setTimeout(() => { if (v.videoWidth) concluir(''); else falhar(); }, 8000);
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      if (isUrl) v.crossOrigin = 'anonymous';
      const capturar = () => {
        let mini = '';
        try {
          const w = v.videoWidth || 1280, h = v.videoHeight || 720, k = Math.min(1, 220 / Math.max(w, h)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
          c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); mini = c.toDataURL('image/jpeg', 0.7);
        } catch {}
        concluir(mini);
      };
      v.onloadeddata = () => { if (v.duration && v.duration > 0.25) { v.onseeked = capturar; try { v.currentTime = 0.1; } catch { capturar(); } } else capturar(); };
      v.onerror = falhar; v.src = url;
    });
  }
  function enviarVideoEstado(f) {
    if (C().ativa && redeOn()) Rede.enviar('cena-video', { playing: !!f.playing, tempo: f.tempo || 0, loop: !!f.loop, seq: f.seq || 0 });
  }
  document.addEventListener('click', (e) => {
    const t = e.target;
    const f = t.closest('[data-fundo]'); if (f) { const k = f.dataset.fundo; if (k === 'imagem') { abrirBibImg(); } else { const antes = C().fundo; C().fundo = k === 'nenhum' ? { tipo: 'nenhum' } : { tipo: 'mapa', modo: k }; fundoMudou(antes); salvar(); mostrar(); } return; }
    const p = t.closest('[data-pal]'); if (p) { const [tp, ref] = p.dataset.pal.split(':'); colocar(tp, ref); return; }
    const s = t.closest('[data-csel]'); if (s) { const tk = C().tokens.find((x) => x.id === sel); if (!tk) return; const k = s.dataset.csel;
      if (k === 'abrir') abrirToken(tk.tp, tk.ref); else if (k === 'maior') tk.esc = Math.min(4, +((tk.esc || 1) + 0.25).toFixed(2)); else if (k === 'menor') tk.esc = Math.max(0.5, +((tk.esc || 1) - 0.25).toFixed(2)); else if (k === 'ocultar') tk.oculto = !tk.oculto; else if (k === 'remover') { C().tokens = C().tokens.filter((x) => x.id !== sel); sel = null; visor.selecionar(null); }
      salvar(); atualizar(); sincronizar(); return; }
    if (t.id === 'vid-pp') { const fd = C().fundo; if (!fd || fd.tipo !== 'video') return; const st = visor.videoEstado(); fd.playing = !fd.playing; fd.tempo = st ? st.currentTime : (fd.tempo || 0); fd.seq = (fd.seq || 0) + 1; visor.controlarVideo({ playing: fd.playing, tempo: fd.tempo, loop: !!fd.loop, mudo: !!fd.mudo, seq: fd.seq }); salvar(); renderVideoCtl(); enviarVideoEstado(fd); return; }
    if (t.id === 'vid-parar') { const fd = C().fundo; if (!fd || fd.tipo !== 'video') return; fd.playing = false; fd.tempo = 0; fd.seq = (fd.seq || 0) + 1; visor.controlarVideo({ playing: false, tempo: 0, loop: !!fd.loop, mudo: !!fd.mudo, seq: fd.seq }); salvar(); renderVideoCtl(); enviarVideoEstado(fd); return; }
    if (t.id === 'cena-proj') { C().ativa = !C().ativa; if (C().ativa) { if (!redeOn()) { C().ativa = false; RedeUI.aviso('Conecte-se a uma sala (botão de sinal na barra) para mostrar a cena aos jogadores.'); RedeUI.abrirConexao(); } else { enviarCena(); Rede.enviar('cena-foco', { vista: visor.vista() }); RedeUI.aviso('Cena visível para os jogadores.'); } } else if (redeOn()) { Rede.enviar('cena-fim', {}); RedeUI.aviso('Cena oculta dos jogadores.'); } atualizar(); return; }
  });
  document.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.id === 'cena-encaixar') { C().encaixar = t.checked; salvar(); } else if (t.id === 'cena-vida') { C().mostrarVida = t.checked; salvar(); sincronizar(); } else if (t.id === 'cena-ao-vivo') { C().aoVivo = t.checked; salvar(); sincronizar(); } else if (t.id === 'cena-mover-livre') { C().moverLivre = t.checked; salvar(); sincronizar(true); RedeUI.aviso(t.checked ? 'Os jogadores agora movem o próprio token.' : 'Só você move os tokens.'); }
    else if (t.id === 'cena-titulo-in') { C().titulo = t.value.trim() || 'Cena'; salvar(); sincronizar(); }
    else if (t.id === 'vid-loop') { const fd = C().fundo; if (!fd || fd.tipo !== 'video') return; const st = visor.videoEstado(); fd.loop = t.checked; fd.tempo = st ? st.currentTime : (fd.tempo || 0); fd.seq = (fd.seq || 0) + 1; visor.controlarVideo({ loop: fd.loop, seq: fd.seq }); salvar(); enviarVideoEstado(fd); }
    else if (t.id === 'vid-mudo') { const fd = C().fundo; if (!fd || fd.tipo !== 'video') return; fd.mudo = t.checked; visor.controlarVideo({ mudo: fd.mudo }); salvar(); }
  });

  // ---------- sincronização com os jogadores ----------
  // a mesa guardada não repete a imagem/vídeo de fundo: ao abrir, ela volta da biblioteca (ou do arquivo de mesa, que é completo)
  async function hidratarItemFundo(f, it) {
    if (it.tipo === 'video') {
      if (it.blob) {
        let u = urlCache.get(it.id); if (!u) { u = URL.createObjectURL(it.blob); urlCache.set(it.id, u); }
        f.src = u; f.local = true; f.tam = it.tam || it.blob.size; blobPorKey.set(chaveVideo(it.id), it.blob);
      } else { f.src = it.src; f.yt = it.yt || ''; f.local = false; }
    } else { f.src = it.src; f.gif = !!it.gif; }
  }
  function reidratarFundo() {
    const f = C().fundo; if (!f || (f.tipo !== 'imagem' && f.tipo !== 'video') || f.src || !f.lib || !window.Biblioteca) return;
    Biblioteca.obter(f.lib).then(async (it) => { if (it && C().fundo === f) { await hidratarItemFundo(f, it); atualizar(); } else if (!it && C().fundo === f) { C().fundo = { tipo: 'nenhum' }; salvar(); atualizar(); RedeUI.aviso('A mídia de fundo da cena não está mais na biblioteca deste navegador.'); } }).catch(() => {});
  }

  // ---------- cenas salvas: preparar antes da sessão e abrir com um clique ----------
  const clonar = (o) => JSON.parse(JSON.stringify(o));
  const fundoSemSrc = (f) => { const c = clonar(f || { tipo: 'nenhum' }); if ((c.tipo === 'imagem' || c.tipo === 'video') && c.lib) delete c.src; return c; };
  const salvaDe = (id) => (mesa.cenas || []).find((x) => x.id === id);
  function instantaneo(idAntigo) { const c = C(); return { id: idAntigo || 's' + Math.random().toString(36).slice(2, 8), titulo: c.titulo || 'Cena', fundo: fundoSemSrc(c.fundo), tokens: clonar(c.tokens), desenhos: clonar(c.desenhos || []), atualizada: Date.now() }; }
  function renderSalvas() {
    const ul = $('#cs-lista'); if (!ul) return; const l = mesa.cenas || [];
    ul.innerHTML = l.length ? l.map((s) => `<li class="mus-faixa"><button type="button" class="mus-play" data-cs="abrir" data-id="${esc2(s.id)}" aria-label="Abrir a cena ${esc2(s.titulo)}">▶</button><span class="mus-nome">${esc2(s.titulo)}</span><small>${s.tokens.length} token${s.tokens.length === 1 ? '' : 's'}${(s.desenhos || []).length ? ' · desenhos' : ''}${s.fundo && s.fundo.tipo === 'video' ? ' · vídeo' : s.fundo && s.fundo.tipo === 'imagem' ? (s.fundo.gif ? ' · GIF' : ' · imagem') : ''}</small><button type="button" class="mini-b" data-cs="atualizar" data-id="${esc2(s.id)}" title="Substituir esta cena guardada pela cena atual">Atualizar</button><button type="button" class="mus-x" data-cs="excluir" data-id="${esc2(s.id)}" aria-label="Excluir a cena ${esc2(s.titulo)}">×</button></li>`).join('') : '<li class="nota">Nenhuma cena salva ainda. Monte uma cena, dê um nome em "Título" e use "Salvar a cena atual".</li>';
  }
  async function abrirSalva(id) {
    const s = salvaDe(id); if (!s) return; const c = C(), f = clonar(s.fundo);
    if ((f.tipo === 'imagem' || f.tipo === 'video') && !f.src && f.lib) { const it = window.Biblioteca ? await Biblioteca.obter(f.lib).catch(() => null) : null; if (it) await hidratarItemFundo(f, it); else { f.tipo = 'nenhum'; delete f.lib; RedeUI.aviso('A mídia desta cena não está mais na biblioteca; ela abre sem fundo.'); } }
    if (f.tipo === 'video') { f.playing = false; f.tempo = 0; f.seq = (f.seq || 0) + 1; }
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

  // ---------- fila de mídias: um clique mostra a imagem, GIF ou vídeo aos jogadores ----------
  let bibImgs = [];
  const MAPAS = []; // os mapas de Eriador ficam na Jornada; aqui só as mídias do Historiador
  async function carregarBib() {
    try {
      const [imgs, vids] = await Promise.all([Biblioteca.listar('img'), Biblioteca.listar('video')]);
      bibImgs = imgs.concat(vids).sort((a, b) => b.criado - a.criado);
    } catch { bibImgs = []; }
    renderFila();
  }
  function renderFila() {
    const g = $('#fila-grade'); if (!g) return; const f = C().fundo, mapa = f && f.tipo === 'mapa' ? f.modo : '', lib = f && (f.tipo === 'imagem' || f.tipo === 'video') ? f.lib : '';
    const mapas = MAPAS.map(([k, n, src]) => `<figure class="bib-item${mapa === k ? ' on' : ''}" role="listitem"><button type="button" class="bib-usar" data-fundo="${k}" title="Mostrar aos jogadores: ${n}"><img src="${src}" alt="${n}"></button><figcaption>${n}</figcaption></figure>`);
    const imgs = bibImgs.map((i) => {
      const tag = i.tipo === 'video' ? 'Vídeo' : i.gif ? 'GIF' : '';
      const thumb = i.mini ? `<img src="${esc2(i.mini)}" alt="${esc2(i.nome)}" loading="lazy">` : `<span class="bib-vazio-vid">${tag || 'Vídeo'}</span>`;
      return `<figure class="bib-item${i.id === lib ? ' on' : ''}" role="listitem"><button type="button" class="bib-usar" data-bib="usar" data-id="${esc2(i.id)}" title="Mostrar aos jogadores: ${esc2(i.nome)}">${thumb}</button>${tag ? `<span class="bib-tag">${tag}</span>` : ''}<figcaption>${esc2(i.nome)}</figcaption><button type="button" class="bib-x" data-bib="del" data-id="${esc2(i.id)}" aria-label="Remover ${esc2(i.nome)} da lista">×</button></figure>`;
    });
    g.innerHTML = mapas.concat(imgs).join('');
  }
  // Troca o que os jogadores veem (se houver sala) e leva a vista do Historiador junto.
  function mostrar() {
    atualizar();
    if (!redeOn()) { RedeUI.aviso('Fundo trocado. Conecte-se a uma sala (ícone de sinal) para os jogadores verem.'); return; }
    const f = C().fundo;
    if (f && f.tipo === 'video' && f.local && (f.tam || 0) > LIMITE_VID) RedeUI.aviso('Vídeo local maior que 5 MB: é exibido só para você. Use um arquivo menor ou um link.');
    C().ativa = true; atualizar(); enviarCena(); Rede.enviar('cena-foco', { vista: visor.vista() });
  }
  async function usarImgBib(id) {
    const it = await Biblioteca.obter(id); if (!it) return RedeUI.aviso('Mídia não encontrada.');
    const antes = C().fundo;
    if (it.tipo === 'video') {
      const f = { tipo: 'video', w: it.w, h: it.h, lib: it.id, yt: it.yt || '', playing: false, tempo: 0, loop: false, mudo: false, seq: 1 };
      await hidratarItemFundo(f, it);
      C().fundo = f;
    } else {
      C().fundo = { tipo: 'imagem', src: it.src, w: it.w, h: it.h, lib: it.id, gif: !!it.gif };
    }
    fundoMudou(antes); C().tokens.forEach((k) => { k.x = Math.min(k.x, it.w); k.y = Math.min(k.y, it.h); });
    salvar(); mostrar();
  }
  const ytId = (u) => { u = String(u || '').trim(); const m = u.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/); return m ? m[1] : ''; };
  async function adicionarLinkImg() {
    const url = ($('#fila-link').value || '').trim(); if (!/^https?:\/\//i.test(url)) return RedeUI.aviso('Cole um endereço que comece com http:// ou https://');
    const yt = ytId(url);
    if (yt) {
      let nome = 'YouTube ' + yt;
      try { const r = await fetch('https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=' + encodeURIComponent(yt) + '&format=json'); if (r.ok) { const j = await r.json(); if (j && j.title) nome = j.title; } } catch {}
      await Biblioteca.adicionar({ id: Biblioteca.id(), tipo: 'video', nome, src: url, yt, w: 1280, h: 720, mini: 'https://i.ytimg.com/vi/' + yt + '/hqdefault.jpg', criado: Date.now() });
      $('#fila-link').value = ''; await carregarBib(); return RedeUI.aviso(location.protocol === 'file:' ? 'Vídeo adicionado. Abra o site via servidor (http:// ou https://) para o YouTube reproduzir.' : 'Vídeo do YouTube adicionado.');
    }
    const nome = decodeURIComponent(url.split('/').pop().split('?')[0] || 'Mídia').replace(/\.[^.]+$/, '') || 'Mídia';
    if (/\.(mp4|webm|ogv|mov|m4v)(\?|#|$)/i.test(url)) {
      try { const v = await lerVideo(url, true); await Biblioteca.adicionar({ id: Biblioteca.id(), tipo: 'video', nome, src: url, w: v.w, h: v.h, mini: v.mini, criado: Date.now() }); $('#fila-link').value = ''; await carregarBib(); return RedeUI.aviso('Vídeo adicionado.'); }
      catch { return RedeUI.aviso('Não consegui abrir esse vídeo. Confira o link.'); }
    }
    const dim = await new Promise((ok) => { const im = new Image(); im.onload = () => ok({ w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => ok(null); im.src = url; });
    if (dim) {
      const gif = /\.gif(\?|#|$)/i.test(url);
      await Biblioteca.adicionar({ id: Biblioteca.id(), tipo: 'img', nome, src: url, w: dim.w, h: dim.h, mini: url, gif, criado: Date.now() });
      $('#fila-link').value = ''; await carregarBib(); return RedeUI.aviso(gif ? 'GIF adicionado.' : 'Imagem adicionada.');
    }
    try { const v = await lerVideo(url, true); await Biblioteca.adicionar({ id: Biblioteca.id(), tipo: 'video', nome, src: url, w: v.w, h: v.h, mini: v.mini, criado: Date.now() }); $('#fila-link').value = ''; await carregarBib(); return RedeUI.aviso('Vídeo adicionado.'); }
    catch { return RedeUI.aviso('Não consegui abrir essa mídia. Confira o link.'); }
  }
  document.addEventListener('click', async (e) => {
    const t = e.target; if (t.id === 'fila-add-link') return adicionarLinkImg();
    const b = t.closest('[data-bib]'); if (!b) return;
    if (b.dataset.bib === 'usar') usarImgBib(b.dataset.id);
    else if (b.dataset.bib === 'del') { await Biblioteca.remover(b.dataset.id); urlCache.delete(b.dataset.id); if (C().fundo && C().fundo.lib === b.dataset.id) delete C().fundo.lib; carregarBib(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'fila-link') { e.preventDefault(); adicionarLinkImg(); } });
  document.addEventListener('change', async (e) => {
    if (e.target.id !== 'bib-arq') return; const fs = [...e.target.files]; e.target.value = ''; let n = 0;
    for (const f of fs) {
      const ehGif = f.type === 'image/gif' || /\.gif$/i.test(f.name);
      const ehVid = /^video\//.test(f.type) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(f.name);
      const ehImg = /^image\//.test(f.type) || /\.(png|jpe?g|webp|bmp|svg)$/i.test(f.name);
      if (!ehGif && !ehVid && !ehImg) continue;
      const nome = f.name.replace(/\.[^.]+$/, '');
      try {
        if (ehVid) {
          const v = await lerVideo(f, false);
          await Biblioteca.adicionar({ id: Biblioteca.id(), tipo: 'video', nome, blob: f, mime: f.type || (/\.webm$/i.test(f.name) ? 'video/webm' : 'video/mp4'), tam: f.size, w: v.w, h: v.h, mini: v.mini, criado: Date.now() });
          n++;
        } else if (ehGif) {
          const g = await lerGif(f);
          await Biblioteca.adicionar({ id: Biblioteca.id(), tipo: 'img', nome, src: g.src, w: g.w, h: g.h, mini: g.mini, gif: true, criado: Date.now() });
          n++;
        } else {
          const im = await lerImagem(f, 1280), mini = await Biblioteca.miniatura(im.src);
          await Biblioteca.adicionar({ id: Biblioteca.id(), tipo: 'img', nome, src: im.src, w: im.w, h: im.h, mini, criado: Date.now() });
          n++;
        }
      } catch { RedeUI.aviso('Não consegui ler ' + f.name); }
    }
    if (n) RedeUI.aviso(`${n} mídia(s) adicionada(s).`); await carregarBib();
  });
  function sincronizar(agora) { if (!C().ativa || !redeOn()) return; clearTimeout(tSync); tSync = setTimeout(enviarCena, agora ? 0 : 150); }
  function chaveImg(src) { if (!src) return ''; const k = 'i' + hash(src); imgPorKey.set(k, src); return k; }
  function chaveVideo(id) { return 'v' + hash(String(id)); }
  function dadosCena() {
    const c = C(), f = c.fundo;
    let fundo = null;
    if (f && f.tipo === 'mapa') fundo = { tipo: 'mapa', modo: f.modo };
    else if (f && f.tipo === 'video') {
      const st = visor ? visor.videoEstado() : null;
      const tempo = st ? st.currentTime : (f.tempo || 0);
      if (f.local && f.lib) {
        if ((f.tam || 0) <= LIMITE_VID) fundo = { tipo: 'video', key: chaveVideo(f.lib), w: f.w, h: f.h, playing: !!f.playing, tempo, loop: !!f.loop, seq: f.seq || 0 };
      } else if (f.src || f.yt) {
        fundo = { tipo: 'video', url: f.src || '', yt: f.yt || '', w: f.w, h: f.h, playing: !!f.playing, tempo, loop: !!f.loop, seq: f.seq || 0 };
      }
    } else if (f && f.tipo === 'imagem') {
      fundo = { tipo: 'imagem', key: chaveImg(f.src), w: f.w, h: f.h, gif: !!f.gif };
    }
    const cb = mesa.combate, escondidos = new Set(c.tokens.filter((t) => t.tp === 'a' && t.oculto).map((t) => t.ref));
    // a ordem que os jogadores veem não inclui adversários escondidos ou ainda na reserva; o número no token segue essa mesma ordem
    const visiveis = cb.ativo ? [...LANES.flatMap(([id]) => Object.values(mesa.herois).filter((h) => (h.postura || '') === id).map((h) => ['h', h])), ...mesa.advs.filter((a) => a.zona !== 'reserva' && !escondidos.has(a.id)).map((a) => ['a', a])] : [], posicao = new Map(visiveis.map(([tp, e], i) => [tp + ':' + e.id, i + 1]));
    const tokens = tokensGM().filter((t) => !t.oculto).map((t) => { const vida = t.tp === 'h' || c.mostrarVida; return { id: t.id, tp: t.tp, nome: t.nome, x: t.x, y: t.y, esc: t.esc, cor: t.cor, k: chaveImg(t.img), pct: vida ? t.pct : null, res: vida ? t.res : null, resMax: vida ? t.resMax : null, fora: t.fora, badges: t.tp === 'h' ? t.badges : [], estados: t.tp === 'h' ? t.estados : [], ord: posicao.get(t.tp + ':' + t.ref) || 0, agiu: t.agiu }; });
    const ordem = cb.ativo ? [...LANES.flatMap(([id]) => Object.values(mesa.herois).filter((h) => (h.postura || '') === id).map((h) => ({ nome: h.nome, tp: 'h', agiu: h.agiu, fora: h.res <= 0 }))), ...mesa.advs.filter((a) => a.zona !== 'reserva' && !escondidos.has(a.id)).map((a) => ({ nome: a.nome, tp: 'a', agiu: a.agiu, fora: a.res <= 0 }))] : [];
    return { id: c.id, titulo: c.titulo, fundo, tokens, desenhos: c.desenhos || [], moverLivre: !!c.moverLivre, encaixar: !!c.encaixar, combate: { ativo: cb.ativo, rodada: cb.rodada, fase: cb.fase, ordem }, vista: c.aoVivo && visor ? visor.vista() : null };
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
    const src = imgPorKey.get(key);
    if (src) {
      if (!redeOn()) return;
      if (!semNuvem && window.Nuvem && await Nuvem.salvar(Rede.sala, key, src)) { if (redeOn()) Rede.enviar('cena-img-nuvem', { key }, para); return; }
      enviarImg(key, null, para);
      return;
    }
    const blob = blobPorKey.get(key);
    if (blob && redeOn() && window.Nuvem && await Nuvem.salvarArquivo(Rede.sala, key, blob)) {
      if (redeOn()) Rede.enviar('cena-vid-nuvem', { key }, para);
    }
  }
  RedeUI.on('cena-pedir', (env) => { const d = env.d || {}; if (d.estado && C().ativa) sincronizar(true); (d.keys || []).forEach((k) => entregarImg(k, env.de, d.semNuvem)); Object.entries(d.faltam || {}).forEach(([k, idx]) => enviarImg(k, idx, env.de)); });
  // jogador move o próprio token (só quando o Historiador liga essa opção)
  RedeUI.on('token-mover', (env) => {
    const d = env.d || {}; if (!C().moverLivre || !C().ativa || !isFinite(d.x) || !isFinite(d.y)) return;
    const t = C().tokens.find((q) => q.id === d.id); if (!t || t.tp !== 'h') return; const h = mesa.herois[t.ref];
    if (!h || String(h.nome).trim() !== String(d.heroi || '').trim()) return; // cada um só move o próprio herói
    t.x = Math.round(d.x); t.y = Math.round(d.y); salvar(); atualizar();
    const dd = dadosCena(); dd.vista = null; if (redeOn()) Rede.enviar('cena', dd); // sem mexer na vista de ninguém
  });
  // adianta o serviço: assim que a cena é mostrada, sobe as mídias para a nuvem (o jogador já encontra tudo pronto)
  const subidas = new Set();
  function preSubir(d) {
    if (!window.Nuvem) return;
    if (d.fundo && d.fundo.tipo === 'video' && d.fundo.key && !subidas.has(d.fundo.key)) {
      const k = d.fundo.key, b = blobPorKey.get(k);
      if (b) { subidas.add(k); Nuvem.salvarArquivo(Rede.sala, k, b).then((ok) => { if (!ok) subidas.delete(k); }); }
    }
    [d.fundo && d.fundo.tipo === 'imagem' && d.fundo.key, ...(d.tokens || []).map((t) => t.k)].filter(Boolean).forEach((k) => {
      if (!subidas.has(k)) { subidas.add(k); Nuvem.salvar(Rede.sala, k, imgPorKey.get(k)).then((ok) => { if (!ok) subidas.delete(k); }); }
    });
  }
  Rede.on('presenca', () => { if (C().ativa) { const n = [...Rede.presentes.values()].filter((p) => p.papel === 'jogador').length; if (n !== (enviarCena.n || 0)) { enviarCena.n = n; sincronizar(true); } } });
  Rede.on('estado', () => { if (!redeOn() && C().ativa) { C().ativa = false; atualizar(); } });

  // a cena acompanha tudo que muda na mesa (vida, condições, posições, adversários)
  const renderOriginal = render;
  render = function () { renderOriginal(); atualizar(); sincronizar(); };
  montar();
  window.CenaGM = { get visor() { return visor; }, sincronizar, C, atualizar };
})();
