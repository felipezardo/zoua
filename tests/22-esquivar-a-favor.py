import os
BASE = os.environ.get('BASE', 'http://localhost:8765/')
from playwright.sync_api import sync_playwright
STUB = """
([papel, meuId]) => {
  const bc = new BroadcastChannel('sala-teste22');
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
    jg.click('#hub-novo'); jg.wait_for_timeout(300); jg.evaluate("state.nome = 'Aragorn'; salvar(); aplicar(true)")
    gm.evaluate("const _d = derivar; window.derivar = (f) => ({ ..._d(f), resMax: 30 }); 0"); gm.evaluate("adicionarAdv('saqueador-sulista',1); const h = novoHeroi({nome:'Aragorn', retrato:''}); h.res = 20; mesa.herois[h.id]=h; salvar(); render();")
    aid = gm.evaluate("mesa.advs[0].id"); hid = gm.evaluate("Object.keys(mesa.herois)[0]")
    H = "mesa.herois[Object.keys(mesa.herois)[0]]"
    def acerto():
        gm.evaluate("(id) => abrirToken('a', id)", aid); gm.wait_for_timeout(300)
        gm.evaluate("""([a, h]) => { const adv = mesa.advs.find((x) => x.id === a); ultimoAtaque = { advId: a, alvoId: h, prof: { dano: 3, ferimento: 12, especial: [] }, ok: true, icones: 1, perfBase: false, fac: 5 };
          $('#tk-efeito').innerHTML = efeitosHTML(adv); previaEfeitos(); }""", [aid, hid])
        gm.fill('#ef-pesado', '1'); gm.click('[data-efx=aplicar]'); jg.wait_for_timeout(400)

    # 1) o dano NÃO é aplicado antes de o jogador escolher
    acerto(); cartao = jg.inner_text('#esq-fila'); print('cartão:', cartao.replace('\n', ' ')[:200]); assert 'Esquivar a favor' in cartao
    nivel = gm.evaluate("mesa.advs[0].nivel"); base = 3 + nivel; metade = -(-base // 2); print('perda', base, 'metade', metade)
    assert gm.evaluate(f"{H}.res") == 20, 'nada pode mudar antes da escolha'
    assert f'{base}' in cartao and f'{metade}' in cartao
    # 2) esquivou: perda pela metade (arredondando para cima), uma vez por rodada, e a próxima ação principal vira recuperar a posição
    jg.click('[data-esq=sim]'); gm.wait_for_timeout(500)
    assert gm.evaluate(f"{H}.res") == 20 - metade, gm.evaluate(f"{H}.res")
    assert gm.evaluate(f"{H}.esquivouRodada") is True and gm.evaluate(f"{H}.efeitos.some((e) => e.id === 'esquiva')")
    jg.wait_for_timeout(400); assert 'Esquivou a favor' in jg.inner_text('#efeitos-ativos') and 'recuperar a posição' in jg.inner_text('#efeitos-ativos')
    # 3) segunda vez na mesma rodada: não há nova pergunta, o dano vale inteiro
    acerto(); assert jg.locator('[data-esq]').count() == 0, 'só uma esquiva por rodada'
    assert gm.evaluate(f"{H}.res") == 20 - metade - base
    # 4) nova rodada: pode esquivar de novo; recusar aplica a perda inteira
    gm.evaluate("limparAgiu()"); assert gm.evaluate(f"{H}.esquivouRodada") is False
    r0 = gm.evaluate(f"{H}.res"); acerto(); jg.click('[data-esq=nao]'); gm.wait_for_timeout(500)
    assert gm.evaluate(f"{H}.res") == max(0, r0 - base) and gm.evaluate(f"{H}.esquivouRodada") is False
    print(errs := [e for e in errs if 'SubtleCrypto' not in e]); assert not errs; b.close()
