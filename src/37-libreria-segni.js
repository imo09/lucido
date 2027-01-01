// SEGNI DELLA LIBRERIA: una tabella di definizioni, senza conti. Motore, senza pagina: si prova con node (prove/libreria-segni.test.mjs).
// Sono segni convenzionali PROPRI di {{NOME}}: non copiano una norma, una carta tecnica o una legenda ufficiale. Per usarne altri si cambiano
// le righe di questo file, e i disegni restano validi: dentro il disegno c'è l'id del segno, non la sua forma.
//   LIB_SEGNI        i segni puntuali, in millimetri sulla carta
//   LIB_TRATTI       i tipi di linea aggiunti a quelli del nucleo
//   LIB_MOTIVI       i motivi dei tratteggi aggiunti a "linee", "incrociato" e "pieno"
//   LIB_LINEE        siepi, recinzioni, strade, confini, ferrovie, corsi d'acqua, curve di livello
//   LIB_SUPERFICI    prati, acqua, pavimentazioni, edifici
//   LIB_LUCIDI       i lucidi che la libreria crea quando servono
// Chi li disegna: 37-libreria.js (i segni nei blocchi) e 37-libreria-tracciati.js (linee e superfici).

const LIB_SEGNI_DI = 'segni propri di {{NOME}}, da non attribuire a norme o legende ufficiali';

// Un segno è una lista di tratti, in millimetri, con [0, 0] nel punto d'inserimento:
//   ['linea', x1, y1, x2, y2, ...]   ['chiusa', x1, y1, ...]   ['piena', x1, y1, ...]   ['cerchio', x, y, r]   ['punto', x, y, r] (pieno)
//   ['arco', x, y, r, da, a]         ['testo', x, y, 'P', altezza]
// Una riga con il nome di un blocco simbolo del catalogo (PRESA, NORD, ...) prende il posto del suo disegno.
const LIB_SEGNI = {
  albero: { titolo: 'Albero', disegno: [['cerchio', 0, 0, 1.1], ['punto', 0, 0, 0.25]] },
  conifera: { titolo: 'Conifera', disegno: [['chiusa', 0, 1.5, 1, -0.7, -1, -0.7], ['linea', 0, -0.7, 0, -1.4]] },
  palma: { titolo: 'Palma', disegno: [['linea', -1.1, 0, 1.1, 0], ['linea', -0.55, -0.95, 0.55, 0.95], ['linea', -0.55, 0.95, 0.55, -0.95]] },
  arbusto: { titolo: 'Arbusto', disegno: [['arco', 0, 0, 0.7, 0, 180], ['linea', -0.9, 0, 0.9, 0]] },
  lampione: { titolo: 'Lampione', disegno: [['cerchio', 0, 0, 0.7], ['linea', -1.2, 0, 1.2, 0], ['linea', 0, -1.2, 0, 1.2]] },
  fontana: { titolo: 'Fontana', disegno: [['cerchio', 0, 0, 1.1], ['punto', 0, 0, 0.4]] },
  sosta: { titolo: 'Parcheggio', disegno: [['chiusa', -1.6, -1.6, 1.6, -1.6, 1.6, 1.6, -1.6, 1.6], ['testo', 0, -0.9, 'P', 1.8]] },
  fermata: { titolo: 'Fermata', disegno: [['cerchio', 0, 0, 1.3], ['testo', 0, -0.7, 'B', 1.4]] },
  gioco: { titolo: 'Area giochi', disegno: [['chiusa', -1.3, -1, 1.3, -1, 0, 1.4]] },
  piscina: { titolo: 'Piscina', disegno: [['chiusa', -1.6, -0.9, 1.6, -0.9, 1.6, 0.9, -1.6, 0.9], ['linea', -1, 0, -0.4, 0.3, 0.2, -0.1, 0.9, 0.2]] },
  campo: { titolo: 'Campo sportivo', disegno: [['chiusa', -1.8, -1.1, 1.8, -1.1, 1.8, 1.1, -1.8, 1.1], ['linea', 0, -1.1, 0, 1.1]] },
  traliccio: { titolo: 'Traliccio', disegno: [['chiusa', -0.9, -0.9, 0.9, -0.9, 0.9, 0.9, -0.9, 0.9], ['linea', -0.9, -0.9, 0.9, 0.9], ['linea', -0.9, 0.9, 0.9, -0.9]] },
  pozzo: { titolo: 'Pozzo', disegno: [['cerchio', 0, 0, 1], ['cerchio', 0, 0, 0.45]] },
  caposaldo: { titolo: 'Caposaldo', disegno: [['chiusa', -1.2, -0.7, 1.2, -0.7, 0, 1.4], ['punto', 0, 0, 0.25]] },
  semaforo: { titolo: 'Semaforo', disegno: [['chiusa', -0.7, -1.7, 0.7, -1.7, 0.7, 1.7, -0.7, 1.7], ['cerchio', 0, 1.05, 0.38], ['cerchio', 0, 0, 0.38], ['cerchio', 0, -1.05, 0.38]] },
  segnale: { titolo: 'Segnale stradale', disegno: [['linea', -1.1, 0, 1.1, 0], ['punto', 0, 0, 0.35]] },
  puntoquotato: { titolo: 'Punto quotato', disegno: [['linea', -0.8, 0, 0.8, 0], ['linea', 0, -0.8, 0, 0.8]] }
};

// Tipi di linea. mm: tratti e vuoti sulla carta (0,4 è un punto).   dxf: [nome, descrizione, tratti a 1:100] come si scrive in un DXF.
// leggi: i nomi degli altri programmi che si leggono così.
const LIB_TRATTI = {
  'tratto-due-punti': { mm: [6, 1.4, 0.4, 1.4, 0.4, 1.4], dxf: ['DIVIDE', 'Divide __ . . __ . . __', [0.5, -0.125, 0, -0.125, 0, -0.125]], leggi: /^(DIVIDE|PHANTOM|ACAD_ISO05)/ },
  'tratti-lunghi': { mm: [7, 2], dxf: ['DASHEDX2', 'Dashed (2x) ____  ____  ____', [0.7, -0.2]], leggi: /^(DASHEDX2|ACAD_ISO03)/ },
  'tratti-fitti': { mm: [1.6, 0.9], dxf: ['DASHED2', 'Dashed (.5x) _ _ _ _ _ _ _', [0.16, -0.09]], leggi: /^DASHED2/ }
};

// Motivi: famiglie di rette tratteggiate, come nei DXF. Le misure sono in passi (1 = il passo del tratteggio).
//   [angolo, xBase, yBase, dx, dy, tratti]   dx, dy: dalla retta alla successiva; tratti: pieno, vuoto, pieno, vuoto... (vuota: retta continua)
const LIB_MOTIVI = {
  prato: { titolo: 'Prato', famiglie: [[90, 0, 0, 0.5, 1, [0.34, 1.66]], [63.434949, 0, 0, 1, 0, [0.27, 0.848034]], [116.565051, 0, 0, 1, 0, [0.27, 0.848034]]] },
  bosco: { titolo: 'Bosco', famiglie: [[0, -0.16, 0, 0.5, 1, [0.32, 0.68]], [63.434949, -0.071554, -0.143108, 1, 0, [0.32, 0.798034]], [116.565051, 0.071554, -0.143108, 1, 0, [0.32, 0.798034]]] },
  acqua: { titolo: 'Acqua', famiglie: [[0, 0, 0, 0.9, 0.45, [1.2, 0.35, 0.3, 0.65]]] },
  ghiaia: { titolo: 'Ghiaia', famiglie: [[0, 0, 0, 0.5, 1, [0.22, 0.78]], [63.434949, 0, 0, 1, 0, [0.246, 0.872034]], [116.565051, 0.22, 0, 1, 0, [0.246, 0.872034]]] },
  sabbia: { titolo: 'Sabbia', famiglie: [[0, 0, 0, 0.29, 0.25, [0.05, 0.45]]] },
  mattoni: { titolo: 'Mattoni', famiglie: [[0, 0, 0, 0, 1, []], [90, 0, 0, 1, 1, [1, 1]]] },
  solchi: { titolo: 'Solchi', famiglie: [[0, 0, 0, 0.8, 1, [1.6, 0.4]]] }
};

// Lucidi creati la prima volta che servono, se nel disegno non ci sono: [colore, penna]
const LIB_LUCIDI = { VERDE: ['verde', 0.18], STRADE: ['grigio', 0.25], 'ARREDO-URBANO': ['piombo', 0.18], ESTERNI: ['acqua', 0.18], ACQUA: ['azzurro', 0.18], CONFINI: ['magenta', 0.35], TERRITORIO: ['marrone', 0.18], EDIFICI: ['nero', 0.35], DETTAGLI: ['nero', 0.25], PERSONE: ['grigio', 0.18], ANTINCENDIO: ['rosso', 0.25], SCALE: ['nero', 0.25] };

// Linee. fasi: dalla scala più grande alla più piccola; ognuna vale fino a 1:fino, e oltre l'ultima la linea non si disegna.
// Le misure sono in metri; con carta: true in millimetri sulla carta. larghezza: quella di partenza, in metri (0: la linea non ne ha).
//   ['asse', tipo di linea]        la linea stessa                      ['bordi', rientro, tipo di linea]   le due parallele a metà larghezza, meno il rientro
//   ['fascia']                     la campitura fra i bordi             ['onda', passo]                     i due bordi mossi, come il fogliame
//   ['strisce', pieno, vuoto]      fasce piene di traverso              ['ripeti', passo, ...segni]         un segno ogni passo, girato come la linea
const LIB_LINEE = {
  siepe: { titolo: 'Siepe', categoria: 'verde', lucido: 'VERDE', larghezza: 0.6, fasi: [{ fino: 200, disegno: [['onda', 0.45]] }, { fino: 500, disegno: [['bordi', 0]] }, { fino: 2000, carta: true, disegno: [['asse'], ['ripeti', 2.4, ['arco', 0, 0, 0.7, 0, 180]]] }] },
  recinzione: { titolo: 'Recinzione', categoria: 'esterni', lucido: 'ESTERNI', larghezza: 0, fasi: [{ fino: 150, disegno: [['asse'], ['ripeti', 2.5, ['piena', -0.04, -0.04, 0.04, -0.04, 0.04, 0.04, -0.04, 0.04]]] }, { fino: 2000, carta: true, disegno: [['asse'], ['ripeti', 7, ['linea', -0.7, -0.7, 0.7, 0.7], ['linea', -0.7, 0.7, 0.7, -0.7]]] }] },
  'muro-di-cinta': { titolo: 'Muro di cinta', categoria: 'esterni', lucido: 'ESTERNI', larghezza: 0.25, fasi: [{ fino: 500, disegno: [['fascia'], ['bordi', 0]] }, { fino: 5000, carta: true, disegno: [['asse'], ['ripeti', 6, ['punto', 0, 0, 0.4]]] }] },
  strada: { titolo: 'Strada', categoria: 'strade', lucido: 'STRADE', larghezza: 7, fasi: [{ fino: 200, disegno: [['bordi', 0], ['bordi', 0.3, 'tratteggiata'], ['asse', 'tratti-lunghi']] }, { fino: 1000, disegno: [['bordi', 0], ['asse', 'tratteggiata']] }, { fino: 5000, disegno: [['bordi', 0]] }, { fino: 20000, carta: true, disegno: [['asse']] }] },
  marciapiede: { titolo: 'Marciapiede', categoria: 'strade', lucido: 'STRADE', larghezza: 1.5, fasi: [{ fino: 200, disegno: [['bordi', 0], ['bordi', 0.12]] }, { fino: 1000, disegno: [['bordi', 0]] }] },
  'pista-ciclabile': { titolo: 'Pista ciclabile', categoria: 'strade', lucido: 'STRADE', larghezza: 2.5, fasi: [{ fino: 200, disegno: [['bordi', 0], ['asse', 'tratteggiata'], ['ripeti', 12, ['cerchio', -0.5, 0.6, 0.33], ['cerchio', 0.5, 0.6, 0.33], ['linea', -0.5, 0.6, -0.15, 1.05, 0.35, 1.05, 0.05, 0.6, -0.5, 0.6], ['linea', 0.5, 0.6, 0.3, 1.2]]] },
    { fino: 1000, disegno: [['bordi', 0], ['asse', 'tratteggiata']] }, { fino: 5000, carta: true, disegno: [['asse', 'tratti-fitti']] }] },
  attraversamento: { titolo: 'Strisce pedonali', categoria: 'strade', lucido: 'STRADE', larghezza: 4, fasi: [{ fino: 1000, disegno: [['strisce', 0.5, 0.5]] }] },
  sentiero: { titolo: 'Sentiero', categoria: 'strade', lucido: 'STRADE', larghezza: 0, fasi: [{ fino: 10000, carta: true, disegno: [['asse', 'tratti-fitti']] }] },
  ferrovia: { titolo: 'Ferrovia', categoria: 'territorio', lucido: 'TERRITORIO', larghezza: 1.435, fasi: [{ fino: 200, disegno: [['bordi', 0], ['bordi', -0.07], ['ripeti', 0.6, ['chiusa', -0.12, -1.3, 0.12, -1.3, 0.12, 1.3, -0.12, 1.3]]] },
    { fino: 500, disegno: [['bordi', 0], ['ripeti', 1.2, ['linea', 0, -1.3, 0, 1.3]]] }, { fino: 20000, carta: true, disegno: [['asse'], ['ripeti', 4, ['linea', 0, -0.9, 0, 0.9]]] }] },
  'corso-d-acqua': { titolo: 'Corso d\'acqua', categoria: 'territorio', lucido: 'ACQUA', larghezza: 4, morbida: true, fasi: [{ fino: 2000, disegno: [['bordi', 0], ['ripeti', 30, ['linea', -1.5, 0, 1.5, 0], ['linea', 0.7, 0.45, 1.5, 0, 0.7, -0.45]]] }, { fino: 20000, carta: true, disegno: [['asse']] }] },
  'curva-di-livello': { titolo: 'Curva di livello', categoria: 'territorio', lucido: 'TERRITORIO', larghezza: 0, morbida: true, quota: true, fasi: [{ fino: 10000, carta: true, disegno: [['asse']] }] },
  scarpata: { titolo: 'Scarpata', categoria: 'territorio', lucido: 'TERRITORIO', larghezza: 0, fasi: [{ fino: 5000, carta: true, disegno: [['asse'], ['ripeti', 3, ['linea', -0.75, 0, -0.75, 2.2], ['linea', 0.75, 0, 0.75, 1.1]]] }] },
  'confine-di-proprieta': { titolo: 'Confine di proprietà', categoria: 'territorio', lucido: 'CONFINI', larghezza: 0, fasi: [{ fino: 5000, carta: true, disegno: [['asse', 'tratto-due-punti']] }] },
  'confine-comunale': { titolo: 'Confine comunale', categoria: 'territorio', lucido: 'CONFINI', larghezza: 0, fasi: [{ fino: 50000, carta: true, disegno: [['asse', 'tratti-lunghi'], ['ripeti', 9, ['linea', 0, -0.9, 0, 0.9]]] }] },
  'linea-elettrica': { titolo: 'Linea elettrica', categoria: 'territorio', lucido: 'TERRITORIO', larghezza: 0, fasi: [{ fino: 10000, carta: true, disegno: [['asse', 'tratto-punto'], ['ripeti', 18, ['linea', -1.4, 0.6, 0, 0, -1.4, -0.6], ['linea', 1.4, 0.6, 0, 0, 1.4, -0.6]]] }] }
};

// Superfici: un tratteggio che sa che cosa rappresenta. fasi come sopra: motivo, passo (in metri, oppure in millimetri con carta: true), angolo.
const LIB_SUPERFICI = {
  prato: { titolo: 'Prato', categoria: 'verde', lucido: 'VERDE', fasi: [{ fino: 2000, carta: true, motivo: 'prato', passo: 5 }] },
  aiuola: { titolo: 'Aiuola', categoria: 'verde', lucido: 'VERDE', fasi: [{ fino: 1000, carta: true, motivo: 'bosco', passo: 3 }] },
  bosco: { titolo: 'Bosco', categoria: 'verde', lucido: 'VERDE', fasi: [{ fino: 10000, carta: true, motivo: 'bosco', passo: 6 }] },
  coltivo: { titolo: 'Coltivo', categoria: 'territorio', lucido: 'VERDE', fasi: [{ fino: 10000, carta: true, motivo: 'solchi', passo: 3 }] },
  acqua: { titolo: 'Acqua', categoria: 'territorio', lucido: 'ACQUA', fasi: [{ fino: 10000, carta: true, motivo: 'acqua', passo: 5 }] },
  ghiaia: { titolo: 'Ghiaia', categoria: 'esterni', lucido: 'ESTERNI', fasi: [{ fino: 1000, carta: true, motivo: 'ghiaia', passo: 3.5 }] },
  sabbia: { titolo: 'Sabbia', categoria: 'esterni', lucido: 'ESTERNI', fasi: [{ fino: 1000, carta: true, motivo: 'sabbia', passo: 4 }] },
  autobloccanti: { titolo: 'Autobloccanti', categoria: 'esterni', lucido: 'ESTERNI', fasi: [{ fino: 70, motivo: 'mattoni', passo: 0.1 }, { fino: 500, carta: true, motivo: 'mattoni', passo: 1.5 }] },
  lastre: { titolo: 'Pavimento in lastre', categoria: 'esterni', lucido: 'ESTERNI', fasi: [{ fino: 200, motivo: 'incrociato', passo: 0.5 }, { fino: 1000, carta: true, motivo: 'incrociato', passo: 2.5 }] },
  edificio: { titolo: 'Edificio', categoria: 'territorio', lucido: 'EDIFICI', fasi: [{ fino: 700, carta: true, motivo: 'linee', passo: 1.5, angolo: 45 }, { fino: 50000, motivo: 'pieno' }] },
  isolato: { titolo: 'Isolato', categoria: 'territorio', lucido: 'EDIFICI', fasi: [{ fino: 50000, carta: true, motivo: 'linee', passo: 2.5, angolo: 45 }] }
};

// I tipi di linea entrano negli elenchi del nucleo, di chi esporta e del DXF; per la tela lo fa 67-libreria-pannello.js.
for (const [nome, t] of Object.entries(LIB_TRATTI)) { if (!TIPI_LINEA.includes(nome)) TIPI_LINEA.push(nome); ESP_TRATTI[nome] = t.mm; DXF_TIPI_LINEA[nome] = t.dxf[0]; }
