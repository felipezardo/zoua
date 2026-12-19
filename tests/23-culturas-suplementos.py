import os
BASE = os.environ.get('BASE', 'http://localhost:8765/')
from playwright.sync_api import sync_playwright
NOVAS = {'beornings': 'Beornings', 'elfosfloresta': 'Elfos da Floresta das Trevas', 'homensfloresta': 'Homens da Floresta das Terras Ermas', 'altoselfos': 'Altos Elfos de Valfenda'}
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 1300, 'height': 950}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + 'index.html'); pg.wait_for_timeout(600); pg.click('#hub-novo'); pg.wait_for_timeout(300)
    # 1) dados completos de cada cultura nova
    dados = pg.evaluate("""(n) => Object.fromEntries(n.map((k) => { const c = CULTURAS[k]; return [k, { pericias: Object.keys(c.pericias).length, conjuntos: c.conjuntos.length, fav: c.fav.length, prof: c.prof.length, tracos: c.tracos.length,
      somaAttr: c.conjuntos.map((s) => s[0] + s[1] + s[2]).join(), res: c.base.res }]; }))""", list(NOVAS))
    print(dados)
    for k, d in dados.items(): assert d['pericias'] == 18 and d['conjuntos'] == 6 and d['fav'] == 2 and d['prof'] == 2 and d['tracos'] == 8 and d['somaAttr'] == '14,14,14,14,14,14', (k, d)
    # 2) escolher a cultura preenche a ficha (perícias, bênção, virtudes só da cultura, retrato)
    for k, nome in NOVAS.items():
        pg.select_option('#cultura', k); pg.wait_for_timeout(300)
        bn = pg.evaluate("document.querySelector('#bencao-desc').innerText"); assert bn.strip() and 'Escolha uma Cultura' not in bn
        vs = pg.evaluate("virtudesDisponiveis().filter((v) => v.c).map((v) => v.nome)")
        img = pg.evaluate("(k) => Arte.heroi(k)", k); st = pg.evaluate("(u) => fetch(u).then((r) => r.status)", img)
        print(nome, '| bênção:', bn.split('.')[0], '| virtudes culturais:', len(vs), '| retrato:', img, st)
        assert st == 200 and len(vs) >= 6
        if k == 'altoselfos': assert pg.is_visible('#bonus-box') and 'Poder do Primogênito' in vs and 'Arqueria Mortal' in vs and 'Elbereth Gilthoniel!' in vs
        if k == 'elfosfloresta': assert 'Luzes Élficas' in vs and 'Contra o Invisível' in vs and 'Elbereth Gilthoniel!' not in vs
        if k == 'beornings': assert 'Golpe Ruptor' in vs and 'Baruk Khazâd!' not in vs
        if k == 'homensfloresta': assert 'Remédios Herbais' in vs
    # 3) valores do livro (conferidos nas páginas dos suplementos)
    pg.select_option('#cultura', 'beornings'); pg.wait_for_timeout(300)
    assert pg.evaluate("[CULTURAS.beornings.pericias['Fascínio'], CULTURAS.beornings.pericias['Discernimento'], CULTURAS.beornings.base.res, CULTURAS.beornings.base.esp]") == [3, 3, 22, 6]
    assert pg.evaluate("[CULTURAS.altoselfos.pericias['História'], CULTURAS.altoselfos.base.blo, CULTURAS.elfosfloresta.base.blo, CULTURAS.homensfloresta.base.blo]") == [3, 12, 14, 10]
    # 4) bênçãos que mudam a rolagem: Furioso (Ferido), Remédios Herbais (+1d em CURA) e Casaco de Pele (+1d na Proteção)
    r = pg.evaluate("""() => { state.cultura = 'beornings'; state.ferido = true; state.v0 = 'casaco'; state.astucia_valor = '3'; state.armadura_sel = '';
      const a = efeitos('ataque', 'Ataque', { p: 'Machados', n: 'Machado' }), p = efeitos('protecao', 'Proteção', null);
      state.cultura = 'homensfloresta'; state.v0 = 'remedios'; const c = efeitos('pericia', 'Cura', null);
      return { furiosoAtaque: a.fav.includes('Furioso'), furiosoProt: p.fav.includes('Furioso'), casaco: p.dados, cura: c.dados }; }""")
    print(r); assert r == {'furiosoAtaque': True, 'furiosoProt': True, 'casaco': 1, 'cura': 1}
    print(errs); assert not errs; b.close()
