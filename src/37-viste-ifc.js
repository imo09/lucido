// VISTE, QUARTA PARTE: l'edificio in un file IFC4 (ISO 16739), per passarlo a un altro programma. Motore, senza pagina: si prova con node
// (prove/viste.test.mjs). Contratti, O5. Piani, muri con le loro aperture, porte, finestre, solai, tetti, travi, pilastri, scale e vani,
// ognuno con il suo solido, le misure e, se ha una tipologia, i suoi strati. Misure in metri.

const IFC_TIPI = { muro: 'IFCWALL', solaio: 'IFCSLAB', tetto: 'IFCROOF', pilastro: 'IFCCOLUMN', trave: 'IFCBEAM', porta: 'IFCDOOR', finestra: 'IFCWINDOW', scala: 'IFCSTAIR', rampa: 'IFCRAMP' };
const IFC_CIFRE = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
// ifcId(testo) -> l'identificativo di 22 caratteri, sempre lo stesso per lo stesso testo: rifare il file non cambia i nomi degli elementi
function ifcId(testo) {
  let h = [1779033703, 3144134277, 1013904242, 2773480762];
  const k = [597399067, 2869860233, 951274213, 2716044179];
  for (let i = 0; i < testo.length; i++) { const c = testo.charCodeAt(i); h = h.map((x, j) => h[(j + 1) % 4] ^ Math.imul(x ^ c, k[j])); }
  h = h.map((x, j) => Math.imul(h[(j + 2) % 4] ^ (x >>> 18), k[j])).map((x, j, v) => (x ^ v[(j + 1) % 4] ^ (v[(j + 3) % 4] >>> 9)) >>> 0);
  let n = h.reduce((t, x) => t * 4294967296n + BigInt(x), 0n), fuori = '';
  for (let i = 0; i < 22; i++) { fuori = IFC_CIFRE[Number(n % 64n)] + fuori; n /= 64n; }
  return fuori;
}
const ifcTesto = s => "'" + String(s).replace(/[\\']/g, c => c + c).replace(/[^\x20-\x7e]+/g, c => '\\X2\\' + Array.from({ length: c.length }, (_, i) => c.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0')).join('') + '\\X0\\') + "'";
const ifcNumero = x => { const n = Math.round(x * 1e6) / 1e6 || 0, t = n.toString(); return /e/.test(t) ? n.toFixed(6) : t.includes('.') ? t : t + '.'; };

function vstIfc(doc) {
  const quadro = mdlQuadro(doc), righe = [], detto = new Map();
  if (!vstSolidi(doc).corpi.length) throw erroreUtente('Nel disegno non c\'è ancora un edificio da esportare: servono almeno dei muri', 'vuoto');
  // scrivi('IFCWALL', ...) -> '#12'. Gli argomenti sono già testo IFC: '$' vuol dire nessun valore
  const scrivi = (tipo, ...v) => { righe.push('#' + (righe.length + 1) + '=' + tipo + '(' + v.join(',') + ');'); return '#' + righe.length; };
  const una = (tipo, ...v) => { const k = tipo + v.join(); if (!detto.has(k)) detto.set(k, scrivi(tipo, ...v)); return detto.get(k); };   // punti e direzioni uguali si scrivono una volta
  const gruppo = v => '(' + v.join(',') + ')', punto = p => una('IFCCARTESIANPOINT', gruppo(p.map(ifcNumero))), verso = p => una('IFCDIRECTION', gruppo(p.map(ifcNumero))), id = k => ifcTesto(ifcId(doc.id + '/' + k));
  const assi = p => una('IFCAXIS2PLACEMENT3D', punto(p), '$', '$'), posto = (dentro, p) => scrivi('IFCLOCALPLACEMENT', dentro || '$', assi(p)), lega = (tipo, k, ...v) => scrivi(tipo, id(k), '$', '$', '$', ...v);
  const contesto = scrivi('IFCGEOMETRICREPRESENTATIONCONTEXT', '$', "'Model'", '3', '1.E-05', assi([0, 0, 0]), '$'), corpo = scrivi('IFCGEOMETRICREPRESENTATIONSUBCONTEXT', "'Body'", "'Model'", '*', '*', '*', '*', contesto, '$', '.MODEL_VIEW.', '$');
  const unita = scrivi('IFCUNITASSIGNMENT', gruppo([['LENGTHUNIT', 'METRE'], ['AREAUNIT', 'SQUARE_METRE'], ['VOLUMEUNIT', 'CUBIC_METRE'], ['PLANEANGLEUNIT', 'RADIAN']].map(([a, b]) => scrivi('IFCSIUNIT', '*', '.' + a + '.', '$', '.' + b + '.'))));
  const progetto = scrivi('IFCPROJECT', id('progetto'), '$', ifcTesto(doc.nome), '$', '$', '$', '$', gruppo([contesto]), unita), dove0 = posto(null, [0, 0, 0]);
  const area = scrivi('IFCSITE', id('area'), '$', "'Area'", '$', '$', dove0, '$', '$', '.ELEMENT.', '$', '$', '$', '$', '$'), doveE = posto(dove0, [0, 0, 0]), edificio = scrivi('IFCBUILDING', id('edificio'), '$', ifcTesto(doc.nome), '$', '$', doveE, '$', '$', '.ELEMENT.', '$', '$', '$');
  lega('IFCRELAGGREGATES', 'r-progetto', progetto, gruppo([area])); lega('IFCRELAGGREGATES', 'r-area', area, gruppo([edificio]));
  // solidi
  const forma = (tipo, pezzi) => scrivi('IFCPRODUCTDEFINITIONSHAPE', '$', '$', gruppo([scrivi('IFCSHAPEREPRESENTATION', corpo, "'Body'", "'" + tipo + "'", gruppo(pezzi))]));
  const brep = (celle, O) => forma('Brep', celle.map(c => scrivi('IFCFACETEDBREP', scrivi('IFCCLOSEDSHELL', gruppo(c.facce.map(f => scrivi('IFCFACE', gruppo([scrivi('IFCFACEOUTERBOUND', scrivi('IFCPOLYLOOP', gruppo(f.punti.map(p => punto(v3Meno(p, O))))), '.T.')]))))))));
  const giro = P => scrivi('IFCPOLYLINE', gruppo([...P, P[0]].map(p => una('IFCCARTESIANPOINT', gruppo(p.map(ifcNumero)))))), estruso = (P, fori, O, z0, z1) => forma('SweptSolid', [scrivi('IFCEXTRUDEDAREASOLID', fori.length ? scrivi('IFCARBITRARYPROFILEDEFWITHVOIDS', '.AREA.', '$', giro(P.map(p => pMeno(p, O))), gruppo(fori.map(f => giro(f.map(p => pMeno(p, O)))))) : scrivi('IFCARBITRARYCLOSEDPROFILEDEF', '.AREA.', '$', giro(P.map(p => pMeno(p, O)))), assi([0, 0, z0]), verso([0, 0, 1]), ifcNumero(z1 - z0))]);
  // dati: un gruppo di proprietà per elemento, e gli strati della tipologia
  const dati = (o, cosa, voci) => { const v = Object.entries(voci).filter(([, x]) => x !== undefined && x !== ''); if (v.length) lega('IFCRELDEFINESBYPROPERTIES', 'r-dati-' + o.id, gruppo([cosa]), scrivi('IFCPROPERTYSET', id('dati-' + o.id), '$', ifcTesto('{{NOME}}'), '$', gruppo(v.map(([k, x]) => scrivi('IFCPROPERTYSINGLEVALUE', ifcTesto(k), '$', typeof x === 'number' ? 'IFCREAL(' + ifcNumero(x) + ')' : 'IFCLABEL(' + ifcTesto(x) + ')', '$'))))); };
  const strati = new Map(), elementi = { piani: [] };
  for (const { piano, oggetti } of quadro.piani) {
    const O3 = [...piano.origine, piano.quota], O = piano.origine, x = vstContesto(doc, piano, oggetti), k = piano.id || 'pt', dove = posto(doveE, [0, 0, piano.quota]), suoi = [];
    const livello = scrivi('IFCBUILDINGSTOREY', id('piano-' + k), '$', ifcTesto(piano.codice), '$', '$', dove, '$', ifcTesto(piano.titolo || piano.codice), '.ELEMENT.', ifcNumero(piano.quota));
    elementi.piani.push(livello);
    const fatti = new Map(), qui = () => scrivi('IFCLOCALPLACEMENT', dove, assi([0, 0, 0]));
    for (const o of oggetti) {
      const b = o.tipo === 'inserimento' && arrHaForma(doc, o) && arrSiVede(doc, o) ? libDi(doc, o.blocco) : null, arredo = b && arrIfc(b), tipo = arredo ? arredo[0] : IFC_TIPI[o.tipo], z = arredo ? { presunte: (arrAlta(b) || {}).tipica && !arrSua(b, o) ? ['altezza'] : [] } : tipo && mdlAlzato(doc, o, piano);
      if (!tipo || (o.tipo === 'scala' && o.piano === 'arrivo')) continue;
      const celle = o.tipo === 'muro' ? vstMuro(o, x, true)[0]?.celle || [] : o.tipo === 'solaio' ? [] : VST_FORME[o.tipo](o, x).flatMap(c => c.celle).filter(Boolean);
      if (!celle.length && o.tipo !== 'solaio') continue;
      const t = tplDi(doc, o.tipologia), nome = ifcTesto((t ? t.codice + ' ' : '') + (arredo ? b.titolo || b.nome : TIPI[o.tipo].titolo || o.tipo)), figura = o.tipo === 'solaio' ? estruso(o.contorno, (o.fori || []).map(f => f.punti), O, z.da, z.a) : brep(celle, O3);
      const testa = [id(o.id), '$', nome, '$', '$', qui(), figura, ifcTesto(o.id)], apertura = arredo ? ['.' + arredo[1] + '.'] : EDIL_APERTURE.includes(o.tipo) ? [ifcNumero(z.a - z.da), ifcNumero(o.larghezza), '.NOTDEFINED.', '.NOTDEFINED.', '$'] : ['.' + ({ solaio: 'FLOOR', tetto: o.forma === 'falde' ? 'NOTDEFINED' : 'FLAT_ROOF' }[o.tipo] || 'NOTDEFINED') + '.'];
      const e = scrivi(tipo, ...testa, ...apertura);
      fatti.set(o.id, e); suoi.push(e);
      dati(o, e, { Tipologia: t ? t.codice + ' ' + t.titolo : '', Spessore: o.spessore, Pendenza: o.tipo === 'tetto' && o.forma === 'falde' ? o.pendenza : undefined, 'Misure presunte, da confermare': z.presunte.join(', ') });
      if (t && t.strati && tplDelPezzo(doc, o)) { if (!strati.has(t.id)) strati.set(t.id, { t, di: [] }); strati.get(t.id).di.push(e); }
    }
    // i vuoti nei muri, e ciò che li riempie
    for (const o of oggetti) {
      const muro = EDIL_APERTURE.includes(o.tipo) && fatti.get(o.muro), { muro: m } = muro ? edilOspite(doc, o) : {}, v = m && edilVano(o, m), z = v && mdlAlzato(doc, o, piano);
      if (!v) continue;
      const n = m.curva ? 8 : 1, s = Array.from({ length: n + 1 }, (_, i) => v.s0 + (v.s1 - v.s0) * i / n), P = [...s.map(q => edilPunto(m, q, m.lo)), ...s.reverse().map(q => edilPunto(m, q, m.hi))];
      const vuoto = scrivi('IFCOPENINGELEMENT', id('vuoto-' + o.id), '$', "'Vuoto'", '$', '$', qui(), estruso(P, [], O, z.da, z.a), ifcTesto(o.id), '.OPENING.');
      lega('IFCRELVOIDSELEMENT', 'r-vuoto-' + o.id, muro, vuoto);
      if (fatti.has(o.id)) lega('IFCRELFILLSELEMENT', 'r-pieno-' + o.id, vuoto, fatti.get(o.id));
    }
    const vani = oggetti.filter(o => o.tipo === 'vano').flatMap(o => {
      const v = mdlVanoDi(doc, o);
      if (!v) return [];
      const e = scrivi('IFCSPACE', id(o.id), '$', ifcTesto(o.codice || o.nome), '$', '$', qui(), estruso(v.contorno, [], O, 0, piano.altezza), ifcTesto(o.nome), '.ELEMENT.', '.SPACE.', '$');
      lega('IFCRELDEFINESBYPROPERTIES', 'r-misure-' + o.id, gruppo([e]), scrivi('IFCELEMENTQUANTITY', id('misure-' + o.id), '$', "'Qto_SpaceBaseQuantities'", '$', '$', gruppo([scrivi('IFCQUANTITYAREA', "'NetFloorArea'", '$', '$', ifcNumero(v.area), '$'), scrivi('IFCQUANTITYLENGTH', "'Height'", '$', '$', ifcNumero(piano.altezza), '$')])));
      return [e];
    });
    if (suoi.length) lega('IFCRELCONTAINEDINSPATIALSTRUCTURE', 'r-piano-' + k, gruppo(suoi), livello);
    if (vani.length) lega('IFCRELAGGREGATES', 'r-vani-' + k, livello, gruppo(vani));
  }
  lega('IFCRELAGGREGATES', 'r-edificio', edificio, gruppo(elementi.piani));
  for (const { t, di } of strati.values()) lega('IFCRELASSOCIATESMATERIAL', 'r-strati-' + t.id, gruppo(di), scrivi('IFCMATERIALLAYERSET', gruppo(t.strati.map(s => scrivi('IFCMATERIALLAYER', una('IFCMATERIAL', ifcTesto(s.titolo || mtrDi(s.materiale).titolo), '$', '$'), ifcNumero(s.spessore), '$', '$', '$', '$', '$'))), ifcTesto(t.codice + ' ' + t.titolo), '$'));
  const quando = new Date().toISOString().slice(0, 19);
  return ['ISO-10303-21;', 'HEADER;', "FILE_DESCRIPTION(('ViewDefinition [DesignTransferView]'),'2;1');", 'FILE_NAME(' + ifcTesto(doc.nome + '.ifc') + ",'" + quando + "',(''),(''),'{{NOME}} {{VERSIONE}}','{{NOME}} {{VERSIONE}}','');", "FILE_SCHEMA(('IFC4'));", 'ENDSEC;', 'DATA;', ...righe, 'ENDSEC;', 'END-ISO-10303-21;', ''].join('\n');
}
convertitore({ nome: 'ifc', titolo: 'IFC', estensioni: ['.ifc'], mime: 'application/x-step', scrivi: async doc => vstIfc(doc) });
