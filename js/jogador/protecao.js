// ============ Proteção contra Golpe Perfurante: quem foi atingido joga a própria Proteção (livro, p. 99) ============
// Fluxo: o Historiador aplica o golpe e pede a Proteção > aqui aparece o cartão > você rola com a sua ficha (Dado de Façanha mais os dados da armadura,
// contra o Ferimento da arma) > o resultado volta ao Historiador. Falhou: um Ferimento. No primeiro, você joga a Gravidade do Ferimento (p. 101).
(() => {
  if (!window.RedeUI || !window.Rede) return;
  const caixa = document.createElement('div'); caixa.id = 'prot-fila'; caixa.className = 'ataque-fila'; caixa.setAttribute('aria-live', 'assertive'); document.body.appendChild(caixa);
  let p = null; // { rid, de, adv, fer, desf, exaustoAntes, jaFerido, estado: 'pedido' | 'falhou' | 'fim', texto }
  const meu = () => String((typeof state !== 'undefined' && state.nome) || '').trim();
  const dadosArmadura = () => ((itemDefesa('armadura', ARMADURAS) || {}).p || 0) + ((itemDefesa('elmo', ELMOS) || {}).p || 0);
  function pintar() {
    if (!p) { caixa.innerHTML = ''; return; }
    const n = dadosArmadura(); let corpo;
    if (p.estado === 'pedido') corpo = `<p><b>Golpe Perfurante!</b> ${esc(p.adv)} acertou você. Jogue a sua <b>Proteção</b>: um Dado de Façanha mais ${n} Dado${n === 1 ? '' : 's'} de Sucesso da sua armadura, contra o Ferimento <b>${p.fer}</b> da arma.${p.desf ? ' A jogada é Desfavorecida.' : ''} ${p.exaustoAntes ? 'Você já estava Exausto: os dados de Sucesso 1, 2 e 3 valem 0.' : 'Se este ataque deixou você Exausto, isso só vale depois desta jogada.'}</p><div class="atq-acoes"><button type="button" data-prot="rolar">Rolar a Proteção</button></div>`;
    else if (p.estado === 'falhou') corpo = `<p>A Proteção falhou: você sofre um <b>Ferimento</b>. Jogue um Dado de Façanha para a tabela Gravidade do Ferimento.</p><div class="atq-acoes"><button type="button" data-prot="gravidade">Rolar a Gravidade</button></div>`;
    else corpo = `<p>${esc(p.texto)}</p><div class="atq-acoes"><button type="button" data-prot="fechar">Entendi</button></div>`;
    caixa.innerHTML = `<div class="atq-card" role="alertdialog" aria-label="Proteção contra Golpe Perfurante">${corpo}</div>`;
  }
  RedeUI.on('protecao-pedir', (env) => {
    const d = env.d || {}; if (!d.rid || String(d.heroi).trim() !== meu()) return;
    p = { rid: d.rid, de: env.de, adv: d.adv || 'O adversário', fer: Number(d.fer) || 0, desf: !!d.desf, exaustoAntes: !!d.exaustoAntes, jaFerido: !!d.jaFerido, estado: 'pedido' }; pintar();
    RedeUI.aviso('Golpe Perfurante! Jogue a sua Proteção.');
  });
  caixa.addEventListener('click', (e) => {
    const b = e.target.closest('[data-prot]'); if (!b || !p) return;
    if (b.dataset.prot === 'rolar') {
      preparar('Proteção', 'forca', dadosArmadura(), '', 'protecao'); rolCtx.exaustoForcado = p.exaustoAntes; rolCtx.protRid = p.rid;
      $('#r-na').value = p.fer; const m = $('#r-modo'); if (p.desf) m.value = m.value === 'f' ? 'n' : 'd'; // Favorecida e Desfavorecida se anulam
      abrirPainel(true);
    } else if (b.dataset.prot === 'gravidade') {
      const fac = lancar(0, 'n', false).fac, runa = fac === 11, olho = fac === 12; let t;
      if (runa) t = 'Resultado: Runa. Ferimento Moderado: nenhum dano duradouro. No final do combate você se recupera em questão de horas (o Historiador remove a marca Ferido).';
      else if (olho) t = 'Resultado: Olho. Ferimento Crítico: você está inconsciente, com Resistência 0, e agora Morrendo. Precisa de um sucesso em CURA em cerca de 1 hora.';
      else { t = `Resultado: ${fac}. Ferimento Grave: ${fac} dia${fac > 1 ? 's' : ''} para se recuperar. O valor foi anotado no espaço Ferimento da sua ficha.`; state.ferimento = `${fac} dia${fac > 1 ? 's' : ''}`; aplicar(true); salvar(); }
      Rede.enviar('ferimento-gravidade', { rid: p.rid, heroi: meu(), fac }, p.de); p.estado = 'fim'; p.texto = t; pintar();
    } else { p = null; pintar(); }
  });
  // chamado no fim da rolagem de Proteção (app.js)
  window.aoProtecaoRolada = (r) => {
    if (!p || p.estado !== 'pedido' || r.rid !== p.rid) return;
    Rede.enviar('protecao-resultado', { rid: p.rid, heroi: meu(), ok: !!r.ok, total: r.total, na: r.na, fac: r.fac, runa: !!r.runa, olho: !!r.olho }, p.de);
    if (r.ok) { p.estado = 'fim'; p.texto = 'Você resistiu ao Golpe Perfurante: nenhum Ferimento.'; }
    else if (p.jaFerido) { p.estado = 'fim'; p.texto = 'A Proteção falhou e você já estava Ferido. O segundo Ferimento deixa você inconsciente, com Resistência 0, e Morrendo: precisa de um sucesso em CURA em cerca de 1 hora. Não há teste de Gravidade.'; }
    else p.estado = 'falhou';
    pintar();
  };
  // ---- Esquivar a favor (livro, p. 98-99): uma vez por rodada, o herói reduz a perda de Resistência pela metade (para cima) e gasta a próxima ação principal recuperando a posição
  const caixaQ = document.createElement('div'); caixaQ.id = 'esq-fila'; caixaQ.className = 'ataque-fila'; caixaQ.setAttribute('aria-live', 'assertive'); document.body.appendChild(caixaQ);
  let q = null; // { rid, de, adv, perda, metade }
  function pintarQ() {
    caixaQ.innerHTML = q ? `<div class="atq-card" role="alertdialog" aria-label="Esquivar a favor"><p><b>${esc(q.adv)} acertou você</b>: perda de <b>${q.perda}</b> de Resistência. <b>Esquivar a favor</b> (uma vez por rodada) reduz a perda pela metade, arredondando para cima: <b>${q.metade}</b>. Em troca, a sua próxima ação principal será recuperar a posição de luta. O dano só é aplicado depois da sua escolha.</p><div class="atq-acoes"><button type="button" data-esq="sim">Esquivar a favor (perco ${q.metade})</button><button type="button" class="sec" data-esq="nao">Receber o golpe (perco ${q.perda})</button></div></div>` : '';
  }
  RedeUI.on('esquiva-pedir', (env) => {
    const d = env.d || {}; if (!d.rid || String(d.heroi).trim() !== meu()) return;
    q = { rid: d.rid, de: env.de, adv: d.adv || 'O adversário', perda: Number(d.perda) || 0, metade: Number(d.metade) || 0 }; pintarQ(); RedeUI.aviso('Você foi atingido: escolha se esquiva a favor.');
  });
  caixaQ.addEventListener('click', (e) => {
    const b = e.target.closest('[data-esq]'); if (!b || !q) return;
    Rede.enviar('esquiva-resposta', { rid: q.rid, heroi: meu(), esquiva: b.dataset.esq === 'sim' }, q.de); q = null; pintarQ();
  });
  Rede.on('estado', () => { if (!Rede.conectado()) { p = null; q = null; pintar(); pintarQ(); } });
})();
