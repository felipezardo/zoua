import os
BASE = os.environ.get('BASE', 'http://localhost:8765/')
from playwright.sync_api import sync_playwright
STUB = """
([papel, meuId]) => {
  const bc = new BroadcastChannel('sala-teste20');
  Rede.conectado = () => true; Rede.sala = 'TESTE-123'; Rede.presentes = new Map();
  Rede.enviar = (t, d, para) => { bc.postMessage({ t, d, para: para || null, de: meuId, p: papel }); return Promise.resolve(); };
  bc.onmessage = (ev) => { const m = ev.data; if (m.de === meuId) return; if (m.para && m.para !== meuId) return; (RedeUI.aoMensagem[m.t] || []).forEach((f) => f({ t: m.t, d: m.d, de: m.de, p: m.p })); };
}
"""
with sync_playwright() as pw:
    b = pw.chromium.launch(); c = b.new_context(viewport={'width': 1300, 'height': 950}); gm = c.new_page(); jg = c.new_page(); errs = []
    for pg, n in ((gm, 'gm'), (jg, 'jg')): pg.on('pageerror', lambda e, n=n: errs.append(n + ': ' + str(e)))
    gm.goto(BASE + 'historiador.html'); jg.goto(BASE + 'index.html'); gm.wait_for_timeout(600); jg.wait_for_timeout(600)
    gm.evaluate(STUB, ['gm', 'G1']); jg.evaluate(STUB, ['jogador', 'J1'])

    # 1) ficha: os danos especiais aparecem logo abaixo da tarefa de combate (da postura escolhida) e, sem postura, abaixo da lista
    jg.click('#hub-novo'); jg.wait_for_timeout(300); jg.evaluate("state.nome = 'Aragorn'; state.postura = ''; salvar(); renderCombate();")
    assert jg.locator('#danos-esp .danos-esp').count() == 1 and 'Golpe Pesado' in jg.inner_text('#danos-esp')
    jg.evaluate("state.postura = 'van'; salvar(); renderCombate();")
    art = jg.locator('#posturas .postura.atual'); assert art.locator('.danos-esp').count() == 1 and jg.locator('#danos-esp .danos-esp').count() == 0
    assert art.inner_html().index('Intimidar Inimigo') < art.inner_html().index('Danos especiais'), 'tem de vir depois da tarefa'
    print('ficha:', jg.inner_text('#posturas .postura.atual .danos-esp').replace('\n', ' | ')[:160])

    # 2) Mesa: ataque do adversário mostra os danos especiais dele embaixo da escolha do ataque
    gm.evaluate("adicionarAdv('saqueador-sulista',1); adicionarAdv('chefe-orc',1); const h = novoHeroi({nome:'Aragorn', retrato:''}); mesa.herois[h.id]=h; salvar(); render();")
    gm.evaluate("mesa.advs[0].profs[0].especial = ['Perfurar']; salvar();"); aid = gm.evaluate("mesa.advs[0].id"); hid = gm.evaluate("Object.keys(mesa.herois)[0]")
    gm.evaluate("(id) => abrirToken('a', id)", aid); gm.wait_for_timeout(500)
    txt = gm.inner_text('#at-esp'); print('adversário:', txt.replace('\n', ' | ')[:200]); assert 'Golpe Pesado' in txt and 'Perfurar' in txt
    # 3) escolhas só valem ao confirmar: prévia primeiro, nada muda antes
    gm.evaluate("""([a, h]) => { const adv = mesa.advs.find((x) => x.id === a); ultimoAtaque = { advId: a, alvoId: h, prof: { dano: 3, ferimento: 12, especial: ['Quebrar Escudo', 'Agarrar'] }, ok: true, icones: 3, perfBase: false, fac: 5 };
      $('#tk-efeito').innerHTML = efeitosHTML(adv); previaEfeitos(); }""", [aid, hid])
    res0 = gm.evaluate("mesa.herois[Object.keys(mesa.herois)[0]].res")
    gm.fill('#ef-pesado', '1'); gm.check('#ef-quebrar'); gm.check('#ef-agarrar')
    prev = gm.inner_text('#ef-previa'); print('prévia:', prev); assert 'passou do disponível' not in prev and 'Quebrar Escudo' in prev and 'Agarrar' in prev
    assert gm.evaluate("mesa.herois[Object.keys(mesa.herois)[0]].res") == res0 and gm.evaluate("(mesa.herois[Object.keys(mesa.herois)[0]].efeitos || []).length") == 0, 'nada pode mudar antes de confirmar'
    gm.fill('#ef-pesado', '2'); assert 'passou do disponível' in gm.inner_text('#ef-previa')
    gm.fill('#ef-pesado', '1'); gm.click('[data-efx=aplicar]'); gm.wait_for_timeout(500)
    assert gm.evaluate("mesa.herois[Object.keys(mesa.herois)[0]].efeitos.length") == 2
    assert gm.locator('.efeitos-lista li').count() == 2

    # 4) o jogador é avisado e o lembrete entra nas rolagens
    jg.wait_for_timeout(500); jg.evaluate("renderCombate()")
    avisos = jg.inner_text('#efeitos-ativos'); print('jogador vê:', avisos.replace('\n', ' | ')[:200]); assert 'Quebrar Escudo' in avisos and 'Agarrar' in avisos
    # 5) o que dura a rodada some sozinho; o que fica espera o Historiador tirar
    gm.evaluate("(h) => { addEfeito(mesa.herois[h], 'defender', { nome: 'Defender (Bloqueio +2)', texto: 'x' }); }", hid)
    assert gm.evaluate("(h) => mesa.herois[h].efeitos.length", hid) == 3
    gm.evaluate("limparAgiu()"); assert gm.evaluate("(h) => mesa.herois[h].efeitos.map((e) => e.id).sort().join()", hid) == 'agarrar,quebrar'
    gm.evaluate("(h) => { salvar(); render(); }", hid); gm.evaluate("document.querySelector('[data-efeito-x$=\":quebrar\"]').click()"); gm.wait_for_timeout(300)
    assert gm.evaluate("(h) => mesa.herois[h].efeitos.map((e) => e.id).join()", hid) == 'agarrar'
    jg.wait_for_timeout(400); assert 'Quebrar' not in jg.inner_text('#efeitos-ativos') and 'Agarrar' in jg.inner_text('#efeitos-ativos')
    print(errs); assert not errs; b.close()
