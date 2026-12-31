// Tutte le prove con un comando solo:   node prove/tutte.mjs
// Prima rifà la build, poi esegue tutti i file prove/*.test.mjs, divisi in parti che non dipendono l'una dall'altra e girano insieme:
// i file senza browser, quelli a schermo, e la dotazione comune (schermo.test.mjs), che è la più lunga, una larghezza per parte.
// Per saltare le prove a schermo:   node prove/tutte.mjs --veloci
// Quante parti insieme: tante quanti i processori, al massimo quattro; PARTI=1 le esegue in fila (su un computer lento o già occupato).
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const QUI = import.meta.dirname, RADICE = path.join(QUI, '..');
if (spawnSync(process.execPath, ['build.mjs'], { cwd: RADICE, stdio: 'inherit' }).status !== 0) process.exit(1);

const veloci = process.argv.includes('--veloci');
const file = fs.readdirSync(QUI).filter(f => f.endsWith('.test.mjs')).sort();
const DOTAZIONE = 'schermo.test.mjs', LARGHEZZE = ['1280', '390', '360', '320'];   // le larghezze di MISURE in banco.mjs: una prova lo controlla
const parti = [];
const aSchermo = f => f.includes('schermo');
if (!veloci && file.includes(DOTAZIONE)) {
  const scelta = process.env.GIRI || process.env.SOLO;
  for (const largo of scelta ? [''] : LARGHEZZE) parti.push({ nome: 'dotazione' + (largo && ' a ' + largo), file: [DOTAZIONE], ambiente: largo ? { GIRI: largo } : {} });
}
if (!veloci) for (const f of file.filter(f => aSchermo(f) && f !== DOTAZIONE)) parti.push({ nome: f, file: [f] });
parti.push({ nome: 'senza browser', file: file.filter(f => !aSchermo(f)) });

const insieme = Math.max(1, Number(process.env.PARTI) || Math.min(4, os.availableParallelism()));
const totali = { pass: 0, fail: 0, skipped: 0 }, cadute = [];
const inizio = Date.now(), coda = [...parti];
const esegui = parte => new Promise(ok => {
  const da = Date.now(), pezzi = [];
  const p = spawn(process.execPath, ['--test', '--test-reporter=tap', '--test-concurrency=1', ...parte.file.map(f => path.join('prove', f))], { cwd: RADICE, env: { ...process.env, ...parte.ambiente } });
  p.stdout.on('data', d => pezzi.push(d)); p.stderr.on('data', d => pezzi.push(d));
  p.on('close', codice => {
    const testo = Buffer.concat(pezzi).toString('utf8'), conta = k => Number((testo.match(new RegExp('^# ' + k + ' (\\d+)$', 'm')) || [])[1] || 0);
    for (const k in totali) totali[k] += conta(k);
    const male = codice !== 0 || conta('fail') > 0;
    console.log(`${male ? 'NO' : 'ok'}  ${parte.nome}: ${conta('pass')} passate, ${conta('fail')} fallite, ${conta('skipped')} saltate, ${Math.round((Date.now() - da) / 1000)} s`);
    if (male) { cadute.push(parte.nome); console.log(testo); }
    ok();
  });
});
await Promise.all(Array.from({ length: insieme }, async () => { while (coda.length) await esegui(coda.shift()); }));

if (veloci) console.log('ATTENZIONE: prove a schermo saltate.');
console.log(`${totali.pass} passate, ${totali.fail} fallite, ${totali.skipped} saltate, ${Math.round((Date.now() - inizio) / 1000)} s` + (cadute.length ? '. Parti con errori: ' + cadute.join(', ') : ''));
process.exit(cadute.length ? 1 : 0);
