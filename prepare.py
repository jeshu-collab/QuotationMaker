"""Build the private template asset from the original Urban Frame workbook."""
import base64, io, json, sys
from pathlib import Path
from openpyxl import load_workbook
from openpyxl.styles import Font, Alignment, Border, Side, PatternFill
from copy import copy
from openpyxl.packaging.core import DocumentProperties

book = load_workbook(sys.argv[1])
sheet = book.active
assert sheet['K49'].value == '=SUM(K47:K48)' and sheet['D26'].value == 'SPECIFICATIONS'
defaults = {cell: sheet[cell].value for cell in
            'B3 H17 H18 C19 C20 C21 C22 H19 H20 H21 H22'.split()}
defaults['address'] = '\n'.join(sheet[f'B{i}'].value.strip() for i in (6,7,8))
defaults['gstin'] = sheet['B10'].value.split(':')[-1].strip()
for key in ('B13','B14'):
    defaults[key] = sheet[key].value.strip()
for row in sheet.iter_rows(min_row=27, max_row=46, min_col=2, max_col=11):
    for cell in row:
        cell.value = None
for ref in 'C16 C17 C18 H16 E25 I47 K47 K48 K49'.split():
    sheet[ref].value = None
# Use the empty first row above the company block, preserving all item references.
sheet.merge_cells('B1:K1')
title = sheet['B1']
title.value = 'QUOTATION'
title.font = Font(name='Calibri', size=30, bold=True, color='FF000000')
title.fill = PatternFill('solid', fgColor='FF00B0F0')
title.alignment = Alignment(horizontal='center', vertical='center', shrink_to_fit=True)
sheet.row_dimensions[1].height = 46
sheet.sheet_view.topLeftCell = 'A1'

# Give the company name more prominence across the full merged banner.
company_font = copy(sheet['B3'].font)
company_font.sz = 54
sheet['B3'].font = company_font
company_alignment = copy(sheet['B3'].alignment)
company_alignment.shrink_to_fit = True
company_alignment.wrap_text = False
sheet['B3'].alignment = company_alignment
sheet.row_dimensions[3].height = 76
for cell in sheet[26][1:11]:
    alignment = copy(cell.alignment)
    alignment.wrap_text = True
    cell.alignment = alignment

# Add GST using Transport's style and keep the original Grand Total formatting.
for col in 'JK':
    sheet[col+'50']._style = copy(sheet[col+'49']._style)
    sheet[col+'49']._style = copy(sheet[col+'48']._style)
sheet['J49'] = 'GST 18%'
sheet['J50'] = 'GRAND TOTAL'
sheet.row_dimensions[50].height = sheet.row_dimensions[49].height
for key in ('B6','B7','B8'):
    align = copy(sheet[key].alignment)
    align.shrink_to_fit = True
    align.wrap_text = False
    sheet[key].alignment = align

# The browser repeats the body styles once per user-entered line.
edge = Side(style='thin', color='202020')
for r in range(51,56):
    heading = r in (51,53)
    sheet.merge_cells(f'B{r}:K{r}')
    c = sheet[f'B{r}']
    c.font = Font(name='Calibri', size=24 if heading else 20, bold=heading or r==55,
                  underline='single' if heading else None)
    c.alignment = Alignment(horizontal='center' if heading or r==55 else 'left',
                            vertical='center', wrap_text=True)
    sheet.row_dimensions[r].height = 40 if heading else 33
    for col in range(2,12):
        sheet.cell(r,col).border = Border(left=edge if col==2 else None,
            right=edge if col==11 else None, top=edge if heading or r==55 else None,
            bottom=edge if heading or r==55 else None)
sheet.print_area='A1:L55'
book.properties = DocumentProperties(creator='Quotation Maker')
book.calculation.fullCalcOnLoad = True
buf = io.BytesIO()
book.save(buf)
asset = dict(defaults=defaults, data=base64.b64encode(buf.getvalue()).decode())
Path(__file__).with_name('site').joinpath('dist/template.js').write_text(
    'const template = ' + json.dumps(asset) + ';\n')

# Bundle a portable copy for use on another computer without a web server.
dist = Path(__file__).with_name('site') / 'dist'
for asset in ('pdfmake.min.js', 'vfs_fonts.js'):
    source = Path(__file__).parent / 'node_modules' / 'pdfmake' / 'build' / asset
    if not source.exists():
        sys.exit('Run npm ci --ignore-scripts before building the offline copy.')
    (dist / asset).write_bytes(source.read_bytes())
page = (dist / 'index.html').read_text()
page = page.replace('<link rel="stylesheet" href="style.css">',
                    '<style>' + (dist / 'style.css').read_text() + '</style>')
for script in ['jszip.min.js', 'template.js', 'excel.js', 'pdfmake.min.js', 'vfs_fonts.js', 'pdf.js', 'columns.js', 'app.js']:
    page = page.replace(f'<script src="{script}"></script>',
                        '<script>' + (dist / script).read_text() + '</script>')
(dist.parent.parent / 'QuotationMaker.html').write_text(page)
