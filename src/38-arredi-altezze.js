// ARREDI, LE ALTEZZE: quanto sono alti i pezzi della libreria e a che altezza da terra stanno quelli appesi. Motore, senza pagina.
// Nasce da docs/misure/altezze.csv, dove c'è la fonte di ogni numero; una prova controlla che siano uguali (prove/arredi.test.mjs).
// nome: [altezza, quota da terra, provenienza]. "tipica" vuol dire senza una fonte: nelle proprietà e nell'IFC si dice.
const ARR_ALTEZZE = {
  'WC': [0.79, 0, 'web'], 'WC-SOSPESO': [0.33, 0.1, 'web'], 'WC-ACCESSIBILE': [0.85, 0, 'tipica'], 'BIDET': [0.42, 0, 'web'],
  'BIDET-SOSPESO': [0.27, 0.16, 'web'], 'LAVAMANI': [0.17, 0.65, 'neufert 161'], 'LAVABO': [0.17, 0.65, 'neufert 161'], 'LAVABO-80': [0.17, 0.65, 'neufert 161'],
  'LAVABO-DOPPIO': [0.17, 0.65, 'neufert 161'], 'DOCCIA-80X80': [2.1, 0, 'neufert 364'], 'DOCCIA-90X90': [2.1, 0, 'neufert 364'], 'DOCCIA-70X90': [2.1, 0, 'neufert 364'],
  'DOCCIA-80X100': [2.1, 0, 'neufert 364'], 'DOCCIA-70X120': [2.1, 0, 'neufert 364'], 'DOCCIA-80X120': [2.1, 0, 'neufert 364'], 'DOCCIA-ANGOLO-80': [2.1, 0, 'neufert 364'],
  'DOCCIA-ANGOLO-90': [2.1, 0, 'neufert 364'], 'VASCA-150X70': [0.53, 0, 'neufert 161'], 'VASCA-160X70': [0.53, 0, 'neufert 161'], 'VASCA-170X70': [0.53, 0, 'neufert 161'],
  'VASCA-180X80': [0.53, 0, 'neufert 161'], 'LAVATRICE': [0.85, 0, 'web'], 'LAVATRICE-STRETTA': [0.85, 0, 'web'], 'LAVELLO-1-VASCA': [0.85, 0, 'regola CUCINA-03'],
  'LAVELLO-2-VASCHE': [0.85, 0, 'regola CUCINA-03'], 'LAVELLO-GOCCIOLATOIO': [0.85, 0, 'regola CUCINA-03'], 'PIANO-COTTURA': [0.85, 0, 'regola CUCINA-03'], 'PIANO-COTTURA-75': [0.85, 0, 'regola CUCINA-03'],
  'FRIGORIFERO': [1.85, 0, 'web'], 'FRIGORIFERO-90': [1.78, 0, 'web'], 'BASE-30': [0.85, 0, 'libreria'], 'BASE-45': [0.85, 0, 'libreria'],
  'BASE-60': [0.85, 0, 'libreria'], 'BASE-90': [0.85, 0, 'libreria'], 'BASE-ANGOLO': [0.85, 0, 'libreria'], 'PENSILE-60': [0.65, 1.45, 'libreria'],
  'COLONNA-60': [2.1, 0, 'libreria'], 'LAVASTOVIGLIE': [0.85, 0, 'regola CUCINA-03'], 'LAVASTOVIGLIE-45': [0.85, 0, 'regola CUCINA-03'], 'ARMADIO-A-MURO': [2.5, 0, 'neufert 159'],
  'CONGELATORE-POZZETTO': [0.85, 0, 'web'], 'FORNO-60': [0.6, 0.75, 'libreria'], 'CAPPA-60': [0.6, 1.5, 'libreria'], 'CAPPA-90': [0.6, 1.5, 'libreria'],
  'CUCINA-MONOBLOCCO': [0.85, 0, 'neufert 151'], 'BASE-60-FRONTE': [0.85, 0, 'libreria'], 'BASE-CASSETTI-FRONTE': [0.85, 0, 'libreria'], 'BASE-FORNO-FRONTE': [0.85, 0, 'libreria'],
  'COLONNA-FORNO-FRONTE': [2.1, 0, 'libreria'], 'CUCINA-300-FRONTE': [2.1, 0, 'libreria'], 'LETTO-80': [0.9, 0, 'neufert 158'], 'LETTO-SINGOLO': [0.9, 0, 'neufert 158'],
  'LETTO-PIAZZA-E-MEZZA': [0.9, 0, 'neufert 158'], 'LETTO-140': [0.9, 0, 'neufert 158'], 'LETTO-MATRIMONIALE': [0.9, 0, 'neufert 158'], 'LETTO-180': [0.9, 0, 'neufert 158'],
  'CULLA': [0.84, 0, 'web'], 'COMODINO': [0.45, 0, 'web'], 'ARMADIO-2-ANTE': [2, 0, 'neufert 159'], 'ARMADIO-3-ANTE': [2, 0, 'neufert 159'],
  'ARMADIO-4-ANTE': [2, 0, 'neufert 159'], 'ARMADIO-SCORREVOLE': [2, 0, 'neufert 159'], 'TAVOLO-2-POSTI': [0.9, 0, 'neufert 174'], 'TAVOLO-4-POSTI': [0.9, 0, 'neufert 174'],
  'TAVOLO-6-POSTI': [0.9, 0, 'neufert 174'], 'TAVOLO-8-POSTI': [0.9, 0, 'neufert 174'], 'TAVOLO-TONDO': [0.9, 0, 'neufert 174'], 'TAVOLO-TONDO-6': [0.9, 0, 'neufert 174'],
  'SEDIA': [0.9, 0, 'neufert 174'], 'SEDIA-UFFICIO': [1, 0, 'tipica'], 'POLTRONA': [0.85, 0, 'web'], 'DIVANO-2-POSTI': [0.85, 0, 'web'],
  'DIVANO-3-POSTI': [0.85, 0, 'web'], 'DIVANO-ANGOLARE': [0.85, 0, 'web'], 'SCRIVANIA': [0.9, 0, 'neufert 174'], 'SCRIVANIA-160': [0.9, 0, 'neufert 174'],
  'TAVOLINO': [0.45, 0, 'tipica'], 'TAVOLINO-TONDO': [0.45, 0, 'tipica'], 'SCAFFALE': [2.02, 0, 'web'], 'SCAFFALE-120': [2.02, 0, 'web'],
  'MOBILE-TV': [1.07, 0, 'tipica'], 'ARMADIO-SCORREVOLE-180': [2, 0, 'neufert 159'], 'ARMADIO-SCORREVOLE-270': [2, 0, 'neufert 159'], 'CABINA-ARMADIO-DUE-LATI': [2.5, 0, 'neufert 159'],
  'CABINA-ARMADIO-STRETTA': [2.5, 0, 'neufert 159'], 'CABINA-ARMADIO-ANGOLO': [2.5, 0, 'neufert 159'], 'CABINA-ARMADIO-U': [2.5, 0, 'neufert 159'], 'GUARDAROBA': [1.8, 0, 'neufert 159'],
  'APPENDIABITI-100': [0.2, 1.6, 'regola INGRESSO-04'], 'APPENDIABITI-RELLA': [1.6, 0, 'tipica'], 'APPENDIABITI-FILE': [1.8, 0, 'regola INGRESSO-04'], 'PIANOFORTE-VERTICALE': [1.21, 0, 'web'],
  'PIANOFORTE-CODA-155': [1.01, 0, 'web'], 'PIANOFORTE-CODA-200': [1.01, 0, 'web'], 'PIANOFORTE-CODA-275': [1.01, 0, 'web'], 'CASSETTIERA': [0.92, 0, 'web'],
  'SGABELLO': [0.45, 0, 'tipica'], 'FASCIATOIO': [0.87, 0, 'web'], 'LETTINO-BAMBINO': [0.84, 0, 'web'], 'TAVOLO-ALLUNGABILE': [0.75, 0, 'neufert 28'],
  'RISTORANTE-2': [0.9, 0, 'neufert 174'], 'RISTORANTE-4': [0.9, 0, 'neufert 174'], 'RISTORANTE-4-LUNGO': [0.9, 0, 'neufert 174'], 'RISTORANTE-6': [0.9, 0, 'neufert 174'],
  'RISTORANTE-8': [0.9, 0, 'neufert 174'], 'RISTORANTE-TONDO-4': [0.9, 0, 'neufert 174'], 'RISTORANTE-TONDO-6': [0.9, 0, 'neufert 174'], 'RISTORANTE-TONDO-8': [0.9, 0, 'neufert 174'],
  'RISTORANTE-TONDO-10': [0.9, 0, 'neufert 174'], 'BANCONE-SGABELLI': [1.1, 0, 'neufert 153'], 'LETTO-A-CASTELLO': [1.61, 0, 'web'], 'LETTO-ESTRAIBILE': [0.9, 0, 'neufert 158'],
  'LETTO-A-SCOMPARSA-90': [2, 0, 'neufert 158'], 'LETTO-A-SCOMPARSA-160': [2, 0, 'neufert 158'], 'LETTO-A-SCOMPARSA-ORIZZONTALE': [1.1, 0, 'neufert 158'], 'DIVANO-LETTO': [0.85, 0, 'web']
};
