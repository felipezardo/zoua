import os
BASE = os.environ.get('BASE', 'http://localhost:8765/')
from playwright.sync_api import sync_playwright
STUB = """
([papel, meuId]) => {
  const bc = new BroadcastChannel('sala-teste13');
  Rede.conectado = () => true; Rede.sala = 'TESTE-123'; Rede.presentes = new Map();
  Rede.enviar = (t, d, para) => { bc.postMessage({ t, d, para: para || null, de: meuId, p: papel }); return Promise.resolve(); };
  bc.onmessage = (ev) => { const m = ev.data; if (m.de === meuId) return; if (m.para && m.para !== meuId) return; (RedeUI.aoMensagem[m.t] || []).forEach((f) => f({ t: m.t, d: m.d, de: m.de, p: m.p })); };
}
"""
with sync_playwright() as pw:
    b=pw.chromium.launch(); c=b.new_context(viewport={'width':1300,'height':1000}); gm=c.new_page(); jg=c.new_page(); errs=[]
    for pg,n in ((gm,'gm'),(jg,'jg')): pg.on('pageerror', lambda e,n=n: errs.append(n+': '+str(e)))
    gm.goto(BASE+'historiador.html'); jg.goto(BASE+'index.html'); gm.wait_for_timeout(600); jg.wait_for_timeout(600)
    gm.evaluate(STUB, ['gm','G1']); jg.evaluate(STUB, ['jogador','J1'])
    gm.evaluate("adicionarAdv('guarda-orc',1); const h=novoHeroi({nome:'Aragorn',retrato:''}); mesa.herois[h.id]=h; salvar(); render();")
    gm.click('text=Cenas'); gm.wait_for_timeout(300); gm.click('[data-pal^="a:"]'); gm.wait_for_timeout(200)
    gm.evaluate("CenaGM.C().ativa = true; CenaGM.sincronizar(true)"); gm.wait_for_timeout(500)
    jg.click('#hub-novo'); jg.wait_for_timeout(300)
    jg.evaluate("state.nome='Aragorn'; state.forca_nivel=5; state.g0_sel=ARMAS.find(a=>a.p==='Espadas').n; state.p_Espadas=3; state.escudo_sel='Escudo'; aplicar(); salvar();")
    jg.click('[data-aba=cenas]'); jg.wait_for_timeout(500)
    tid = gm.evaluate("CenaGM.C().tokens[0].id"); jg.evaluate("(id) => RedeUI.cenaJogador.visor.selecionar(id)", tid); jg.wait_for_timeout(300)
    # 1) combate ativo e herói na Retaguarda: ataque corpo a corpo é recusado
    gm.evaluate("mesa.combate.ativo=true; Object.values(mesa.herois)[0].postura='retag';")
    jg.locator('#cena-atq .atq-arma').first.click(); jg.wait_for_timeout(500)
    print('card na Retaguarda:', gm.locator('.atq-card').count(), '| jogador volta ao painel:', jg.locator('#cena-atq .atq-arma').count()>0)
    # 2) herói na Vanguarda: autoriza, escolhe Defender e Pancada de Escudo
    gm.evaluate("Object.values(mesa.herois)[0].postura='van'; mesa.advs[0].nivel=3; mesa.advs[0].poder=5; mesa.advs[0].resMax=100; mesa.advs[0].res=100;")
    jg.evaluate("Math.random = () => 0.9"); gm.evaluate("Math.random = () => 0.4")
    jg.locator('#cena-atq .atq-arma').first.click(); jg.wait_for_timeout(500)
    gm.click('[data-atqgm=ok]'); jg.wait_for_selector('.atq-gasto', timeout=4000)
    print('opções:', 'Defender' in jg.locator('#cena-atq').inner_text(), 'Pancada' in jg.locator('#cena-atq').inner_text())
    jg.check('[data-atq=defender]'); jg.check('[data-atq=pancada]'); jg.click('[data-atq=confirmar]'); gm.wait_for_timeout(1200)
    print('bloqExtra do herói:', gm.evaluate("Object.values(mesa.herois)[0].bloqExtra"), '| penDado do adversário:', gm.evaluate("mesa.advs[0].penDado"))
    print('log:', gm.evaluate("mesa.log[0].txt")[:230])
    # 3) a rodada seguinte zera os efeitos
    gm.evaluate("limparAgiu()"); print('após a rodada:', gm.evaluate("(Object.values(mesa.herois)[0].bloqExtra||0)+' / '+(mesa.advs[0].penDado||0)"))
    print([e for e in errs if 'encrypt' not in e]); b.close()
