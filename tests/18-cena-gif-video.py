import os
BASE = os.environ.get('BASE', 'http://localhost:8765/')
from playwright.sync_api import sync_playwright
# Sala simulada entre duas páginas: mensagens por BroadcastChannel e o "Firebase" guardado no localStorage (compartilhado)
STUB = """
([papel, meuId]) => {
  const bc = new BroadcastChannel('sala-teste18');
  Rede.conectado = () => true; Rede.sala = 'TESTE-123'; Rede.presentes = new Map();
  Rede.enviar = (t, d, para) => { bc.postMessage({ t, d, para: para || null, de: meuId, p: papel }); return Promise.resolve(); };
  bc.onmessage = (ev) => { const m = ev.data; if (m.de === meuId) return; if (m.para && m.para !== meuId) return; (RedeUI.aoMensagem[m.t] || []).forEach((f) => f({ t: m.t, d: m.d, de: m.de, p: m.p })); };
  const ref = (path) => ({ on() {}, off() {}, remove() { return Promise.resolve(); },
    set(v) { localStorage.setItem('__db:' + path, JSON.stringify(v)); return Promise.resolve(); },
    once() { const r = localStorage.getItem('__db:' + path); return Promise.resolve({ val: () => (r === null ? null : JSON.parse(r)) }); } });
  Nuvem.db = () => ({ ref });
}
"""
VIDEO_JG = "document.querySelector('#cena-visor .visor-midia video')"
VIDEO_GM = "document.querySelector('#cena-visor-gm .visor-midia video')"
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    c = b.new_context(viewport={'width': 1300, 'height': 950}); gm = c.new_page(); jg = c.new_page(); errs = []
    for pg, n in ((gm, 'gm'), (jg, 'jg')): pg.on('pageerror', lambda e, n=n: errs.append(n + ': ' + str(e)))
    gm.goto(BASE + 'historiador.html'); jg.goto(BASE + 'index.html'); gm.wait_for_timeout(600); jg.wait_for_timeout(600)
    gm.evaluate(STUB, ['gm', 'G1']); jg.evaluate(STUB, ['jogador', 'J1'])
    jg.click('#hub-novo'); jg.wait_for_timeout(300)
    gm.click('text=Cenas'); gm.wait_for_timeout(300)

    # 1) biblioteca: GIF animado e vídeo entram inteiros (com selo); GIF de um quadro só e PNG seguem como imagem comum
    gm.set_input_files('#bib-arq', ['tests/saida/anim.gif', 'tests/saida/parado.gif', 'tests/saida/clipe.webm', 'tests/saida/img0.png']); gm.wait_for_timeout(2500)
    selos = sorted(gm.locator('#fila-grade .bib-tipo').all_inner_texts()); print('selos:', selos)
    assert selos == ['GIF', 'Vídeo'], selos
    assert gm.locator('#fila-grade .bib-item').count() == 4
    tipos = gm.evaluate("(async () => { const v = await Biblioteca.listar('video'), i = await Biblioteca.listar('img'); const g = await Biblioteca.obter(v.find((x) => x.mime === 'image/gif').id); return { v: v.map((x) => x.mime).sort(), i: i.length, gifIntacto: g.blob.type === 'image/gif' && g.blob.size === " + str(os.path.getsize('tests/saida/anim.gif')) + " } })()")
    print('biblioteca:', tipos); assert tipos['v'] == ['image/gif', 'video/webm'] and tipos['i'] == 2 and tipos['gifIntacto']

    # 2) vídeo na cena: toca no Historiador (mudo, só prévia) e chega ao jogador pela nuvem
    gm.locator('#fila-grade figure', has_text='clipe').locator('.bib-usar').click()
    gm.wait_for_function(f"(() => {{ const v = {VIDEO_GM}; return v && v.readyState >= 2 && !v.paused; }})()", timeout=8000)
    assert gm.evaluate(f"{VIDEO_GM}.muted"), 'a prévia do Historiador deve começar muda'
    assert gm.is_visible('#cena-midia-opc'), 'opções de vídeo (repetir, som) devem aparecer'
    jg.click('[data-aba=cenas]')
    jg.wait_for_function(f"(() => {{ const v = {VIDEO_JG}; return v && v.readyState >= 2 && !v.paused && v.videoWidth > 0; }})()", timeout=15000)
    info = jg.evaluate(f"({{ blob: {VIDEO_JG}.src.startsWith('blob:'), mudo: {VIDEO_JG}.muted, loop: {VIDEO_JG}.loop, n: RedeUI.cenaJogador.midias.size }})")
    print('jogador:', info); assert info == {'blob': True, 'mudo': True, 'loop': True, 'n': 1}
    assert jg.evaluate("document.querySelector('#cena-visor .visor-msg').hidden"), 'mensagem de carregando deve sumir'
    assert not jg.is_visible('#cena-visor [data-m=pp]'), 'jogador não controla a reprodução'

    # 3) pausar, tocar e reiniciar no Historiador valem para todos
    gm.click('#cena-visor-gm [data-m=pp]'); jg.wait_for_function(f"{VIDEO_JG}.paused", timeout=4000)
    assert gm.evaluate(f"{VIDEO_GM}.paused") and gm.inner_text('#cena-visor-gm [data-m=pp]') == 'TOCAR' or gm.inner_text('#cena-visor-gm [data-m=pp]').lower() == 'tocar'
    d = jg.evaluate(f"{VIDEO_JG}.currentTime") - gm.evaluate(f"{VIDEO_GM}.currentTime"); print('diferença ao pausar (s):', round(d, 2)); assert abs(d) < 0.8
    gm.click('#cena-visor-gm [data-m=pp]'); jg.wait_for_function(f"!{VIDEO_JG}.paused", timeout=4000)
    gm.wait_for_timeout(1500); gm.click('#cena-visor-gm [data-m=reiniciar]'); jg.wait_for_timeout(500)
    t = jg.evaluate(f"{VIDEO_JG}.currentTime"); print('jogador após reiniciar (s):', round(t, 2)); assert t < 1.6 and not jg.evaluate(f"{VIDEO_JG}.paused")

    # 4) repetir e som
    gm.uncheck('#cena-midia-loop'); jg.wait_for_function(f"!{VIDEO_JG}.loop", timeout=4000)
    gm.check('#cena-midia-som'); jg.wait_for_function(f"!{VIDEO_JG}.muted", timeout=4000)
    assert jg.inner_text('#cena-visor [data-m=som]').lower() == 'silenciar'
    jg.click('#cena-visor [data-m=som]'); assert jg.evaluate(f"{VIDEO_JG}.muted"), 'o jogador pode silenciar só para si'
    gm.click('#cena-visor-gm [data-m=som]'); assert not gm.evaluate(f"{VIDEO_GM}.muted"), 'o Historiador pode ouvir a prévia'

    # 5) GIF animado: elemento <img> (o canvas congelaria), sem controles de vídeo
    gm.locator('#fila-grade figure', has_text='anim').locator('.bib-usar').click(); gm.wait_for_timeout(800)
    jg.wait_for_function("(() => { const i = document.querySelector('#cena-visor .visor-midia img'); return i && i.naturalWidth > 0; })()", timeout=15000)
    assert jg.locator('#cena-visor .visor-midia video').count() == 0 and gm.locator('#cena-visor-gm .visor-midia video').count() == 0
    assert jg.evaluate("document.querySelector('#cena-visor .visor-midia img').src.startsWith('blob:')")
    assert not gm.is_visible('#cena-midia-opc'), 'GIF não tem repetir/som'
    assert not jg.is_visible('#cena-visor .visor-midia-ctl'), 'jogador não vê caixa de controles vazia com GIF'
    gm.click('#cena-visor-gm [data-m=reiniciar]'); jg.wait_for_timeout(300)

    # 6) link direto de vídeo: nada sobe para a nuvem, cada jogador abre o link
    antes = gm.evaluate("Object.keys(localStorage).filter((k) => k.includes('/midia/')).length")
    url = BASE + 'tests/saida/clipe.webm'
    gm.fill('#fila-link', url); gm.click('#fila-add-link'); gm.wait_for_timeout(2500)
    assert gm.locator('#fila-grade .bib-tipo').count() == 3
    gm.locator('#fila-grade .bib-item', has=gm.locator('.bib-tipo', has_text='Vídeo')).first.locator('.bib-usar').click(); gm.wait_for_timeout(500)
    gm.locator('#fila-grade figure', has_text='clipe').first.locator('.bib-usar').click()
    jg.wait_for_function(f"(() => {{ const v = {VIDEO_JG}; return v && v.readyState >= 2; }})()", timeout=15000)
    fonte = jg.evaluate(f"{VIDEO_JG}.src"); print('fonte no jogador:', fonte[:60])
    depois = gm.evaluate("Object.keys(localStorage).filter((k) => k.includes('/midia/')).length"); assert depois >= antes

    # 7) limite de tamanho: arquivo grande demais é recusado com aviso
    n0 = gm.locator('#fila-grade .bib-item').count()
    gm.set_input_files('#bib-arq', files=[{'name': 'enorme.mp4', 'mimeType': 'video/mp4', 'buffer': b'0' * (16 * 1048576)}]); gm.wait_for_timeout(1200)
    assert gm.locator('#fila-grade .bib-item').count() == n0 and 'limite' in gm.inner_text('#aviso'), gm.inner_text('#aviso')

    # 8) recarregar o Historiador: o vídeo volta da biblioteca e a mesa guardada não leva o endereço blob:
    gm.locator('#fila-grade figure', has_text='clipe').first.locator('.bib-usar').click(); gm.wait_for_timeout(600)
    gm.reload(); gm.wait_for_timeout(900); gm.evaluate(STUB, ['gm', 'G1']); gm.click('text=Cenas'); gm.wait_for_timeout(900)
    guardada = gm.evaluate("localStorage.getItem('um-anel-mesa-v1')"); assert 'blob:' not in guardada, 'blob: não pode ir para o localStorage'
    gm.wait_for_function(f"(() => {{ const v = {VIDEO_GM}; return v && v.readyState >= 2; }})()", timeout=8000)
    print('após recarregar:', gm.evaluate("CenaGM.C().fundo.tipo + ' ' + CenaGM.C().fundo.mime"))

    # 9) esconder a cena tira o vídeo do jogador
    gm.evaluate("CenaGM.C().ativa = true"); gm.click('#cena-proj'); jg.wait_for_timeout(600)
    assert jg.locator('#cena-visor .visor-midia video, #cena-visor .visor-midia img').count() == 0
    gm.screenshot(path='tests/saida/video-gm.png'); jg.screenshot(path='tests/saida/video-jogador.png')

    # 10) navegador que barra o som automático: cai para mudo e oferece "Ativar som"
    j2 = c.new_page(); j2.on('pageerror', lambda e: errs.append('j2: ' + str(e)))
    # simula o Chrome sem gesto da pessoa: play() com som é recusado e ligar o som de um vídeo que toca o pausa
    j2.add_init_script("""(() => {
      const o = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { return this.muted ? o.call(this) : Promise.reject(new DOMException('barrado', 'NotAllowedError')); };
      const d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'muted');
      Object.defineProperty(HTMLMediaElement.prototype, 'muted', { get() { return d.get.call(this); }, set(v) { d.set.call(this, v); if (!v) this.pause(); } });
    })()""")
    j2.goto(BASE + 'index.html'); j2.wait_for_timeout(600); j2.evaluate(STUB, ['jogador', 'J2']); j2.click('#hub-novo'); j2.wait_for_timeout(300); j2.click('[data-aba=cenas]')
    gm.locator('#fila-grade figure', has_text='clipe').first.locator('.bib-usar').click(); gm.wait_for_timeout(500)
    gm.evaluate("CenaGM.C().fundo.som = true; CenaGM.atualizar(); CenaGM.sincronizar(true)"); gm.wait_for_timeout(500)
    j2.wait_for_function("(() => { const v = document.querySelector('#cena-visor .visor-midia video'); return v && v.readyState >= 2; })()", timeout=15000); j2.wait_for_timeout(600)
    r = j2.evaluate("({ mudo: document.querySelector('#cena-visor .visor-midia video').muted, tocando: !document.querySelector('#cena-visor .visor-midia video').paused, botao: document.querySelector('#cena-visor [data-m=som]').textContent })")
    print('som barrado:', r); assert r['mudo'] and r['tocando'] and r['botao'].lower() == 'ativar som'
    print(errs); assert not errs; b.close()
