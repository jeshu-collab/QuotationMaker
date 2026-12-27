"""Build the private template asset from the original Urban Frame workbook."""
import base64, io, json, sys
from pathlib import Path
from openpyxl import load_workbook
from openpyxl.packaging.core import DocumentProperties

book = load_workbook(sys.argv[1])
sheet = book.active
assert sheet['K49'].value == '=SUM(K47:K48)' and sheet['D26'].value == 'SPECIFICATIONS'
defaults = {cell: sheet[cell].value for cell in
            'B3 H17 H18 C19 C20 C21 C22 H19 H20 H21 H22'.split()}
for row in sheet.iter_rows(min_row=27, max_row=46, min_col=2, max_col=11):
    for cell in row:
        cell.value = None
for ref in 'C16 C17 C18 H16 E25 I47 K47 K48 K49'.split():
    sheet[ref].value = None
book.properties = DocumentProperties(creator='Quotation Maker')
book.calculation.fullCalcOnLoad = True
buf = io.BytesIO()
book.save(buf)
asset = dict(defaults=defaults, data=base64.b64encode(buf.getvalue()).decode())
Path(__file__).with_name('site').joinpath('dist/template.js').write_text(
    'const template = ' + json.dumps(asset) + ';\n')

# Bundle a portable copy for use on another computer without a web server.
dist = Path(__file__).with_name('site') / 'dist'
page = (dist / 'index.html').read_text()
page = page.replace('<link rel="stylesheet" href="style.css">',
                    '<style>' + (dist / 'style.css').read_text() + '</style>')
for script in ['jszip.min.js', 'template.js', 'excel.js', 'app.js']:
    page = page.replace(f'<script src="{script}"></script>',
                        '<script>' + (dist / script).read_text() + '</script>')
(dist.parent.parent / 'QuotationMaker.html').write_text(page)
