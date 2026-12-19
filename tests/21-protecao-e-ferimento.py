import os
BASE = os.environ.get('BASE', 'http://localhost:8765/')
from playwright.sync_api import sync_playwright
STUB = """
([papel, meuId]) => {
  const bc = new BroadcastChannel('sala-teste21');
  Rede.conectado = () => true; Rede.sala = 'TESTE-123'; Rede.presentes = new Map();
  Rede.enviar = (t, d, para) => { bc.postMessage({ t, d, para: para || null, de: meuId, p: papel }); return Promise.resolve(); };
  bc.onmessage = (ev) => { const m = ev.data; if (m.de === meuId) return; if (m.t === 'ficha') return; /* o teste cria o herói à mão; a sincronização de ficha chegaria ~1 s depois, em momento aleatório, e reimportaria o herói */ if (m.para && m.para !== meuId) return; (RedeUI.aoMensagem[m.t] || []).forEach((f) => f({ t: m.t, d: m.d, de: m.de, p: m.p })); };
}
"""
def sorteio(pg, r): pg.evaluate(f"Math.random = () => {r}")
with sync_playwright() as pw:
    b = pw.chromium.launch(); c = b.new_context(viewport={'width': 1300, 'height': 950}); gm = c.new_page(); jg = c.new_page(); errs = []
    for pg, n in ((gm, 'gm'), (jg, 'jg')): pg.on('pageerror', lambda e, n=n: errs.append(n + ': ' + str(e)))
    gm.goto(BASE + 'historiador.html'); jg.goto(BASE + 'index.html'); gm.wait_for_timeout(600); jg.wait_for_timeout(600)
    gm.evaluate(STUB, ['gm', 'G1']); jg.evaluate(STUB, ['jogador', 'J1'])
    gm.evaluate("Rede.presentes = new Map([['J1', { id: 'J1', nome: 'Aragorn', papel: 'jogador' }]])")
    jg.click('#hub-novo'); jg.wait_for_timeout(300); jg.evaluate("state.nome = 'Aragorn'; state.armadura_sel = 'Cota de Malha'; salvar(); aplicar(true)")
    gm.evaluate("adicionarAdv('saqueador-sulista',1); const h = novoHeroi({nome:'Aragorn', retrato:''}); mesa.herois[h.id]=h; salvar(); render();")
    aid = gm.evaluate("mesa.advs[0].id"); hid = gm.evaluate("Object.keys(mesa.herois)[0]")

    def golpe_perfurante():
        gm.evaluate("(id) => abrirToken('a', id)", aid); gm.wait_for_timeout(300)
        gm.evaluate("""([a, h]) => { const adv = mesa.advs.find((x) => x.id === a); ultimoAtaque = { advId: a, alvoId: h, prof: { dano: 3, ferimento: 12, especial: [] }, ok: true, icones: 0, perfBase: true, fac: 10 };
          $('#tk-efeito').innerHTML = efeitosHTML(adv); previaEfeitos(); }""", [aid, hid])
        gm.click('[data-efx=aplicar]'); gm.wait_for_timeout(400)
        if jg.locator('[data-esq=nao]').count(): jg.click('[data-esq=nao]'); gm.wait_for_timeout(400)   # o jogador decide sobre esquivar a favor antes do dano

    # 1) o jogador, e não o Historiador, joga a Proteção
    jg.evaluate("state.exausto = true")   # a perda de Resistência do ataque o deixou Exausto, mas ele não estava antes
    golpe_perfurante()
    assert gm.locator('[data-efx=protecao-pedir]').count() == 1, 'com o jogador conectado o Historiador pede a Proteção a ele'
    gm.click('[data-efx=protecao-pedir]'); jg.wait_for_timeout(400)
    cartao = jg.inner_text('#prot-fila'); print('cartão:', cartao.replace('\n', ' ')[:230]); assert 'Ferimento 12' in cartao and '4 Dados' in cartao
    jg.click('[data-prot=rolar]'); assert jg.input_value('#r-na') == '12'
    assert jg.evaluate("rolCtx.exaustoForcado") is False, 'a Exaustão causada pelo próprio ataque não vale nesta Proteção'
    # 4 dados de Sucesso com 2 e Dado de Façanha 4: 8 + 4 = 12. Só passa se a Exaustão for ignorada (com ela seria 0 + 4).
    sorteio(jg, 0.26); jg.click('#r-rolar'); gm.wait_for_timeout(500)
    assert 'resiste' in gm.inner_text('#tk-res2') and not gm.evaluate("mesa.herois[Object.keys(mesa.herois)[0]].ferido")
    assert 'resistiu' in jg.inner_text('#prot-fila'); jg.click('[data-prot=fechar]')

    # 2) falhou: o 1º Ferimento marca Ferido e o jogador joga a Gravidade do Ferimento
    jg.evaluate("state.exausto = false; rolCtx = { tipo: 'pericia' }"); golpe_perfurante(); gm.click('[data-efx=protecao-pedir]'); jg.wait_for_timeout(300)
    jg.click('[data-prot=rolar]'); sorteio(jg, 0); jg.click('#r-rolar'); gm.wait_for_timeout(500)
    assert gm.evaluate("mesa.herois[Object.keys(mesa.herois)[0]].ferido") is True
    assert 'Gravidade' in jg.inner_text('#prot-fila')
    sorteio(jg, 0.375); jg.click('[data-prot=gravidade]'); gm.wait_for_timeout(500)
    ef = gm.evaluate("mesa.herois[Object.keys(mesa.herois)[0]].efeitos.map((e) => e.nome).join('|')"); print('efeitos:', ef); assert 'Ferimento Grave (5 dias)' in ef
    assert jg.evaluate("state.ferimento") == '5 dias'; jg.click('[data-prot=fechar]')

    # 3) já Ferido: o segundo Ferimento deixa Morrendo, sem teste de Gravidade
    jg.evaluate("rolCtx = { tipo: 'pericia' }"); golpe_perfurante(); gm.click('[data-efx=protecao-pedir]'); jg.wait_for_timeout(300)
    assert jg.evaluate("1") and 'jaFerido' not in jg.inner_text('#prot-fila')
    jg.click('[data-prot=rolar]'); sorteio(jg, 0); jg.click('#r-rolar'); gm.wait_for_timeout(500)
    h = gm.evaluate("(() => { const h = mesa.herois[Object.keys(mesa.herois)[0]]; return { res: h.res, ef: h.efeitos.map((e) => e.id).join() }; })()"); print('segundo ferimento:', h)
    assert h['res'] == 0 and 'morrendo' in h['ef'] and jg.locator('[data-prot=gravidade]').count() == 0 and 'Morrendo' in jg.inner_text('#prot-fila')

    # 4) sem o jogador conectado, o Historiador rola em nome dele (e a Exaustão já existente vale)
    gm.evaluate("Rede.presentes = new Map(); mesa.herois[Object.keys(mesa.herois)[0]].ferido = false; mesa.herois[Object.keys(mesa.herois)[0]].exausto = true")
    golpe_perfurante(); assert gm.locator('[data-efx=protecao-pedir]').count() == 0 and 'não está conectado' in gm.inner_text('#tk-efeito')

    # 5) Perfurar do herói (livro, p. 99): cada ícone soma +2 ao Dado de Façanha, máximo 10
    r = jg.evaluate("""(() => { const P = RedeUI.cenaJogador.perfInfo, g = { perfN: 0 }, I = (n, at) => P({ icones: n, atq: { minPerf: 10, maos: false, perf: false, ...at } }, g);
      const a = I(3, { fac: 5, porIcone: 3 }), b = I(3, { fac: 5, porIcone: 2, maos: true }), c = I(3, { fac: 7, minPerf: 9, porIcone: 1 }), d = I(1, { fac: 5, porIcone: 1 }),
            e = P({ icones: 3, atq: { fac: 5, minPerf: 10, maos: false, perf: false, porIcone: 3 } }, { perfN: 3 }), f = I(2, { fac: 0, perf: true, porIcone: 2 });
      return [a.precisa, b.precisa, c.precisa, d.precisa, e.perfOk, e.facCom(3), f.perfOk]; })()""")
    print('Perfurar (Espadas +1, Arcos +2, Lanças +3):', r); assert r == [2, 2, 2, 0, True, 10, True]
    errs = [e for e in errs if 'SubtleCrypto' not in e]  # sala simulada sem chave: ruído dos temporizadores do Rede
    print(errs); assert not errs; b.close()
