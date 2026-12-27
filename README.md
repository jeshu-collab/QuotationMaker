# Quotation Maker

Run `npm ci --ignore-scripts` and `python -m pip install openpyxl`, then `python prepare.py "/path/to/original.xlsx"` with the original three-sheet Urban Frame template. Open site/dist/index.html in a modern browser. The generated template.js contains business details and is excluded from Git. Keep it private and check it before hosting. Never commit customer workbooks.

The browser fills the formatted worksheet locally. Area uses the template divisor of 90,000 and includes quantity. Flat rates apply per piece. Totals use unrounded amounts. JSZip 3.10.1 is bundled under its MIT license.

The setup script also creates a private, self-contained QuotationMaker.html. Open it directly in Chrome. It embeds the business template and should only be shared with intended users.

The original Excel layout remains the base. The original company name, address and both phone numbers appear in the header. GSTIN is in quotation settings. Total SFT is the whole line's area. Clear a manual value to restore the dimension calculation. Flat prices use quantity regardless of area. GST defaults to 18% of the item subtotal before transport, rounded to two decimals. Entering zero or another amount overrides it. Manual values export as numbers and automatic values export as formulas.

Review the editable specifications and terms before issuing a quote. The PDF cut off payment and window-gap wording. No final installment or penalty has been assumed. The first profile line and company name populate [PROFILE] and [COMPANY].

Preview and Download PDF convert the generated XLSX locally. The converter reads this template’s first sheet, merged cells, colors, borders and cached formula results, then renders A4 pages with bundled Roboto fonts. Font metrics and page breaks can differ from desktop Excel. Download Excel retains the spreadsheet template and its live formulas. No quotation data is sent to a PDF service.

Click any item heading to rename it. Hover over a vertical divider to insert a text column there or delete the column on its left. On a phone, use Columns. Deleted custom columns can be restored until the Columns dialog next closes. Closing it discards those columns and their values. Built-in columns remain restorable. The exported worksheet omits deleted item columns and uses their numeric inputs as constants where calculations still need them. Pricing remains a form control unless renamed. Custom columns contain text and do not affect pricing.
