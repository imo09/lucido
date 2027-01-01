// LA SKILL PER UNA CHAT: la sezione delle Impostazioni da cui si scarica. Il pacchetto lo fa la build da skill/SKILL.md (contratti, H8) e sta fra i
// file che l'app tiene in memoria: si scarica anche senza rete.
const SKL_FILE = '{{NOME}}-skill.zip';
async function sklScarica() {
  try { const r = await fetch('skill/' + SKL_FILE); if (!r.ok) throw new Error(String(r.status)); scarica(SKL_FILE, await r.blob(), 'application/zip'); avviso('Scaricata: ' + SKL_FILE); }
  catch (e) { avviso('La skill non si è scaricata: serve la rete'); }
}
sezioneImpostazioni({ id: 'skill', ordine: 55, vista: () => sezione('skill', 'Skill', 'Per una chat',
  campo('Disegnare da una chat', info('skill'), el('div.azioni', {}, el('button.btn', { type: 'button', id: 'skill-scarica', testo: 'Scarica la skill', onclick: sklScarica })))) });
