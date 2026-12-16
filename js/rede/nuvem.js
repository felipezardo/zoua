// ============ Nuvem: guarda imagens, áudios, GIFs e vídeos das cenas no Firebase Realtime Database ============
// O Historiador envia a imagem uma vez; o jogador a lê direto do banco (sem depender de mensagens que se perdem).
// Se o Firebase não estiver acessível (config, regras ou internet), tudo cai no envio em pedaços pela sala.
(() => {
  const N = { ok: false, erro: '' }, enviadas = new Map();
  N.db = () => (iniciar() ? DB : null);   // ponto único de acesso ao banco (testes podem substituí-lo)
  let DB = null;
  function iniciar() {
    if (DB) return true;
    try {
      if (!window.firebase || !window.FIREBASE_CONFIG || !FIREBASE_CONFIG.databaseURL) return false;
      if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
      DB = firebase.database(); N.ok = true; return true;
    } catch (e) { N.erro = String((e && e.message) || e); return false; }
  }
  const limpa = (k) => String(k).replace(/[.$#\[\]\/]/g, '_');
  const ref = (sala, k) => N.db().ref((window.FIREBASE_PREFIXO || 'um-anel/salas/') + limpa(sala) + '/imgs' + (k ? '/' + limpa(k) : ''));
  const comTempo = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('tempo esgotado')), ms))]);
  // Retorna true se a imagem está na nuvem.
  const cripto = () => !!(window.Rede && Rede.temChave && Rede.temChave());
  N.salvar = async (sala, key, src) => {
    if (!N.db() || !sala || !src) return false;
    const id = sala + '|' + key; if (enviadas.get(id)) return true;
    try { const dado = cripto() ? { src: await Rede.cifrarBytes(new TextEncoder().encode(src)), c: 1, ts: Date.now() } : { src, ts: Date.now() }; await comTempo(ref(sala, key).set(dado), 25000); enviadas.set(id, true); return true; }
    catch (e) { N.erro = String((e && e.message) || e); console.warn('[nuvem] não salvou a imagem:', N.erro); return false; }
  };
  // Retorna o src (data URL) ou null.
  N.ler = async (sala, key) => {
    if (!N.db() || !sala) return null;
    try { const s = await comTempo(ref(sala, key).once('value'), 25000); const v = s.val(); if (!v || !v.src) return null; return v.c ? new TextDecoder().decode(await Rede.decifrarBytes(v.src)) : v.src; }
    catch (e) { N.erro = String((e && e.message) || e); console.warn('[nuvem] não leu a imagem:', N.erro); return null; }
  };
  // Arquivos de áudio (música da mesa): ficam em .../audio/<id>. Limite prático ~5 MB por arquivo.
  const raiz = (sala) => (window.FIREBASE_PREFIXO || 'um-anel/salas/') + limpa(sala);
  const paraB64 = (blob) => new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1] || ''); fr.onerror = () => no(fr.error); fr.readAsDataURL(blob); });
  const urlsAudio = new Map();
  N.salvarArquivo = async (sala, key, blob) => {
    if (!N.db() || !sala || !blob) return false; const id = sala + '|a|' + key; if (enviadas.get(id)) return true;
    try { const dado = cripto() ? { b64: await Rede.cifrarBytes(new Uint8Array(await blob.arrayBuffer())), c: 1, mime: blob.type || 'audio/mpeg', ts: Date.now() } : { b64: await paraB64(blob), mime: blob.type || 'audio/mpeg', ts: Date.now() }; await comTempo(N.db().ref(raiz(sala) + '/audio/' + limpa(key)).set(dado), 120000); enviadas.set(id, true); return true; }
    catch (e) { N.erro = String((e && e.message) || e); console.warn('[nuvem] não salvou o áudio:', N.erro); return false; }
  };
  // Retorna uma URL (blob:) pronta para o <audio>, ou null.
  N.lerArquivo = async (sala, key) => {
    const id = sala + '|' + key; if (urlsAudio.has(id)) return urlsAudio.get(id);
    if (!N.db() || !sala) return null;
    try {
      const v = (await comTempo(N.db().ref(raiz(sala) + '/audio/' + limpa(key)).once('value'), 120000)).val(); if (!v || !v.b64) return null;
      let u; if (v.c) u = await Rede.decifrarBytes(v.b64); else { const bin = atob(v.b64); u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); }
      const url = URL.createObjectURL(new Blob([u], { type: v.mime || 'audio/mpeg' })); urlsAudio.set(id, url); return url;
    } catch (e) { N.erro = String((e && e.message) || e); console.warn('[nuvem] não leu o áudio:', N.erro); return null; }
  };
  // GIFs e vídeos: o arquivo é grande demais para um nó só. Vai em pedaços de 512 KB em .../midia/<chave>/p0, p1…
  // e o nó "meta" é gravado por último: quando ele existe, a mídia está completa e pode ser lida.
  const PEDACO_MIDIA = 512 * 1024, urlsMidia = new Map(), subindo = new Map(), lendo = new Map();
  const paraB64Bytes = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
  const deB64 = (b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  const emParalelo = async (n, max, fazer) => { const fila = Array.from({ length: n }, (_, i) => i); await Promise.all(Array.from({ length: Math.min(max, n) }, async () => { while (fila.length) await fazer(fila.shift()); })); };
  const raizMidia = (sala, key) => raiz(sala) + '/midia/' + limpa(key);
  // Retorna true se a mídia está inteira na nuvem. aoProgresso recebe um número de 0 a 1.
  N.salvarMidia = (sala, key, blob, aoProgresso) => {
    if (!N.db() || !sala || !blob) return Promise.resolve(false);
    const id = sala + '|m|' + key; if (enviadas.get(id)) return Promise.resolve(true); if (subindo.has(id)) return subindo.get(id);
    const p = (async () => {
      try {
        const buf = new Uint8Array(await blob.arrayBuffer()), n = Math.max(1, Math.ceil(buf.length / PEDACO_MIDIA)), usa = cripto(), base = raizMidia(sala, key); let feitos = 0;
        await emParalelo(n, 3, async (i) => {
          const parte = buf.subarray(i * PEDACO_MIDIA, (i + 1) * PEDACO_MIDIA);
          await comTempo(N.db().ref(base + '/p' + i).set({ b64: usa ? await Rede.cifrarBytes(parte) : paraB64Bytes(parte), ts: Date.now() }), 120000);
          if (aoProgresso) aoProgresso(++feitos / n);
        });
        await comTempo(N.db().ref(base + '/meta').set({ n, tam: buf.length, mime: blob.type || 'video/mp4', c: usa ? 1 : 0, ts: Date.now() }), 25000);
        enviadas.set(id, true); return true;
      } catch (e) { N.erro = String((e && e.message) || e); console.warn('[nuvem] não salvou a mídia:', N.erro); return false; }
      finally { subindo.delete(id); }
    })();
    subindo.set(id, p); return p;
  };
  // Retorna uma URL (blob:) pronta para <video> ou <img>, ou null (ainda não está inteira, ou falhou).
  N.lerMidia = (sala, key, aoProgresso) => {
    const id = sala + '|m|' + key; if (urlsMidia.has(id)) return Promise.resolve(urlsMidia.get(id)); if (lendo.has(id)) return lendo.get(id);
    if (!N.db() || !sala) return Promise.resolve(null);
    const p = (async () => {
      try {
        const base = raizMidia(sala, key), meta = (await comTempo(N.db().ref(base + '/meta').once('value'), 25000)).val(); if (!meta || !(meta.n > 0)) return null;
        const partes = new Array(meta.n); let feitos = 0;
        await emParalelo(meta.n, 4, async (i) => {
          const v = (await comTempo(N.db().ref(base + '/p' + i).once('value'), 60000)).val(); if (!v || !v.b64) throw new Error('pedaço ' + i + ' ausente');
          partes[i] = meta.c ? await Rede.decifrarBytes(v.b64) : deB64(v.b64); if (aoProgresso) aoProgresso(++feitos / meta.n);
        });
        const url = URL.createObjectURL(new Blob(partes, { type: meta.mime || 'video/mp4' })); urlsMidia.set(id, url); return url;
      } catch (e) { N.erro = String((e && e.message) || e); console.warn('[nuvem] não leu a mídia:', N.erro); return null; }
      finally { lendo.delete(id); }
    })();
    lendo.set(id, p); return p;
  };
  N.limpar = async (sala) => { enviadas.clear(); if (!N.db() || !sala) return; try { await comTempo(N.db().ref(raiz(sala)).remove(), 8000); } catch {} };
  // usados pela sala (rede.js) quando o Firebase carrega as mensagens
    N.caminho = (sala) => (window.FIREBASE_PREFIXO || 'um-anel/salas/') + limpa(sala);
  window.Nuvem = N;
})();
