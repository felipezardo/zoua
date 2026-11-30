import os, subprocess
BASE = os.environ.get('BASE', 'http://localhost:8765/')
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 1300, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + 'historiador.html'); pg.wait_for_timeout(600); pg.click('[data-aba=jornada]'); pg.wait_for_timeout(700)
    pg.fill('[data-k=j_destino]', 'Bri'); pg.fill('[data-k=diario]', 'Chegamos ao Pônei Saltitante'); pg.wait_for_timeout(300)
    pg.evaluate("(() => { window.__desfaz = Jornada.prepararImpressao(document.querySelector('#jornada-gm')); return 1; })()")
    pg.wait_for_timeout(400); pg.evaluate("(() => { window.mapaAjustarTudo(); return 1; })()"); pg.wait_for_timeout(300); pg.emulate_media(media='print'); pg.wait_for_timeout(600); os.makedirs('tests/saida', exist_ok=True)
    pg.pdf(path='tests/saida/jornada.pdf', landscape=True, print_background=True, prefer_css_page_size=True)
    txt = subprocess.run(['pdftotext', '-layout', 'tests/saida/jornada.pdf', '-'], capture_output=True, text=True).stdout
    print('páginas do PDF:', subprocess.run(['pdfinfo', 'tests/saida/jornada.pdf'], capture_output=True, text=True).stdout.split('Pages:')[1].split()[0])
    print('tem Registro de Jornada:', 'Registro de Jornada' in txt, '| tem destino:', 'Bri' in txt, '| esconde abas:', 'Adversários' not in txt and 'Combate' not in txt)
    pg.evaluate("(() => { window.__desfaz(); return 1; })()"); pg.emulate_media(media='screen')
    print('voltou ao normal:', pg.evaluate("document.querySelectorAll('[data-imp-oculto]').length === 0"))
    print(errs); b.close()
