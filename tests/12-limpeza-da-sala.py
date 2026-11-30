import os
BASE = os.environ.get('BASE', 'http://localhost:8765/')
from playwright.sync_api import sync_playwright
MOCK = """
(() => {
  window.__removidos = [];
  const snap = (v) => ({ val: () => v });
  const DB = { ref: (path) => ({ on(ev, cb) { if (path === '.info/connected') setTimeout(() => cb(snap(true)), 20); }, off() {}, push() { return Promise.resolve({ remove() {} }); }, remove() { window.__removidos.push(path); return Promise.resolve(); } }) };
  Nuvem.db = () => DB;
})()
"""
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + 'historiador.html'); pg.wait_for_timeout(500); pg.evaluate(MOCK)
    pg.evaluate("Rede.entrar({sala:'ABCD-2345', papel:'gm', nome:'Historiador'})"); pg.wait_for_timeout(7200)
    print('apagou a sala vazia:', pg.evaluate("window.__removidos"))
    print(errs); b.close()
