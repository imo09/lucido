// NODI COSTRUTTIVI, prima parte: attacchi a terra, solai, pareti. Voci del catalogo (37-libreria.js), una per variante. Motore, senza pagina.
// Lo schema viene dalla fonte citata; gli strati sono delle stratigrafie di {{NOME}} (TPL_PRONTE): il disegno è adattato, non copiato, e il nodo lo dice.
//   ogni nodo riceve i suoi ruoli già risolti: n.parete.strati, n.solaio.strati, ... Mai uno spessore scritto a mano se viene da uno strato:
//   così, quando un nodo potrà seguire gli strati scelti nel disegno, basterà passargli altre tipologie (docs/contratti.md, sezione M).
// Gli aiuti di segno sono in 37-dettagli.js.

// libNodo(nome, titolo, [largo, alto], ruoli, disegno(l, n) -> segni, altro) -> la riga del catalogo. Lo zero è dove dice il nodo, di norma il filo
// esterno della parete alla quota del pavimento finito. n[ruolo] = { strati, s (spessore in metri), id }
const libNodo = (nome, titolo, [w, h], ruoli, disegno, altro = {}) => [nome, titolo, 'nodi', w, h, 'DETTAGLI', 'dettaglio',
  l => disegno(l, Object.fromEntries(Object.entries(ruoli).map(([ruolo, id]) => { const t = tplPronta(id); if (!t) throw new Error(nome + ': manca la stratigrafia ' + id); return [ruolo, { strati: t.strati, s: tplSpessore(t), id }]; }))), { vista: 'sezione', ruoli, ...altro }];
// detAdattato([x, y], l): la scritta che dice che lo schema è adattato; da mettere sotto ogni nodo
const detAdattato = ([x, y], l) => (l > 20 ? [] : [{ tipo: 'testo', pos: [x, y], testo: 'Schema adattato', altezza: detMm(DET_TESTO, l), altezzaCarta: DET_TESTO, angolo: 0, all: 'sx' }]);

const LIB_NODI_TERRA = [
  libNodo('NODO-SOLAIO-CAPPOTTO', 'Solaio e parete con cappotto', [1.15, 1.2], { parete: 'M-CAPPOTTO-LATERIZIO', solaio: 'S-INTERPIANO-PIGNATTE' }, (l, n) => {
    const s = n.parete.s, cls = detPosti(n.parete.strati), esterni = [0, 1], dentro = cls[2].da, alto = 0.5, sotto = -0.7, fine = s + 0.7, x0 = cls[2].da;
    const posti = detPosti(n.solaio.strati), i = n.solaio.strati.findIndex(x => x.materiale === 'PIGNATTE'), su = -posti[i].da, giu = -posti[i].a;
    return [
      ...detStrati({ strati: n.parete.strati, asse: 'v', da: 0, lungo: [sotto, alto], l, salta: [2, 3] }),   // il cappotto passa davanti al solaio senza interrompersi
      ...detRett('BLOCCHI-LATERIZIO', x0, sotto, cls[2].spessore, giu - sotto), ...detRett('BLOCCHI-LATERIZIO', x0, su, cls[2].spessore, alto - su), ...detRett('CLS-ARMATO', x0, giu, cls[2].spessore, su - giu),
      ...detRett('INTONACO', cls[3].da, 0, cls[3].spessore, alto), ...detRett('INTONACO', cls[3].da, sotto, cls[3].spessore, -n.solaio.s - sotto),
      ...detStrati({ strati: n.solaio.strati, asse: 'o', da: 0, verso: -1, lungo: [s, fine], l, lunghi: { [i]: [cls[2].a, fine] } }),
      ...detTronco([0, alto], [s, alto], l), ...detTronco([0, sotto], [s, sotto], l), ...detTronco([fine, 0], [fine, -n.solaio.s], l),
      ...detNota('Isolante continuo davanti al cordolo', [cls[1].da + cls[1].spessore / 2, (su + giu) / 2], [-detMm(8, l), (su + giu) / 2], l),
      ...detNota('Cordolo in calcestruzzo armato', [(cls[2].da + cls[2].a) / 2, (su + giu) / 2], [-detMm(8, l), (su + giu) / 2 - detMm(6, l)], l),
      ...detElenco(n.solaio.strati, { asse: 'o', da: 0, verso: -1, lungo: s + 0.45, posto: [s + 0.45 + detMm(6, l), detMm(6 + n.solaio.strati.length * DET_TESTO * 1.9, l)], l }),
      ...detAdattato([0, sotto - detMm(8, l)], l)];
  }, { fonte: [['allen', 281], ['neufert', 471]], parole: 'interpiano cordolo ponte termico isolamento esterno' })
];
