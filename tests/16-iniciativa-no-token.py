import os
BASE = os.environ.get('BASE', 'http://localhost:8765/')
from playwright.sync_api import sync_playwright
STUB = """
([papel, meuId]) => {
  const bc = new BroadcastChannel('sala-teste16');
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
    gm.evaluate("adicionarAdv('guarda-orc',2); const h=novoHeroi({nome:'Aragorn',retrato:''}); mesa.herois[h.id]=h; salvar(); render();")
    gm.click('text=Cenas'); gm.wait_for_timeout(300)
    for i in range(gm.locator('[data-pal]').count()): gm.locator('[data-pal]').nth(i).click(); gm.wait_for_timeout(100)
    gm.evaluate("CenaGM.C().ativa = true; CenaGM.sincronizar(true)"); gm.wait_for_timeout(500)
    print('sem combate, ord:', gm.evaluate("JSON.stringify(RedeUI && 0)"), jg.evaluate("[]"))
    gm.evaluate("iniciarCombate(); Object.values(mesa.herois)[0].postura='van'; mesa.advs.forEach(a=>a.zona='aberta'); salvar(); render();"); gm.wait_for_timeout(800)
    jg.click('#hub-novo'); jg.wait_for_timeout(300); jg.click('[data-aba=cenas]'); jg.wait_for_timeout(600)
    print('ordem no GM:', gm.evaluate("ordemCombate().map(([tp,e],i)=>(i+1)+':'+e.nome).join(' | ')"))
    print('tokens do jogador (nome:ord):', jg.evaluate("RedeUI.cenaJogador.cena.tokens.map(t=>t.nome+':'+t.ord).join(' | ')"))
    gm.evaluate("Object.values(mesa.herois)[0].agiu=true; salvar(); render();"); gm.wait_for_timeout(700)
    print('herói agiu:', jg.evaluate("RedeUI.cenaJogador.cena.tokens.find(t=>t.tp==='h').agiu"))
    gm.evaluate("iniciarCombate()"); print([e for e in errs if 'encrypt' not in e]); b.close()
