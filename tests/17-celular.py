import os
BASE = os.environ.get('BASE', 'http://localhost:8765/')
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b = pw.chromium.launch(); errs = []
    for nome, vw in (('390', {'width': 390, 'height': 844}), ('360', {'width': 360, 'height': 740})):
        pg = b.new_page(viewport=vw, has_touch=True); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE + 'historiador.html'); pg.wait_for_timeout(700)
        caixa = pg.evaluate("(()=>{const a=document.querySelector('.barra .abas'); const r=a.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.right),Math.round(r.bottom),innerWidth,innerHeight, a.scrollWidth>a.clientWidth]})()")
        print(nome, 'barra de abas (esq, dir, base, largura, altura, estoura):', caixa)
        for aba in ('combate', 'cenas', 'jornada', 'tabelas', 'companhia', 'adversarios'):
            pg.click(f'[data-aba={aba}]'); pg.wait_for_timeout(250)
            sobra = pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1")
            print('  ', aba, 'rolagem horizontal da página:', sobra)
            pg.screenshot(path=f'tests/saida/cel-{nome}-{aba}.png')
    # página do jogador (ficha aberta): sem rolagem horizontal em nenhuma aba
    pg = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + 'index.html'); pg.wait_for_timeout(500); pg.click('#hub-novo'); pg.wait_for_timeout(500)
    for aba in ('ficha', 'jornada', 'cenas'):
        pg.click(f'[data-aba={aba}]'); pg.wait_for_timeout(300)
        print('  jogador', aba, 'rolagem horizontal da página:', pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1"))
        pg.screenshot(path=f'tests/saida/cel-jogador-{aba}.png')
    print(errs); b.close()
