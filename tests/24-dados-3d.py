# Dados 3D em tela cheia: o valor sorteado pelas regras SEMPRE fica em cima, a bandeja aparece e revela o resultado, e os atalhos funcionam.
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
        const grande = k % 3 === 0, sim = F.simular('t' + k + Math.random(), specs, grande ? { bandeja: { meiaLargura: 16, meiaProf: 8.5 }, escalaVel: 1.8 } : {}), fim = (sim.quadros - 1) * 7; n++;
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
        # 2) os dados rolam numa camada que cobre a janela toda, sem bloquear cliques; o cartão espera e depois revela
        pg.evaluate(f"mostrarRolagem({R},'#r-res',false)")
        pg.wait_for_selector('.d3-canvas', state='attached', timeout=5000)
        caixa = pg.evaluate("(() => { const r = document.querySelector('.d3-palco').getBoundingClientRect(); return [r.width, r.height, getComputedStyle(document.querySelector('.d3-palco')).pointerEvents]; })()")
        assert caixa == [1280, 1000, 'none'], caixa
        assert pg.evaluate("document.querySelector('.res-card').classList.contains('aguardando')"), 'cartão deveria esperar os dados'
        assert 'Dado de Façanha' in pg.evaluate("document.querySelector('.res-card .sr-only').textContent"), 'texto para leitor de tela precisa existir já'
        pg.wait_for_function("!document.querySelector('.res-card.aguardando')", timeout=9000); pg.wait_for_timeout(300)
        antes = Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
        pg.wait_for_function("!document.querySelector('.d3-palco')", timeout=9000); pg.wait_for_timeout(300)
        depois = Image.open(io.BytesIO(pg.screenshot())).convert('RGB'); pa, pd = antes.load(), depois.load()
        difs = sum(1 for x in range(0, antes.width, 2) for y in range(0, antes.height, 2) if sum(abs(a - c) for a, c in zip(pa[x, y], pd[x, y])) > 60)
        print('pixels que os dados ocupavam na tela:', difs); assert difs > 400, 'nada foi desenhado'

        # 3) qualquer toque pula a animação (sem bloquear o clique) e Esc também
        pg.evaluate(f"mostrarRolagem({R},'#r-res',false)"); pg.wait_for_timeout(300); pg.mouse.click(640, 130)
        pg.wait_for_function("!document.querySelector('.res-card.aguardando')", timeout=2500)
        pg.evaluate(f"mostrarRolagem({R},'#r-res',false)"); pg.wait_for_timeout(300); pg.keyboard.press('Escape')
        pg.wait_for_function("!document.querySelector('.res-card.aguardando')", timeout=2500)
        print('pular ao tocar / Esc: ok')

        # 4) as opções dos dados moram no painel do botão de rolagens da barra
        assert pg.is_visible('#feed-bt'), 'o botão de rolagens deve estar sempre à mão'
        assert pg.locator('#rede-feed .d3-ctl').count() == 1 and pg.locator('.d3-bay').count() == 0
        pg.click('#feed-bt'); pg.wait_for_selector('#rede-feed .d3-ctl', state='visible')
        pg.click('#rede-feed .d3-ctl [data-tema=gondor]'); pg.wait_for_timeout(200)
        assert pg.evaluate("document.documentElement.dataset.dadosTema") == 'gondor' and pg.evaluate("localStorage.getItem('um-anel-dados-tema')") == 'gondor'
        cor = pg.evaluate("getComputedStyle(document.querySelector('.dado .d-corpo')).backgroundColor")
        print('corpo do dado 2D em Gondor:', cor); assert cor == 'rgb(20, 53, 75)', cor
        pg.evaluate("Dados3D.definirTema('branco')")

        # 5) real: o botão Rolar passa pelo mesmo caminho e o resultado aparece
        pg.fill('#r-dados', '2'); pg.fill('#r-na', '12'); pg.click('#r-rolar')
        pg.wait_for_function("document.querySelector('#r-res .res-card') && !document.querySelector('#r-res .res-card.aguardando')", timeout=9000)
        print('rolagem pelo botão:', pg.inner_text('#r-res .veredito').strip().replace('\n', ' '))

        # 6) interruptor de animação (no painel): desligado, o cartão vem na hora e sem camada de dados
        pg.click('#rede-feed .d3-ctl .d3-anim'); assert pg.evaluate("localStorage.getItem('um-anel-dados-anim')") == '0'
        pg.evaluate(f"mostrarRolagem({R},'#r-res',false)")
        assert pg.locator('.d3-palco').count() == 0 and not pg.evaluate("document.querySelector('.res-card').classList.contains('aguardando')")
        print('animação desligada: ok')

    # 7) reduzir movimento do sistema: sem bandeja
    ctx2 = b.new_context(viewport={'width': 1280, 'height': 1000}, reduced_motion='reduce')
    pg2, erros2 = abrir(ctx2)
    pg2.evaluate(f"mostrarRolagem({R},'#r-res',false)")
    assert pg2.locator('.d3-palco').count() == 0 and not pg2.evaluate("document.querySelector('.res-card').classList.contains('aguardando')")
    print('reduzir movimento: ok')

    # 8) sem WebGL: cai no dado 2D sem erro
    ctx3 = b.new_context(viewport={'width': 1280, 'height': 1000})
    ctx3.add_init_script("HTMLCanvasElement.prototype.getContext = (function(o){ return function(t, ...a){ return /webgl/.test(t) ? null : o.call(this, t, ...a); }; })(HTMLCanvasElement.prototype.getContext)")
    pg3, erros3 = abrir(ctx3)
    pg3.evaluate(f"mostrarRolagem({R},'#r-res',false)")
    assert pg3.locator('.d3-palco').count() == 0 and pg3.locator('.res-card .dado').count() == 6
    print('sem WebGL: ok')

    # 9) dado 2D do tema azul nunca fica "em branco": o 1º download da máscara do 6 falha e ainda assim a tinta aparece (nova tentativa + máscara embutida)
    ctx4 = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    ctx4.add_init_script("localStorage.setItem('um-anel-dados-tema','gondor');localStorage.setItem('um-anel-dados-anim','0')")
    queda = {'n': 0}
    def derruba(route):
        if 'success-die-mask-6.webp' in route.request.url and queda['n'] == 0: queda['n'] += 1; return route.abort()
        route.continue_()
    ctx4.route('**/*', derruba)
    pg4, erros4 = abrir(ctx4)
    pg4.evaluate("mostrarRolagem({nome:'T',grau:'Sucesso',ok:true,total:15,na:14,icones:1,f:[5],fac:5,suc:[1,3,6,5],exausto:false,runa:false,olho:false,bonus:0,chips:[]},'#r-res',false)")
    pg4.wait_for_function("[...document.querySelectorAll('.res-card .dado-s')].length === 4 && [...document.querySelectorAll('.res-card .dado-s')].every((e) => e.dataset.m === '1')", timeout=12000)
    print('máscara do 6 após falha de rede: ok (tentativas de queda:', queda['n'], ')')
    erros += erros4

    print(erros + erros2 + erros3)
    b.close()
