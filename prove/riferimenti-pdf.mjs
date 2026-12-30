// Aiuto per le prove dei sottofondi: scrive a mano un PDF piccolissimo ma vero, di cui si conoscono tutti i tracciati.
// pdfMinimo({ largo, alto, ruota, pagine, contenuto }) -> Uint8Array. Le misure sono in punti tipografici: quelle di partenza sono un A3 orizzontale.
// Sulla prima pagina: un rettangolo chiuso da 100;100 a 500;400 con la sua diagonale, un rettangolo spostato da una trasformazione
// (da 600;100 a 800;250), una curva da 600;400 a 800;400, una campitura piena e due scritte, una delle quali è "SCALA 1:100".
// Le pagine dopo la prima sono A4 verticali con una linea sola e la scritta "Pagina n".
export function pdfMinimo({ largo = 1190.55, alto = 841.89, contenuto, ruota = 0, pagine = 1 } = {}) {
  const prima = contenuto || [
    '1 w 0 0 0 RG',
    '100 100 m 500 100 l 500 400 l 100 400 l h S',
    '100 100 m 500 400 l S',
    'q 1 0 0 1 600 100 cm 0 0 200 150 re S Q',
    '600 400 m 650 500 750 500 800 400 c S',
    '0.5 g 900 100 100 100 re f',
    'BT /F1 24 Tf 100 700 Td (SCALA 1:100) Tj ET',
    'BT /F1 12 Tf 110 110 Td (Soggiorno) Tj ET'
  ].join('\n');
  const corpi = [prima, ...Array.from({ length: pagine - 1 }, (_, i) => `2 w 100 100 m 400 700 l S\nBT /F1 18 Tf 100 780 Td (Pagina ${i + 2}) Tj ET`)];
  const carattere = 3 + corpi.length * 2;
  const oggetti = ['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Kids [${corpi.map((_, i) => (3 + i * 2) + ' 0 R').join(' ')}] /Count ${corpi.length} >>`];
  corpi.forEach((corpo, i) => {
    oggetti.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${i ? '595.28 841.89' : largo + ' ' + alto}] /Rotate ${i ? 0 : ruota} /Contents ${4 + i * 2} 0 R /Resources << /Font << /F1 ${carattere} 0 R >> >> >>`,
      `<< /Length ${corpo.length} >>\nstream\n${corpo}\nendstream`);
  });
  oggetti.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  let testo = '%PDF-1.4\n';
  const posti = [];
  oggetti.forEach((o, i) => { posti.push(testo.length); testo += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = testo.length;
  testo += `xref\n0 ${oggetti.length + 1}\n0000000000 65535 f \n` + posti.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('');
  testo += `trailer\n<< /Size ${oggetti.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(testo);
}
