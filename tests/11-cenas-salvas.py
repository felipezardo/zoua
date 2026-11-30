import os
BASE = os.environ.get('BASE', 'http://localhost:8765/')
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 1000}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + 'historiador.html'); pg.wait_for_timeout(600)
    pg.evaluate("adicionarAdv('guarda-orc',2); salvar(); render();")
    pg.click('text=Cenas'); pg.wait_for_timeout(300)
    pg.set_input_files('#bib-arq', ['tests/saida/img0.png']); pg.wait_for_timeout(1000)
    pg.locator('#fila-grade .bib-usar').first.click(); pg.wait_for_timeout(500)
    pg.click('[data-pal^="a:"]'); pg.wait_for_timeout(200)
    pg.fill('#cena-titulo-in', 'Emboscada na estrada'); pg.keyboard.press('Tab'); pg.wait_for_timeout(200)
    pg.click('#cs-salvar'); pg.wait_for_timeout(300)
    print('salvas', pg.evaluate("mesa.cenas.length"), pg.inner_text('#cs-lista .mus-nome'))
    # muda a cena atual e reabre a salva
    pg.evaluate("CenaGM.C().tokens=[]; CenaGM.C().fundo={tipo:'nenhum'}; CenaGM.C().titulo='Outra'; CenaGM.atualizar()"); pg.wait_for_timeout(200)
    pg.click('#cs-lista [data-cs=abrir]'); pg.wait_for_timeout(700)
    print('reaberta:', pg.evaluate("CenaGM.C().titulo+' | tokens='+CenaGM.C().tokens.length+' | fundo='+CenaGM.C().fundo.tipo+' src='+!!CenaGM.C().fundo.src"))
    pg.reload(); pg.wait_for_timeout(900); pg.click('text=Cenas'); pg.wait_for_timeout(300); print('após recarregar, salvas:', pg.locator('#cs-lista .mus-faixa').count())
    print(errs); b.close()
