// RIGA DI COMANDO E TASTIERA. La riga mostra la storia, la richiesta in corso e le sue opzioni; ciò che si scrive va alla sessione
// (25-comandi.js). Tutto ciò che si fa con il mouse si può fare da qui: è anche la via per chi guida l'app senza guardarla.
// Lo stato si legge a schermo: #invito dice comando e richiesta, #lavoro porta data-comando e data-richiesta, #coordinate il punto.

const RIGA = { passate: [], posto: 0 };   // le righe già scritte, da richiamare con le frecce

function rigaCostruisci() {
  const campo = el('input', { id: 'comando', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': 'storia',
    placeholder: 'scrivi un comando o una sigla, per esempio L, C, Z' });
  const riga = el('section', { id: 'riga', 'aria-label': 'Riga di comando' },
    el('div', { id: 'storia', role: 'log', 'aria-live': 'polite', 'aria-label': 'Storia dei comandi', tabindex: '0' }),
    el('form', { onsubmit: e => { e.preventDefault(); rigaInvia(); } },
      el('label', { id: 'invito', for: 'comando', testo: 'Comando:' }), campo, el('div', { id: 'opzioni' }), info('riga')));
  campo.addEventListener('keydown', e => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    RIGA.posto = Math.max(0, Math.min(RIGA.passate.length, RIGA.posto + (e.key === 'ArrowUp' ? -1 : 1)));
    campo.value = RIGA.passate[RIGA.posto] || '';
  });
  alla('comando', rigaAggiorna); alla('aperto', rigaAggiorna); alla('selezione', rigaAggiorna); alla('proposta', rigaAggiorna);
  return riga;
}
function rigaInvia() {
  const campo = document.getElementById('comando'), testo = campo.value;
  campo.value = '';
  if (testo.trim()) { RIGA.passate.push(testo.trim()); if (RIGA.passate.length > 100) RIGA.passate.shift(); }
  RIGA.posto = RIGA.passate.length;
  if (!testo.trim() && propostaDaTastiera('accetta')) return;
  W.sessione.riga(testo);
}
function rigaAggiorna() {
  const storia = document.getElementById('storia');
  if (!storia || !W) return;
  const s = W.sessione, attiva = s.attiva(), proposta = W.registro.proposta;
  storia.replaceChildren(...s.storia.slice(-60).map(r => el('p.' + r.tipo, { testo: (r.tipo === 'assistente' ? 'Assistente: ' : r.tipo === 'risposta' ? '  ' : '') + r.testo })));
  storia.scrollTop = storia.scrollHeight;
  document.getElementById('invito').textContent = !attiva && proposta ? 'Proposta in attesa, ' + conta(proposta.operazioni(), 'operazione', 'operazioni') + '. Invio accetta, Esc rifiuta:' : s.invito();
  document.getElementById('opzioni').replaceChildren(...(attiva && attiva.richiesta.opzioni || []).map(o => el('button.bo', { type: 'button', testo: o, onclick: () => { W.sessione.opzione(o); document.getElementById('comando').focus(); } })));
  document.getElementById('comando').placeholder = attiva || proposta ? '' : 'scrivi un comando o una sigla, per esempio L, C, Z';
  const radice = document.getElementById('lavoro');
  radice.dataset.comando = attiva ? attiva.comando.nome : '';
  radice.dataset.richiesta = attiva ? attiva.richiesta.tipo : '';
}

// propostaDaTastiera('accetta' | 'rifiuta') -> true se c'era una proposta in attesa e nessun comando in corso
function propostaDaTastiera(gesto) {
  if (!W.registro.proposta || W.sessione.attiva()) return false;
  if (gesto === 'accetta') propostaAccetta(); else propostaRifiuta();
  return true;
}

// ---------- tastiera, per tutta l'area di lavoro ----------
addEventListener('keydown', e => {
  if (!W || document.body.dataset.vista !== 'lavoro' || document.querySelector('dialog[open]')) return;
  const campo = document.getElementById('comando'), dove = e.target, inCampo = dove === campo;
  const altroCampo = !inCampo && dove instanceof Element && dove.matches('input, textarea, select, [contenteditable]');
  if (e.key === 'Escape') {
    if (menuChiudi() || infoAperta) return;
    if (inCampo && campo.value) { campo.value = ''; return; }
    if (altroCampo) return;
    if (!W.sessione.interrompi() && !propostaDaTastiera('rifiuta')) W.selezione.svuota();
    return;
  }
  if (altroCampo) return;
  const voce = SCORCIATOIE[tastiDi(e)];
  if (voce && !(inCampo && campo.value && !e.ctrlKey && !e.metaKey && !/^F\d/.test(e.key))) {
    e.preventDefault();
    if (voce.comando) avviaComando(voce.comando, 'tasto'); else voce.fai();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const suPulsante = dove instanceof Element && dove.matches('button, a, summary, [role="button"]');
  // Spazio: tenuto premuto trascina il disegno con il mouse; premuto e lasciato a riga vuota vale Invio
  if (e.key === ' ' && (!inCampo || !campo.value) && !suPulsante) {
    e.preventDefault();
    if (!e.repeat) { AREA.spazio = true; AREA.mossoConSpazio = false; }
    return;
  }
  if (e.key === 'Enter' && !inCampo && !suPulsante) { e.preventDefault(); rigaInvia(); return; }
  if (e.key === 'Delete' && !(inCampo && campo.value)) { if (W.selezione.quanti() && !W.sessione.attiva()) { e.preventDefault(); avviaComando('cancella', 'tasto'); } return; }
  // una lettera o una cifra battuta altrove finisce nella riga di comando
  if (!inCampo && !suPulsante && e.key.length === 1 && document.body.dataset.modo === 'desktop') campo.focus();
});
addEventListener('keyup', e => {
  if (e.key !== ' ' || !AREA.spazio) return;
  AREA.spazio = false;
  if (!AREA.mossoConSpazio && W && document.body.dataset.vista === 'lavoro') rigaInvia();
});
addEventListener('blur', () => { AREA.spazio = false; });

// avviaComando('linea', 'tavolozza'): il modo in cui pulsanti, menu e tasti fanno partire un comando guidato
function avviaComando(nome, fonte) {
  const partito = W.sessione.avvia(nome, { fonte });
  if (document.body.dataset.modo === 'desktop') document.getElementById('comando').focus();
  return partito;
}

scorciatoia({ tasti: 'Ctrl+Z', comando: 'annulla' });
scorciatoia({ tasti: 'Ctrl+Y', comando: 'ripeti' });
scorciatoia({ tasti: 'Ctrl+Maiusc+Z', comando: 'ripeti' });
scorciatoia({ tasti: 'Ctrl+A', titolo: 'Seleziona tutto', fai: () => W.selezione.solo(W.doc.oggetti.filter(o => lucidoUsabile(W.doc, o, false)).map(o => o.id)) });
