// TEXTURE NEI FILE DXF E DWG: come diventano il motivo di un HATCH e come si rileggono. Motore, senza pagina: si prova con node.
// Il nome del motivo dice da dove viene: LUCIDO_TV_NOME per un modulo in metri, LUCIDO_TC_NOME per uno in millimetri sulla carta. Nel file un motivo è
// un elenco di famiglie di rette già girate e in scala (gruppi 53, 43, 44, 45, 46, 79, 49), quindi ogni CAD lo disegna senza conoscere il nome.

// texMotivoFile(tratteggio, doc) -> { nome, scala, rette } per scriverlo come motivo; null se ha curve o tratti che non si ripetono: si scrive a pezzi
function texMotivoFile(o, doc) {
  const def = texDi(doc, o.texture);
  if (!def || texFamiglie(def).sciolti.length) return null;
  return { nome: 'LUCIDO_' + (def.misura === 'carta' ? 'TC_' : 'TV_') + def.nome, scala: texScala(def, o, doc.scala), rette: texRette(def, o, doc.scala, 0) };
}
// texVicine(a, b, t): due elenchi di famiglie [angolo, x, y, dx, dy, tratti] uguali a meno di t (gli angoli a meno di 0,001 gradi)
const texVicine = (a, b, t) => a.length === b.length && a.every((r, i) => { const s = b[i], d = Math.abs(aNorma(r[0] - s[0])); return Math.min(d, 360 - d) < 1e-3 && r[5].length === s[5].length && [1, 2, 3, 4].every(j => Math.abs(r[j] - s[j]) < t) && r[5].every((x, j) => Math.abs(x - s[5][j]) < t); });
// texRigheDa(rette, giro, k): le famiglie riportate al modulo: girate all'indietro, divise per k, con la prima che parte da zero
function texRigheDa(rette, giro, k) {
  const m = matRuota(-giro), q = rette[0].base;
  return rette.map(r => { const b = matPunto(m, [r.base[0] - q[0], r.base[1] - q[1]]), s = matPunto(m, r.salto); return [aNorma(r.angolo - giro), b[0] / k, b[1] / k, s[0] / k, s[1] / k, r.tratti.map(t => t / k)]; });
}
// texLettore() -> { texture, leggi }: le texture trovate in un file, e leggi({ nome, scala, angolo, rette }) -> i campi del tratteggio che le usa.
// Una texture pronta si riconosce dal nome e dalle rette; le altre entrano nel disegno come famiglie di rette. Lo stesso motivo a scale diverse è una texture sola.
function texLettore() {
  const texture = {}, prime = {};
  const usa = (def, k, angolo, base) => ({ texture: def.nome, motivo: 'linee', passo: 0.1, angolo: aNorma(angolo), carta: false, partenza: base, ...(Math.abs(k - 1) > 1e-9 ? { fattore: Number(k.toPrecision(9)) } : {}) });
  const leggi = ({ nome, scala, angolo, rette }) => {
    const [, tipo, suo] = /^LUCIDO_T([VC])_(.+)$/.exec(nome) || [], k = scala > 0 ? scala : 1, carta = tipo === 'C', base = rette[0].base;
    if (suo && Object.hasOwn(TEX_PRONTE, suo)) {
      const def = texPronta(suo), f = texFamiglie(def).rette, t = Math.max(def.largo, def.alto) * 1e-5;
      if (f.length && texVicine(texRigheDa(rette, angolo, k), texRigheDa(f, 0, 1), t)) {
        texture[suo] = def;
        const p = matPunto(matRuota(angolo), pPer(f[0].base, k));
        return usa(def, carta ? k / 0.1 : k, angolo, [base[0] - p[0], base[1] - p[1]].map(v => Math.round(v * 1e9) / 1e9 + 0));
      }
    }
    // la misura del modulo: quella del file per i motivi scritti da qui, altrimenti quella con cui il motivo compare la prima volta
    const chiave = texChiave(suo || nome) || 'MOTIVO';
    for (let n = 1; ; n++) {
      const qui = n === 1 && !Object.hasOwn(TEX_PRONTE, chiave) ? chiave : chiave.slice(0, 36) + '-' + (n === 1 ? 'FILE' : n), prima = prime[qui];
      if (!prima) {
        const righe = texRigheDa(rette, angolo, suo ? k : 1), lato = Math.max(...righe.map(r => Math.max(Math.hypot(r[3], r[4]), r[5].reduce((a, b) => a + b, 0))));
        const def = texControlla({ nome: qui, titolo: suo ? qui.toLowerCase().replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()) : qui, categoria: 'tratteggi', misura: carta ? 'carta' : 'vera', largo: lato, alto: lato, sfalso: 0, righe });
        texture[qui] = def; prime[qui] = { k: suo ? 1 : k, righe, lato };
        return usa(def, suo ? (carta ? k / 0.1 : k) : 1, angolo, base);
      }
      const r = k / prima.k;
      if (texVicine(texRigheDa(rette, angolo, r), prima.righe, prima.lato * 1e-5)) return usa(texture[qui], suo && carta ? r / 0.1 : r, angolo, base);
    }
  };
  return { texture, leggi };
}
// texRetteFile(coppie, k) -> le famiglie scritte in un HATCH: coppie [codice, valore] della voce, k metri per unità
function texRetteFile(coppie, k) {
  const rette = [], i = coppie.findIndex(c => c[0] === 78), n = i < 0 ? 0 : parseInt(coppie[i][1], 10);
  let r = null;
  for (let j = i + 1; i >= 0 && j < coppie.length; j++) {
    const [codice, testo] = coppie[j], v = parseFloat(testo);
    if (codice === 53) { if (rette.length === n) break; rette.push(r = { angolo: v, base: [0, 0], salto: [0, 0], grezzi: [] }); }
    else if (!r || codice === 98 || codice === 47) break;
    else if (codice === 43) r.base[0] = v * k; else if (codice === 44) r.base[1] = v * k; else if (codice === 45) r.salto[0] = v * k; else if (codice === 46) r.salto[1] = v * k; else if (codice === 49) r.grezzi.push(v * k);
  }
  return rette.map(({ grezzi, ...x }) => { const t = texTrattiPat(grezzi); return t && { ...x, base: pPolare(x.base, t.inizio, x.angolo), tratti: t.tratti }; }).filter(Boolean);
}
// texSemplice(rette) -> true se le rette sono quelle di linee o incrociato: continue, una sola famiglia, o due perpendicolari con lo stesso passo
function texSemplice(rette) {
  const passo = r => Math.abs(r.salto[1] * Math.cos(disRad(r.angolo)) - r.salto[0] * Math.sin(disRad(r.angolo)));
  return !rette.length || (rette.every(r => !r.tratti.length) && (rette.length === 1 || (rette.length === 2 && Math.abs(aNorma(rette[1].angolo - rette[0].angolo) % 180 - 90) < 0.01 && Math.abs(passo(rette[0]) - passo(rette[1])) < 1e-6 * passo(rette[0]) && pUguali(rette[0].base, rette[1].base, 1e-6 * passo(rette[0])))));
}
