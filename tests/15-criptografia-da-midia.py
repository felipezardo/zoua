import os
BASE = os.environ.get('BASE', 'http://localhost:8765/')
from playwright.sync_api import sync_playwright
MOCK = """
(() => {
  window.__db = {};
  const snap = (v) => ({ val: () => v });
  const ref = (path) => ({
    on(ev, cb) { if (path === '.info/connected') setTimeout(() => cb(snap(true)), 20); }, off() {},
    set(v) { window.__db[path] = JSON.parse(JSON.stringify(v)); return Promise.resolve(); },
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
      const src = 'data:image/png;base64,' + 'QUJD'.repeat(500);
      const okI = await Nuvem.salvar('ABCD-2345', 'img1', src);
      const bruto = window.__db['um-anel/salas/ABCD-2345/imgs/img1'];
      const lido = await Nuvem.ler('ABCD-2345', 'img1');
      const bytes = new Uint8Array(40000).map((_, i) => i % 251);
      const okA = await Nuvem.salvarArquivo('ABCD-2345', 'som1', new Blob([bytes], { type: 'audio/wav' }));
      const brutoA = window.__db['um-anel/salas/ABCD-2345/audio/som1'];
      const url = await Nuvem.lerArquivo('ABCD-2345', 'som1'); const volta = new Uint8Array(await (await fetch(url)).arrayBuffer());
      return { okI, cifrada: bruto.c === 1 && bruto.src !== src && !bruto.src.includes('QUJD'), imagemIgual: lido === src, okA, audioCifrado: brutoA.c === 1, audioIgual: volta.length === bytes.length && volta.every((v, i) => v === bytes[i]) };
    })()""")
    print(r); print(errs); b.close()
