// Il Dropbox finto delle prove della sincronizzazione: nessuna prova fa richieste vere. Risponde come il servizio per ciò che l'app usa:
// permesso con PKCE, gettoni che scadono, revisioni, scritture condizionate, caricamento a pezzi, elenco a pagine, limiti e guasti.
import { createHash } from 'node:crypto';

export const CHIAVE_PROVA = 'chiavediprova';

// dropboxFinto() -> { fetch, permetti, file, ... }
//   fetch(indirizzo, opzioni)    al posto di quella vera, in node;  rispondi({ indirizzo, intestazioni, corpo }) per una pagina guidata
//   permetti(indirizzo)          chi usa l'app dà il permesso: dà l'indirizzo a cui Dropbox riporta, con il codice. rifiuta(indirizzo): lo nega
//   file                         Map percorso -> { percorso, rev, dati, quando };   json(percorso), nomi(cartella)
//   partite                      le richieste arrivate: { rotta, argomento, peso }
//   ora                          l'orologio di Dropbox, in millisecondi;   scadono(): i gettoni di accesso non valgono più;   revoca()
//   guasti.push(...)             { rotta: /upload/, volte: 1, ... } e uno fra:
//     rete: true                   la richiesta non arriva               dopo: true      arriva e viene eseguita, ma la risposta si perde
//     stato, corpo, intestazioni   risponde questo                       fai: async () => ...   prima di rispondere succede qualcosa
export function dropboxFinto() {
  const f = { file: new Map(), partite: [], guasti: [], ora: Date.parse('2026-12-31T10:00:00Z'), pagina: 3, peso: Infinity };
  const codici = new Map(), rinnovi = new Set(), accessi = new Set(), sessioni = new Map(), elenchi = new Map();
  let n = 0;
  const sha = testo => createHash('sha256').update(testo).digest('base64url'), nuovo = p => p + (++n), revisione = () => '5f' + (++n).toString(16).padStart(9, '0');
  const meta = v => ({ '.tag': 'file', name: v.percorso.split('/').pop(), path_lower: v.percorso.toLowerCase(), path_display: v.percorso, rev: v.rev, size: v.dati.length, server_modified: new Date(v.quando).toISOString().replace(/\.\d+/, '') });
  const dai = (corpo, stato = 200, intestazioni = {}) => ({ stato, intestazioni: { 'content-type': 'application/json', ...intestazioni }, corpo: Buffer.isBuffer(corpo) ? corpo : Buffer.from(typeof corpo === 'string' ? corpo : JSON.stringify(corpo)) });
  const no = (sommario, altro = {}) => dai({ error_summary: sommario + '/..', error: altro }, 409);
  const scrivi = (c, dati) => {
    const k = c.path.toLowerCase(), v = f.file.get(k), modo = typeof c.mode === 'string' ? c.mode : c.mode['.tag'];
    if (!/^(\/[^/\\]+)+$/.test(c.path)) return dai('path malformato', 400);
    if (modo === 'add' ? v : !v || v.rev !== c.mode.update) return no('path/conflict/file');
    if ([...f.file.values()].reduce((s, x) => s + x.dati.length, 0) + dati.length > f.peso) return no('path/insufficient_space');
    f.file.set(k, { percorso: c.path, rev: revisione(), dati, quando: f.ora });
    return dai(meta(f.file.get(k)));
  };
  f.metti = (percorso, contenuto) => { f.file.set(percorso.toLowerCase(), { percorso, rev: revisione(), dati: Buffer.from(typeof contenuto === 'string' ? contenuto : JSON.stringify(contenuto)), quando: f.ora }); return f.file.get(percorso.toLowerCase()).rev; };
  f.json = percorso => JSON.parse(f.file.get(percorso).dati.toString());
  f.nomi = cartella => [...f.file.keys()].filter(k => k.startsWith('/' + cartella + '/')).sort();
  f.disegni = () => f.nomi('disegni').map(k => f.json(k));
  f.scadono = () => accessi.clear();
  f.revoca = () => { accessi.clear(); rinnovi.clear(); };

  f.permetti = indirizzo => {
    const u = new URL(indirizzo), q = u.searchParams;
    if (u.origin + u.pathname !== 'https://www.dropbox.com/oauth2/authorize') throw new Error('pagina del permesso sbagliata: ' + indirizzo);
    for (const [k, v] of [['client_id', CHIAVE_PROVA], ['response_type', 'code'], ['code_challenge_method', 'S256'], ['token_access_type', 'offline']]) if (q.get(k) !== v) throw new Error('permesso: ' + k + ' = ' + q.get(k));
    const codice = nuovo('codice');
    codici.set(codice, { prova: q.get('code_challenge'), ritorno: q.get('redirect_uri') });
    return q.get('redirect_uri') + '?' + new URLSearchParams({ code: codice, state: q.get('state') });
  };
  f.rifiuta = indirizzo => { const q = new URL(indirizzo).searchParams; return q.get('redirect_uri') + '?' + new URLSearchParams({ error: 'access_denied', error_description: 'no', state: q.get('state') }); };

  function esegui(rotta, h, corpo, argomento) {
    if (rotta === '/oauth2/token') {
      const q = new URLSearchParams(corpo.toString());
      if (q.has('client_secret') || q.get('client_id') !== CHIAVE_PROVA) return dai({ error: 'invalid_client' }, 401);
      if (q.get('grant_type') === 'authorization_code') {
        const c = codici.get(q.get('code'));
        codici.delete(q.get('code'));
        if (!c || c.ritorno !== q.get('redirect_uri') || sha(q.get('code_verifier')) !== c.prova) return dai({ error: 'invalid_grant' }, 400);
        const accesso = nuovo('accesso'), rinnovo = nuovo('rinnovo');
        accessi.add(accesso); rinnovi.add(rinnovo);
        return dai({ access_token: accesso, refresh_token: rinnovo, expires_in: 14400, account_id: 'dbid:prova', token_type: 'bearer' });
      }
      if (!rinnovi.has(q.get('refresh_token'))) return dai({ error: 'invalid_grant' }, 400);
      const accesso = nuovo('accesso');
      accessi.add(accesso);
      return dai({ access_token: accesso, expires_in: 14400, token_type: 'bearer' });
    }
    if (!accessi.has((h.authorization || '').replace('Bearer ', ''))) return dai({ error_summary: 'expired_access_token/', error: { '.tag': 'expired_access_token' } }, 401);
    const a = argomento;
    switch (rotta) {
      case '/2/users/get_current_account': return dai({ name: { display_name: 'Studio di prova' }, email: 'studio@esempio.it' });
      case '/2/auth/token/revoke': f.revoca(); return dai('');
      case '/2/files/list_folder': case '/2/files/list_folder/continue': {
        const tutti = rotta.endsWith('continue') ? elenchi.get(a.cursor) : [...f.file.values()].map(meta).concat([{ '.tag': 'folder', path_lower: '/disegni' }]), cursore = nuovo('cursore');
        elenchi.set(cursore, tutti.slice(f.pagina));
        return dai({ entries: tutti.slice(0, f.pagina), cursor: cursore, has_more: tutti.length > f.pagina });
      }
      case '/2/files/delete_v2': {
        const v = f.file.get(a.path.toLowerCase());
        if (!v) return no('path_lookup/not_found');
        if (a.parent_rev && a.parent_rev !== v.rev) return no('path_write/conflict/file');
        f.file.delete(a.path.toLowerCase());
        return dai({ metadata: meta(v) });
      }
      case '/2/files/download': {
        const v = f.file.get(a.path.toLowerCase());
        return v ? dai(v.dati, 200, { 'content-type': 'application/octet-stream', 'dropbox-api-result': JSON.stringify(meta(v)) }) : no('path/not_found');
      }
      case '/2/files/upload': return scrivi(a, corpo);
      case '/2/files/upload_session/start': { const id = nuovo('sessione'); sessioni.set(id, corpo); return dai({ session_id: id }); }
      case '/2/files/upload_session/append_v2': case '/2/files/upload_session/finish': {
        const fine = rotta.endsWith('finish'), s = sessioni.get(a.cursor.session_id);
        if (!s) return no(fine ? 'lookup_failed/not_found' : 'not_found');
        const posto = { '.tag': 'incorrect_offset', correct_offset: s.length };
        if (s.length !== a.cursor.offset) return no((fine ? 'lookup_failed/' : '') + 'incorrect_offset', fine ? { '.tag': 'lookup_failed', lookup_failed: posto } : posto);
        const tutto = Buffer.concat([s, corpo]);
        if (!fine) { sessioni.set(a.cursor.session_id, tutto); return dai(''); }
        sessioni.delete(a.cursor.session_id);
        return scrivi(a.commit, tutto);
      }
    }
    return dai({ error_summary: 'rotta sconosciuta ' + rotta }, 400);
  }
  // rispondi(...) -> { stato, intestazioni, corpo }, oppure 'rete' se la richiesta non deve arrivare
  f.rispondi = async ({ indirizzo, intestazioni, corpo }) => {
    const u = new URL(indirizzo), rotta = u.pathname, h = Object.fromEntries(Object.entries(intestazioni).map(([k, v]) => [k.toLowerCase(), v]));
    const contenuti = /\/files\/(upload|download)/.test(rotta);
    if (u.origin !== (contenuti ? 'https://content.dropboxapi.com' : 'https://api.dropboxapi.com')) throw new Error('indirizzo sbagliato: ' + indirizzo);
    if (/[^\x20-\x7e]/.test(h['dropbox-api-arg'] || '')) throw new Error('intestazione con caratteri fuori dall\'ASCII');
    const argomento = contenuti ? JSON.parse(h['dropbox-api-arg']) : /json/.test(h['content-type'] || '') ? JSON.parse(corpo.toString()) : null;
    f.partite.push({ rotta, argomento, peso: corpo.length });
    const g = f.guasti.find(g => g.rotta.test(rotta + ' ' + JSON.stringify(argomento)));
    if (g) {
      if (g.volte !== undefined && --g.volte <= 0) f.guasti.splice(f.guasti.indexOf(g), 1);
      if (g.fai) await g.fai();
      if (g.rete) return 'rete';
      if (g.dopo) { esegui(rotta, h, corpo, argomento); return 'rete'; }
      if (g.stato) return dai(g.corpo || {}, g.stato, g.intestazioni);
    }
    return esegui(rotta, h, corpo, argomento);
  };
  f.fetch = async (indirizzo, opzioni = {}) => {
    const b = opzioni.body, corpo = b === undefined ? Buffer.alloc(0) : typeof b === 'string' ? Buffer.from(b) : Buffer.from(await b.arrayBuffer());
    const r = await f.rispondi({ indirizzo: String(indirizzo), intestazioni: opzioni.headers || {}, corpo });
    if (r === 'rete') throw new TypeError('Failed to fetch');
    return new Response(r.corpo, { status: r.stato, headers: r.intestazioni });
  };
  return f;
}
