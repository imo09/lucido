# Bozza del blocco N: il computo della casa di prova come foglio di calcolo, con le formule.
#   node docs/bozze/genera.mjs /una/cartella dati && python3 docs/bozze/foglio.py /una/cartella/dati.json docs/bozze/computo-casa-di-prova.xlsx
# Le quantità vengono dal modello; prezzi e rese sono da scrivere: a zero si legge un trattino. Serve openpyxl.
import json, sys
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from openpyxl.utils import get_column_letter

dati = json.load(open(sys.argv[1], encoding='utf-8'))
NUMERO, INTERO = '#,##0.00;-#,##0.00;"-"', '0;-0;"-"'
GRASSO, TENUE = Font(bold=True), Font(color='5A6B7A', size=9)
FONDO, TESTA = PatternFill('solid', fgColor='E9EDEC'), PatternFill('solid', fgColor='0E1D2A')
SOTTO, SOPRA = Border(bottom=Side(style='thin', color='CAD2D2')), Border(top=Side(style='medium', color='0E1D2A'))

libro = Workbook()
libro.properties.creator = 'lucido'
libro.properties.title = 'Computo, ' + dati['nome']
f = libro.active
f.title = 'Computo'
f['A1'] = 'Computo, ' + dati['nome']; f['A1'].font = Font(bold=True, size=14)
f['A2'] = 'Quantità dal modello. Prezzi e rese da scrivere: le celle a zero mostrano un trattino.'; f['A2'].font = TENUE
f['A3'] = 'Ore al giorno'; f['D3'] = 8; f['D3'].number_format = NUMERO; f['D3'].font = GRASSO
COLONNE = ['Codice', 'Descrizione', 'U.M.', 'Quantità', None, 'Fornitura, €', 'Posa, €', 'Importo, €', None, "Resa, all'ora", 'Squadre', 'Ore', 'Giornate']
for i, nome in enumerate(COLONNE, 1):
    c = f.cell(row=5, column=i, value=nome)
    if nome: c.font, c.fill, c.alignment = Font(bold=True, color='FFFFFF'), TESTA, Alignment(horizontal='left' if i < 4 else 'right', vertical='center')
f.row_dimensions[5].height = 20
r, totali = 6, []
for g in dati['computo']:
    f.row_dimensions[r].height = 6; r += 1          # una riga bassa e vuota stacca i gruppi
    f.cell(row=r, column=1, value=g['titolo']).font = GRASSO
    for col in range(1, 14):
        if COLONNE[col - 1]: f.cell(row=r, column=col).fill = FONDO
    testa = r; r += 1
    if g.get('nota'):
        f.cell(row=r, column=2, value=g['nota']).font = TENUE; r += 1
    prima = r
    for x in g['righe']:
        f.cell(row=r, column=1, value=x['codice']); f.cell(row=r, column=2, value=x['descrizione']); f.cell(row=r, column=3, value=x['um'])
        f.cell(row=r, column=4, value=x['quantita']); f.cell(row=r, column=6, value=0); f.cell(row=r, column=7, value=0)
        f.cell(row=r, column=8, value=f'=D{r}*(F{r}+G{r})')
        f.cell(row=r, column=10, value=0); f.cell(row=r, column=11, value=1)
        f.cell(row=r, column=12, value=f'=IF(J{r}>0,D{r}/J{r},0)'); f.cell(row=r, column=13, value=f'=IF(K{r}>0,L{r}/K{r}/$D$3,0)')
        for col in (4, 6, 7, 8, 10, 12, 13): f.cell(row=r, column=col).number_format = NUMERO
        f.cell(row=r, column=11).number_format = INTERO
        for col in range(1, 14):
            if COLONNE[col - 1]: f.cell(row=r, column=col).border = SOTTO
        r += 1
    for col, lettera in ((8, 'H'), (12, 'L')):
        c = f.cell(row=testa, column=col, value=f'=SUM({lettera}{prima}:{lettera}{r - 1})'); c.number_format, c.font = NUMERO, GRASSO
    totali.append(testa)
f.row_dimensions[r].height = 6; r += 1
f.cell(row=r, column=1, value='Totale del disegno').font = GRASSO
for col, lettera in ((8, 'H'), (12, 'L')):
    c = f.cell(row=r, column=col, value='=' + '+'.join(f'{lettera}{t}' for t in totali)); c.number_format, c.font = NUMERO, GRASSO
for col in range(1, 14):
    if COLONNE[col - 1]: f.cell(row=r, column=col).border = SOPRA
for lettera, largo in zip('ABCDEFGHIJKLM', (16, 58, 7, 12, 2, 14, 12, 14, 2, 14, 10, 12, 12)): f.column_dimensions[lettera].width = largo
f.freeze_panes = 'A6'

v = libro.create_sheet('Vani')
v['A1'] = 'Superfici nette dei vani, ' + dati['nome']; v['A1'].font = Font(bold=True, size=14)
for i, nome in enumerate(['Piano', 'Vano', 'Superficie, m²', 'Perimetro, m'], 1):
    c = v.cell(row=3, column=i, value=nome); c.font, c.fill, c.alignment = Font(bold=True, color='FFFFFF'), TESTA, Alignment(horizontal='left' if i < 3 else 'right')
r = 4
for x in sorted(dati['superfici'], key=lambda x: (x['piano'] != 'PT', x['piano'], x['nome'])):
    v.cell(row=r, column=1, value=x['piano']); v.cell(row=r, column=2, value=x['nome'])
    for col, k in ((3, 'area'), (4, 'perimetro')): c = v.cell(row=r, column=col, value=x[k]); c.number_format = NUMERO
    for col in range(1, 5): v.cell(row=r, column=col).border = SOTTO
    r += 1
v.cell(row=r, column=1, value='Totale').font = GRASSO
c = v.cell(row=r, column=3, value=f'=SUM(C4:C{r - 1})'); c.number_format, c.font = NUMERO, GRASSO
for col in range(1, 5): v.cell(row=r, column=col).border = SOPRA
for lettera, largo in zip('ABCD', (10, 26, 16, 16)): v.column_dimensions[lettera].width = largo

libro.calculation.calcMode = 'auto'
libro.calculation.fullCalcOnLoad = True
libro.save(sys.argv[2])
print('scritto', sys.argv[2])
