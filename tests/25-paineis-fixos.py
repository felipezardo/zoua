# Painéis de trabalho da Mesa (token, ficha de adversário, ficha de herói, criar adversário): clique no fundo NÃO fecha; o × e "Fechar" fecham.
import os
BASE = os.environ.get('BASE', 'http://localhost:8765/')
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 800}); pg = ctx.new_page(); erros = []
    pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.goto(BASE + 'historiador.html'); pg.wait_for_timeout(500); pg.click('text=Carregar exemplo'); pg.wait_for_timeout(500)

    def aberto(i): return pg.evaluate(f"document.getElementById('{i}').open")
    def clique_no_fundo(): pg.mouse.click(4, 4)   # canto da janela: fica no fundo escurecido, fora do painel

    # 1) painel do token (combate)
    pg.click('[data-aba=combate]'); pg.click('.token >> nth=0'); pg.wait_for_selector('#dlg-token[open]')
    clique_no_fundo(); pg.wait_for_timeout(200); assert aberto('dlg-token'), 'o painel do token fechou com clique fora'
    # o × continua visível depois de rolar o painel
    pg.evaluate("document.getElementById('dlg-token').scrollTop = 600"); pg.wait_for_timeout(150)
    r = pg.evaluate("(() => { const d = document.getElementById('dlg-token').getBoundingClientRect(), x = document.querySelector('#dlg-token .dlg-x').getBoundingClientRect(); return [x.top - d.top, x.width]; })()")
    assert 0 <= r[0] < 40 and r[1] >= 36, f'× fora do lugar ao rolar: {r}'
    pg.click('#dlg-token .dlg-x'); pg.wait_for_timeout(200); assert not aberto('dlg-token')
    print('token: fundo não fecha, × fecha e acompanha a rolagem')

    # 2) ficha de adversário (bestiário)
    pg.click('[data-aba=adversarios]'); pg.wait_for_timeout(300); pg.click('#v-adversarios button:has-text("Ficha") >> nth=0'); pg.wait_for_selector('#dlg-adv[open]')
    clique_no_fundo(); pg.wait_for_timeout(200); assert aberto('dlg-adv')
    pg.click('#dlg-adv .dlg-x'); pg.wait_for_timeout(200); assert not aberto('dlg-adv')
    pg.click('#v-adversarios button:has-text("Ficha") >> nth=0'); pg.wait_for_selector('#dlg-adv[open]'); pg.click('#dlg-adv .dlg-botoes [data-fechar]'); pg.wait_for_timeout(200); assert not aberto('dlg-adv')
    print('ficha de adversário: ok (× e "Fechar")')

    # 3) criar adversário: o que foi digitado sobrevive a um clique fora
    pg.click('#v-adversarios >> text=+ Criar adversário'); pg.wait_for_selector('#dlg-criar[open]'); pg.fill('#c-nome', 'Lobisomem do Teste')
    clique_no_fundo(); pg.wait_for_timeout(200); assert aberto('dlg-criar') and pg.input_value('#c-nome') == 'Lobisomem do Teste'
    pg.click('#dlg-criar .dlg-x'); pg.wait_for_timeout(200); assert not aberto('dlg-criar')
    print('criar adversário: texto preservado após clique fora')

    # 4) ficha de herói importada (aba Companhia)
    pg.click('[data-aba=companhia]'); pg.wait_for_timeout(300); pg.click('#v-companhia button:has-text("Ver ficha") >> nth=0'); pg.wait_for_selector('#dlg-ficha[open]')
    clique_no_fundo(); pg.wait_for_timeout(200); assert aberto('dlg-ficha')
    pg.click('#dlg-ficha .dlg-x'); pg.wait_for_timeout(200); assert not aberto('dlg-ficha')
    print('ficha do herói: ok')

    # 5) Esc continua fechando (acessibilidade)
    pg.click('#v-companhia button:has-text("Ver ficha") >> nth=0'); pg.wait_for_selector('#dlg-ficha[open]'); pg.keyboard.press('Escape'); pg.wait_for_timeout(200); assert not aberto('dlg-ficha')
    print('Esc fecha: ok'); print(erros); b.close()
