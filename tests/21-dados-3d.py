# Dados 3D: o valor sorteado pelas regras SEMPRE fica em cima, a bandeja aparece e revela o resultado, e os atalhos funcionam.
import io, os
BASE = os.environ.get('BASE', 'http://localhost:8765/')
from playwright.sync_api import sync_playwright
from PIL import Image

R = "{nome:'Teste',grau:'Sucesso',ok:true,total:15,na:14,icones:1,f:[12,7],fac:7,suc:[6,5,2,1],exausto:false,runa:false,olho:true,bonus:0,chips:[]}"
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

def abrir(ctx):
    pg = ctx.new_page(); erros = []
    pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.goto(BASE + 'index.html'); pg.wait_for_timeout(400); pg.click('#hub-novo'); pg.wait_for_timeout(500)
    pg.evaluate("document.getElementById('rolagem').classList.add('aberta')")
    return pg, erros

with sync_playwright() as pw:
    b = pw.chromium.launch(args=ARGS)
    ctx = b.new_context(viewport={'width': 1280, 'height': 1000})
    pg, erros = abrir(ctx)

    # 1) física: 400 arremates, o rótulo da face de cima é sempre o valor pedido; dados deitados, dentro da bandeja, sem sobrepor
    r = pg.evaluate("""() => {
      const F = DadosFisica, ruins = []; let n = 0;
      for (let k = 0; k < 400; k++) {
        const specs = [];
        for (let i = 0; i < 1 + (k % 2); i++) specs.push({ tipo: 'facanha', rotulo: 1 + Math.floor(Math.random() * 12) });
        for (let i = 0; i < k % 9; i++) specs.push({ tipo: 'sucesso', rotulo: 1 + Math.floor(Math.random() * 6) });
        const sim = F.simular('t' + k + Math.random(), specs), fim = (sim.quadros - 1) * 7; n++;
        const poses = sim.dados.map((d, i) => {
          const f = F.forma(specs[i].tipo), q = [d.quadros[fim + 3], d.quadros[fim + 4], d.quadros[fim + 5], d.quadros[fim + 6]], p = [d.quadros[fim], d.quadros[fim + 1], d.quadros[fim + 2]];
          const alt = f.faces.map((fa) => F.qRot(q, fa.normal)[1]), up = alt.indexOf(Math.max(...alt));
          if (![...d.quadros].every(Number.isFinite)) ruins.push('NaN ' + k);
          if (d.rotulos[up] !== specs[i].rotulo) ruins.push('valor errado ' + k);
          if (alt[up] < 0.9999) ruins.push('não deitou ' + k);
          if (Math.abs(p[0]) > sim.meiaLargura + 1e-6 || Math.abs(p[2]) > sim.meiaProf + 1e-6) ruins.push('fora da bandeja ' + k);
          return { p, rep: f.repouso };
        });
        for (let i = 0; i < poses.length; i++) for (let j = i + 1; j < poses.length; j++)
          if (Math.hypot(poses[i].p[0] - poses[j].p[0], poses[i].p[2] - poses[j].p[2]) < poses[i].rep + poses[j].rep - 1e-3) ruins.push('sobrepostos ' + k);
      }
      return { n, ruins: ruins.slice(0, 5) };
    }""")
    print('física: arremessos', r['n'], '| problemas', r['ruins'])
    assert not r['ruins'], r['ruins']

    suportado = pg.evaluate('Dados3D.suportado()')
    print('WebGL disponível:', suportado)
    if suportado:
        # 2) bandeja: aparece, esconde o cartão até assentar, depois revela; o canvas tem dados desenhados
        pg.evaluate(f"mostrarRolagem({R},'#r-res',false)")
        pg.wait_for_selector('.d3-canvas', state='attached', timeout=5000)
        assert pg.locator('.d3-bay').count() == 1 and pg.locator('.d3-canvas').count() == 1
        assert pg.evaluate("document.querySelector('.res-card').classList.contains('aguardando')"), 'cartão deveria esperar os dados'
        assert 'Dado de Façanha' in pg.evaluate("document.querySelector('.res-card .sr-only').textContent"), 'texto para leitor de tela precisa existir já'
        pg.wait_for_function("!document.querySelector('.res-card.aguardando')", timeout=9000); pg.wait_for_timeout(400)
        bb = pg.query_selector('.d3-bay').bounding_box()
        im = Image.open(io.BytesIO(pg.screenshot(clip={'x': bb['x'], 'y': bb['y'], 'width': bb['width'] * .6, 'height': bb['height'] * .8}))).convert('RGB')
        px = im.load(); base = px[3, 3]; difs = sum(1 for x in range(im.width) for y in range(im.height) if sum(abs(a - c) for a, c in zip(px[x, y], base)) > 60)
        print('pixels de dado na bandeja:', difs); assert difs > 400, 'a bandeja está vazia'

        # 3) tocar na bandeja pula a animação
        pg.evaluate(f"mostrarRolagem({R},'#r-res',false)"); pg.wait_for_timeout(250); pg.click('.d3-bay', position={'x': 20, 'y': 20})
        pg.wait_for_function("!document.querySelector('.res-card.aguardando')", timeout=2500)
        print('pular ao tocar: ok')

        # 4) tema: troca, persiste e pinta os dados 2D
        pg.click('.d3-ctl [data-tema=gondor]'); pg.wait_for_timeout(200)
        assert pg.evaluate("document.documentElement.dataset.dadosTema") == 'gondor' and pg.evaluate("localStorage.getItem('um-anel-dados-tema')") == 'gondor'
        cor = pg.evaluate("getComputedStyle(document.querySelector('.dado .d-corpo')).backgroundColor")
        print('corpo do dado 2D em Gondor:', cor); assert cor == 'rgb(20, 53, 75)', cor
        pg.evaluate("Dados3D.definirTema('branco')")

        # 5) real: o botão Rolar passa pelo mesmo caminho e o resultado aparece
        pg.fill('#r-dados', '2'); pg.fill('#r-na', '12'); pg.click('#r-rolar')
        pg.wait_for_function("document.querySelector('#r-res .res-card') && !document.querySelector('#r-res .res-card.aguardando')", timeout=9000)
        print('rolagem pelo botão:', pg.inner_text('#r-res .veredito').strip().replace('\n', ' '))

        # 6) interruptor de animação: desligado, o cartão vem na hora e sem bandeja
        pg.click('.d3-ctl .d3-anim'); assert pg.evaluate("localStorage.getItem('um-anel-dados-anim')") == '0'
        pg.evaluate(f"mostrarRolagem({R},'#r-res',false)")
        assert pg.locator('.d3-bay').count() == 0 and not pg.evaluate("document.querySelector('.res-card').classList.contains('aguardando')")
        print('animação desligada: ok')

    # 7) reduzir movimento do sistema: sem bandeja
    ctx2 = b.new_context(viewport={'width': 1280, 'height': 1000}, reduced_motion='reduce')
    pg2, erros2 = abrir(ctx2)
    pg2.evaluate(f"mostrarRolagem({R},'#r-res',false)")
    assert pg2.locator('.d3-bay').count() == 0 and not pg2.evaluate("document.querySelector('.res-card').classList.contains('aguardando')")
    print('reduzir movimento: ok')

    # 8) sem WebGL: cai no dado 2D sem erro
    ctx3 = b.new_context(viewport={'width': 1280, 'height': 1000})
    ctx3.add_init_script("HTMLCanvasElement.prototype.getContext = (function(o){ return function(t, ...a){ return /webgl/.test(t) ? null : o.call(this, t, ...a); }; })(HTMLCanvasElement.prototype.getContext)")
    pg3, erros3 = abrir(ctx3)
    pg3.evaluate(f"mostrarRolagem({R},'#r-res',false)")
    assert pg3.locator('.d3-bay').count() == 0 and pg3.locator('.res-card .dado').count() == 6
    print('sem WebGL: ok')

    print(erros + erros2 + erros3)
    b.close()
