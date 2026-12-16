// ============ Mídia animada das cenas: GIFs e vídeos (detecção, leitura de arquivos e limites) ============
// A imagem comum continua em reduzirImagem (vira JPEG parado). GIF animado e vídeo seguem inteiros, sem recodificar.
(() => {
  const LIMITE = 15 * 1048576;   // maior arquivo que o Historiador envia pela nuvem (links externos não têm limite)
  const LADO = 1280;             // lado maior do espaço da cena (igual ao das imagens): tokens e desenhos usam essa escala
  const EXT_VIDEO = /\.(mp4|webm|ogv|mov|m4v)(?:[?#]|$)/i, EXT_GIF = /\.gif(?:[?#]|$)/i;
  const MIME_EXT = { mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', ogv: 'video/ogg', mov: 'video/quicktime' };
  const tam = (b) => (b > 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
  const escala = (w, h) => { const s = Math.min(1, LADO / Math.max(w, h)); return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) }; };
  const ext = (s) => (String(s).match(/\.([a-z0-9]+)(?:[?#]|$)/i) || [, ''])[1].toLowerCase();
  // Capa para vídeos sem miniatura possível (link de outro site não deixa copiar o quadro)
  const MINI_PADRAO = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 165"><rect width="220" height="165" fill="#2a1c14"/><path d="M88 55l54 27.500-54 27.500z" fill="#f2e9d4"/></svg>');

  // ---------- é animado? (lê só a estrutura do arquivo) ----------
  function quadrosGif(u8) { // conta os quadros percorrendo os blocos do GIF
    if (u8.length < 14 || String.fromCharCode(...u8.subarray(0, 3)) !== 'GIF') return 0;
    let p = 13, n = 0; if (u8[10] & 0x80) p += 3 * (1 << ((u8[10] & 7) + 1));
    const pular = () => { while (p < u8.length && u8[p]) p += u8[p] + 1; p++; };
    while (p < u8.length) {
      const b = u8[p++];
      if (b === 0x3b) break;
      if (b === 0x21) { p++; pular(); }
      else if (b === 0x2c) { n++; if (n > 1) return n; const f = u8[p + 8]; p += 9; if (f & 0x80) p += 3 * (1 << ((f & 7) + 1)); p++; pular(); }
      else break;
    }
    return n;
  }
  const texto = (u8, a, b) => String.fromCharCode(...u8.subarray(a, b));
  function animadoWebp(u8) { return u8.length > 21 && texto(u8, 0, 4) === 'RIFF' && texto(u8, 8, 12) === 'WEBP' && texto(u8, 12, 16) === 'VP8X' && !!(u8[20] & 2); }
  function animadoPng(u8) { // APNG: chunk acTL antes dos dados da imagem
    if (u8.length < 16 || texto(u8, 1, 4) !== 'PNG') return false;
    for (let p = 8; p + 8 <= u8.length;) { const t = texto(u8, p + 4, p + 8); if (t === 'acTL') return true; if (t === 'IDAT') return false; p += 12 + ((u8[p] << 24) | (u8[p + 1] << 16) | (u8[p + 2] << 8) | u8[p + 3]); }
    return false;
  }
  async function animada(file) {
    if (!/^image\/(gif|webp|png|apng)$/.test(file.type)) return false;
    const u8 = new Uint8Array(await file.arrayBuffer());
    return file.type === 'image/gif' ? quadrosGif(u8) > 1 : file.type === 'image/webp' ? animadoWebp(u8) : animadoPng(u8);
  }

  // ---------- leitura dos metadados e miniatura ----------
  const comTempo = (p, ms, msg) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(msg)), ms))]);
  function quadro(v, max = 220) { // desenha o quadro atual do vídeo numa miniatura JPEG; '' se o navegador não deixar (link de outro site)
    try { const k = Math.min(1, max / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(v.videoWidth * k)); c.height = Math.max(1, Math.round(v.videoHeight * k)); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.7); } catch { return ''; }
  }
  function lerVideo(src) {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = src;
    const ler = new Promise((ok, no) => {
      v.onerror = () => no(new Error('formato não suportado'));
      v.onloadeddata = () => {
        if (!v.videoWidth) return no(new Error('sem imagem'));
        const dur = isFinite(v.duration) ? v.duration : 0, fim = () => ok({ ...escala(v.videoWidth, v.videoHeight), dur, mini: quadro(v) });
        if (dur > 1) { v.onseeked = fim; v.currentTime = Math.min(1, dur / 3); } else fim();
      };
    });
    return comTempo(ler, 15000, 'tempo esgotado ao abrir o vídeo').finally(() => { v.removeAttribute('src'); try { v.load(); } catch {} });
  }
  function lerAnimada(src, ehLink) {
    return comTempo(new Promise((ok, no) => { const im = new Image(); im.onload = () => ok({ ...escala(im.naturalWidth, im.naturalHeight), dur: 0, mini: ehLink ? src : '' }); im.onerror = () => no(new Error('não consegui abrir a imagem')); im.src = src; }), 15000, 'tempo esgotado ao abrir a imagem');
  }

  window.Midia = {
    LIMITE, tam, MINI_PADRAO,
    // 'video' | 'gif' | '' para um endereço (pela extensão do arquivo)
    tipoUrl: (url) => (EXT_VIDEO.test(url) ? 'video' : EXT_GIF.test(url) ? 'gif' : ''),
    mimeUrl: (url) => (EXT_GIF.test(url) ? 'image/gif' : MIME_EXT[ext(url)] || 'video/mp4'),
    ehYoutube: (url) => /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/)/i.test(url),
    ehVideoArquivo: (f) => /^video\//.test(f.type) || EXT_VIDEO.test(f.name || ''),
    animada,
    // Arquivo (vídeo ou imagem animada) → campos do item da biblioteca: { mime, w, h, dur, mini }
    async preparar(file) {
      const url = URL.createObjectURL(file);
      try {
        if (/^image\//.test(file.type)) { const r = await lerAnimada(url, false); const mini = await Biblioteca.miniatura(url); return { mime: file.type, w: r.w, h: r.h, dur: 0, mini: mini || MINI_PADRAO }; }
        const r = await lerVideo(url); return { mime: file.type || MIME_EXT[ext(file.name)] || 'video/mp4', w: r.w, h: r.h, dur: r.dur, mini: r.mini || MINI_PADRAO };
      } finally { URL.revokeObjectURL(url); }
    },
    // Endereço da internet → mesmos campos (a miniatura do GIF é o próprio GIF)
    async prepararLink(url) {
      if (EXT_GIF.test(url)) { const r = await lerAnimada(url, true); return { mime: 'image/gif', w: r.w, h: r.h, dur: 0, mini: url }; }
      const r = await lerVideo(url); return { mime: this.mimeUrl(url), w: r.w, h: r.h, dur: r.dur, mini: r.mini || MINI_PADRAO };
    },
  };
})();
