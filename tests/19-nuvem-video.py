import os
BASE = os.environ.get('BASE', 'http://localhost:8765/')
from playwright.sync_api import sync_playwright
MOCK = """
(() => {
  window.__db = {}; window.__sets = 0;
  const snap = (v) => ({ val: () => v });
  const ref = (path) => ({
    on(ev, cb) { if (path === '.info/connected') setTimeout(() => cb(snap(true)), 20); }, off() {},
    set(v) { window.__sets++; window.__db[path] = JSON.parse(JSON.stringify(v)); return Promise.resolve(); },
    once() { return Promise.resolve(snap(window.__db[path] === undefined ? null : window.__db[path])); },
    push() { return Promise.resolve({ remove() {} }); }, remove() { return Promise.resolve(); } });
  Nuvem.db = () => ({ ref });
})()
"""
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + 'historiador.html'); pg.wait_for_timeout(500); pg.evaluate(MOCK)
    pg.evaluate("Rede.entrar({sala:'ABCD-2345', papel:'gm', nome:'Historiador'})"); pg.wait_for_timeout(1500)
    r = pg.evaluate("""(async () => {
      const sala = 'ABCD-2345', raiz = 'um-anel/salas/ABCD-2345/midia/mvid1';
      const bytes = new Uint8Array(1300000).map((_, i) => (i * 7 + (i >> 8)) % 251);   // 3 pedaços de 512 KB
      const progresso = [];
      const antesDoMeta = []; const set0 = Nuvem.db;                                    // o "meta" só pode existir depois de todos os pedaços
      const okA = await Nuvem.salvarMidia(sala, 'mvid1', new Blob([bytes], { type: 'video/webm' }), (p) => progresso.push(+p.toFixed(2)));
      const okB = await Nuvem.salvarMidia(sala, 'mvid1', new Blob([bytes], { type: 'video/webm' }));   // já está lá: não envia de novo
      const meta = window.__db[raiz + '/meta'], pedacos = Object.keys(window.__db).filter((k) => /\\/p\\d+$/.test(k));
      const bruto = window.__db[raiz + '/p0'];
      const url = await Nuvem.lerMidia(sala, 'mvid1'); const resp = await fetch(url), volta = new Uint8Array(await resp.arrayBuffer());
      const igual = volta.length === bytes.length && volta.every((v, i) => v === bytes[i]);
      const naoExiste = await Nuvem.lerMidia(sala, 'inexistente');
      const url2 = await Nuvem.lerMidia(sala, 'mvid1');
      return { okA, okB, sets: window.__sets, meta: { n: meta.n, tam: meta.tam, mime: meta.mime, c: meta.c }, pedacos: pedacos.length, cifrado: bruto.b64.length > 600000 && !bruto.b64.startsWith('AAAA'), igual, tipo: resp.headers.get('content-type'), naoExiste, cache: url === url2, progresso };
    })()""")
    print(r)
    assert r['okA'] and r['okB'] and r['sets'] == 4, r          # 3 pedaços + meta, e nada na segunda chamada
    assert r['meta'] == {'n': 3, 'tam': 1300000, 'mime': 'video/webm', 'c': 1} and r['pedacos'] == 3
    assert r['cifrado'] and r['igual'] and r['naoExiste'] is None and r['cache']
    assert r['progresso'][-1] == 1
    print(errs); assert not errs; b.close()
