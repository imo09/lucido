// Il servizio finto delle prove dell'assistente: nessuna prova fa richieste vere. La stessa funzione gira in node (al posto di fetch)
// e, incollata nella pagina, in un browser. Risponde con la fila di eventi del servizio vero, spezzata in punti scomodi apposta.

// servizioFinto() -> { fetch, partite, risposte, testo, uso, messaggio }
//   risposte.push(...)        che cosa rispondere alle prossime richieste, in ordine:
//     { messaggio }             il messaggio, a pezzi (text/event-stream)
//     { intero: messaggio }     il messaggio tutto insieme, come JSON
//     { stato: 401, corpo }     un errore HTTP
//     { tronco: messaggio }     il flusso che si chiude prima della fine
//     { guasto: { type } }      un evento di errore a flusso già partito
//     'rete'                    la richiesta che non parte        'mai'   la richiesta che non torna finché non viene interrotta
//   partite                   le richieste arrivate: { indirizzo, intestazioni, corpo }
//   testo('...'), uso('disegna_linea', { ... }), pensiero('...')     blocchi;     messaggio([blocchi], 'end_turn', { input_tokens, output_tokens })
export function servizioFinto() {
  const f = { partite: [], risposte: [], n: 0 };
  f.testo = text => ({ type: 'text', text });
  f.uso = (name, input, id) => ({ type: 'tool_use', id: id || 'toolu_' + (++f.n), name, input });
  f.pensiero = thinking => ({ type: 'thinking', thinking, signature: 'firma-' + thinking.length });
  f.messaggio = (content, stop_reason = content.some(b => b.type === 'tool_use') ? 'tool_use' : 'end_turn', usage = { input_tokens: 1000, output_tokens: 200 }) =>
    ({ id: 'msg_' + (++f.n), type: 'message', role: 'assistant', model: 'finto', content, stop_reason, stop_sequence: null, usage });
  const eventi = (m, fino) => {
    const righe = [], ev = dato => righe.push('event: ' + dato.type + '\ndata: ' + JSON.stringify(dato) + '\n\n'), meta = Math.ceil;
    ev({ type: 'message_start', message: { ...m, content: [], stop_reason: null, usage: { ...m.usage, output_tokens: 1 } } });
    m.content.forEach((b, index) => {
      if (b.type === 'text') { ev({ type: 'content_block_start', index, content_block: { type: 'text', text: '' } }); for (const pezzo of [b.text.slice(0, meta(b.text.length / 2)), b.text.slice(meta(b.text.length / 2))]) ev({ type: 'content_block_delta', index, delta: { type: 'text_delta', text: pezzo } }); }
      else if (b.type === 'tool_use') {
        const grezzo = b.grezzo !== undefined ? b.grezzo : JSON.stringify(b.input), terzo = meta(grezzo.length / 3);
        ev({ type: 'content_block_start', index, content_block: { type: 'tool_use', id: b.id, name: b.name, input: {} } });
        for (const pezzo of [grezzo.slice(0, terzo), grezzo.slice(terzo, 2 * terzo), grezzo.slice(2 * terzo)]) ev({ type: 'content_block_delta', index, delta: { type: 'input_json_delta', partial_json: pezzo } });
      } else if (b.type === 'thinking') { ev({ type: 'content_block_start', index, content_block: { type: 'thinking', thinking: '', signature: '' } }); ev({ type: 'content_block_delta', index, delta: { type: 'thinking_delta', thinking: b.thinking } }); ev({ type: 'content_block_delta', index, delta: { type: 'signature_delta', signature: b.signature } }); }
      else ev({ type: 'content_block_start', index, content_block: b });
      ev({ type: 'content_block_stop', index });
    });
    if (fino === 'tronco') return righe.join('');
    if (fino) ev({ type: 'error', error: fino });
    else { ev({ type: 'message_delta', delta: { stop_reason: m.stop_reason, stop_sequence: null }, usage: { output_tokens: m.usage.output_tokens } }); ev({ type: 'message_stop' }); }
    return 'event: ping\ndata: {"type": "ping"}\n\n' + righe.join('');
  };
  const flusso = testo => {
    const byte = new TextEncoder().encode(testo), pezzi = [];
    for (let i = 0; i < byte.length; i += 97) pezzi.push(byte.slice(i, i + 97));   // 97 byte: gli eventi e le lettere accentate finiscono spezzati
    return new Response(new ReadableStream({ start(c) { for (const p of pezzi) c.enqueue(p); c.close(); } }), { status: 200, headers: { 'content-type': 'text/event-stream' } });
  };
  f.fetch = (indirizzo, opzioni) => {
    f.partite.push({ indirizzo: String(indirizzo), intestazioni: { ...opzioni.headers }, corpo: JSON.parse(opzioni.body) });
    const r = f.risposte.shift();
    if (r === undefined) return Promise.reject(new Error('il servizio finto non ha più risposte pronte'));
    if (r === 'rete') return Promise.reject(new TypeError('Failed to fetch'));
    if (r === 'mai') return new Promise((_, no) => { const via = () => no(new DOMException('interrotta', 'AbortError')); if (opzioni.signal.aborted) via(); else opzioni.signal.addEventListener('abort', via); });
    if (r.stato) return Promise.resolve(new Response(JSON.stringify(r.corpo || {}), { status: r.stato, headers: { 'content-type': 'application/json' } }));
    if (r.intero) return Promise.resolve(new Response(JSON.stringify(r.intero), { status: 200, headers: { 'content-type': 'application/json' } }));
    if (r.tronco) return Promise.resolve(flusso(eventi(r.tronco, 'tronco')));
    if (r.guasto) return Promise.resolve(flusso(eventi(f.messaggio([f.testo('a metà')]), r.guasto)));
    return Promise.resolve(flusso(eventi(r.messaggio)));
  };
  return f;
}
