// ============ Ataques dos jogadores pelo token: o Historiador autoriza, o dano e os ferimentos são aplicados ============
// Fluxo: jogador escolhe o token adversário e a arma > cartão de autorização aqui > jogador rola com a ficha dele
// > chega o resultado > Resistência do adversário diminui e, num Golpe Perfurante, o adversário faz a Proteção.
(() => {
  if (!window.RedeUI || !window.Rede) return;
  const fila = document.createElement('div'); fila.id = 'ataque-fila'; fila.className = 'ataque-fila'; fila.setAttribute('aria-live', 'polite'); document.body.appendChild(fila);
  const pend = new Map(); // rid -> { de, d, adv, tok }
  const base = (adv) => (typeof ADVERSARIOS !== 'undefined' ? ADVERSARIOS : []).concat(mesa.custom || []).find((x) => x.id === adv.baseId) || {};
  const advDoToken = (tokenId) => { const t = CenaGM.C().tokens.find((x) => x.id === tokenId); return t && t.tp === 'a' ? [t, mesa.advs.find((a) => a.id === t.ref)] : [null, null]; };
  const d6 = () => 1 + Math.floor(Math.random() * 6);
  const nega = (de, rid, motivo) => Rede.enviar('ataque-negado', { rid, motivo }, de);

  function pintar() {
    fila.innerHTML = [...pend.entries()].map(([rid, p]) => `<div class="atq-card" data-rid="${rid}" role="alertdialog" aria-label="Pedido de ataque"><p><b>${esc(p.d.heroi)}</b> quer atacar <b>${esc(p.adv.nome)}</b> com <b>${esc(p.d.arma)}</b>.</p><small>Resistência ${p.adv.res}/${p.adv.resMax} · Bloqueio +${p.bloqueio}</small><small class="atq-lembrete">Se for Golpe Perfurante, ele faz a Proteção sozinho. ${(window.Saber ? Saber.btn : () => '')('perfurante')} ${(window.Saber ? Saber.btn : () => '')('ferimento')}</small><div class="atq-acoes"><button type="button" data-atqgm="ok">Autorizar</button><button type="button" class="sec" data-atqgm="nao">Negar</button></div></div>`).join('');
  }
  RedeUI.on('ataque-pedir', (env) => {
    const d = env.d || {}; if (!d.rid) return; const [tok, adv] = advDoToken(d.tokenId);
    if (!adv || adv.res <= 0) return nega(env.de, d.rid, 'Esse adversário não pode ser atacado agora.');
    // postura: Retaguarda só ataca à distância; as três posições corpo a corpo não usam armas à distância (só durante o combate)
    const heroi = Object.values(mesa.herois).find((h) => String(h.nome).trim() === String(d.heroi || '').trim());
    if (heroi && mesa.combate && mesa.combate.ativo && heroi.postura) {
      if (heroi.postura === 'retag' && !d.dist) return nega(env.de, d.rid, 'Na Retaguarda só se ataca com armas à distância.');
      if (heroi.postura !== 'retag' && d.dist) return nega(env.de, d.rid, 'Em posição corpo a corpo não se ataca com arma à distância: só da Retaguarda.');
    }
    const b = base(adv); pend.set(d.rid, { de: env.de, d, adv, tok, bloqueio: Number(b.bloqueio) || 0 }); pintar();
    RedeUI.aviso(`${d.heroi} pede para atacar ${adv.nome}.`);
  });
  RedeUI.on('ataque-cancelar', (env) => { const rid = env.d && env.d.rid; if (pend.delete(rid)) pintar(); });
  fila.addEventListener('click', (e) => {
    const b = e.target.closest('[data-atqgm]'), card = e.target.closest('[data-rid]'); if (!b || !card) return; const rid = card.dataset.rid, p = pend.get(rid); if (!p) return;
    pend.delete(rid); pintar();
    if (b.dataset.atqgm === 'ok') { p.autorizado = true; ativos.set(rid, p); Rede.enviar('ataque-ok', { rid, bloqueio: p.bloqueio }, p.de); } else nega(p.de, rid, 'O Historiador não autorizou este ataque.');
  });
  const ativos = new Map(); // autorizados, esperando o resultado da rolagem

  RedeUI.on('ataque-resultado', (env) => {
    const r = env.d || {}, p = ativos.get(r.rid); if (!p) return; ativos.delete(r.rid);
    const adv = mesa.advs.find((a) => a.id === p.adv.id); if (!adv) return; let txt;
    if (!r.ok) txt = `${r.heroi} errou o ataque a ${adv.nome} (${r.arma}).`;
    else {
      const dano = (Number(r.dano) || 0) + (Number(r.icones) || 0) * (Number(r.pesado) || 0), rating = parseInt(r.ferim, 10);
      const inv = adv.tipo === 'odio', g = aplicarGolpe(adv, dano, isNaN(rating) ? 0 : rating, !!r.perf && !isNaN(rating) && adv.res - dano > 0, inv, null);
      txt = `${r.heroi} acertou ${adv.nome} com ${r.arma} (${r.grau}): −${g.perdeu} de Resistência${(r.icones && r.pesado) ? ` (Golpe Pesado +${r.icones * r.pesado})` : ''}.`;
      if (g.protecao) txt += g.protecao.ok ? ` Golpe Perfurante: a Proteção de ${adv.nome} (${g.protecao.total} contra ${g.protecao.fer}) resiste.` : ` Golpe Perfurante: a Proteção de ${adv.nome} (${g.protecao.total} contra ${g.protecao.fer}) falha. Ferimento ${adv.feridas}/${adv.poder}.`;
      else if (r.perf && isNaN(rating)) txt += ' Golpe Perfurante, mas a arma não tem valor de Ferimento.';
      if (g.fora) txt += ` ${adv.nome} está fora de combate.`;
      const heroi = Object.values(mesa.herois).find((h) => String(h.nome).trim() === String(r.heroi || '').trim());
      if (Number(r.defender) > 0 && heroi) { heroi.bloqExtra = Math.max(heroi.bloqExtra || 0, Number(r.defender)); addEfeito(heroi, 'defender', { nome: `Defender (Bloqueio +${heroi.bloqExtra})`, texto: `seu Bloqueio sobe +${heroi.bloqExtra} até o fim da rodada.` }); txt += ` ${r.heroi} usa Defender: Bloqueio +${r.defender} até o fim da rodada.`; }
      if (r.pancada && !g.fora) { if (Number(r.forca) > Number(adv.nivel)) { adv.penDado = 1; txt += ` Pancada de Escudo: ${adv.nome} perde 1 dado até o fim da rodada.`; } else txt += ` Pancada de Escudo sem efeito: FORÇA ${r.forca} não supera o nível ${adv.nivel} de ${adv.nome}.`; }
    }
    registrar(txt); render(); CenaGM.sincronizar(true); RedeUI.aviso(txt); Rede.enviar('ataque-aplicado', { texto: txt });
  });
  Rede.on('estado', () => { if (!Rede.conectado()) { pend.clear(); ativos.clear(); pintar(); } });
})();
