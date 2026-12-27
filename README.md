# Quotation Maker

Run `python -m pip install openpyxl`, then `python prepare.py "/path/to/original.xlsx"` with the original three-sheet Urban Frame template. Open site/dist/index.html in a modern browser. The generated template.js contains business details and is excluded from Git. Keep it private and check it before hosting. Never commit customer workbooks.

The browser fills the formatted worksheet locally. Area uses the template divisor of 90,000 and includes quantity. Flat rates apply per piece. Totals use unrounded amounts. JSZip 3.10.1 is bundled under its MIT license.

The setup script also creates a private, self-contained QuotationMaker.html. Open it directly in Chrome. It embeds the business template and should only be shared with intended users.
