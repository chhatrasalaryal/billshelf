# BillShelf

Invoices for every business you run. Each business is its own ledger with its own design, numbering, columns, customers and tax settings.

- **Landing page:** https://chhatrasalaryal.github.io/billshelf/
- **App:** https://chhatrasalaryal.github.io/billshelf/app.html

## What it does

- Any number of businesses, with 14 trade presets and editable columns, details and wording
- Invoices, quotations, proformas, delivery challans, purchase orders, credit notes
- GST (CGST/SGST/UTGST/IGST, inclusive prices, reverse charge, LUT, composition), VAT or any single tax, or no tax
- 7 designs on A4, A5, US Letter, 80 mm and 58 mm till rolls; PDF with selectable text
- UPI QR, repeat reminders, optional credit (due dates, part payments, overdue list; off by default), sales register and HSN exports
- Works offline and installs on a phone or computer

It does not file returns, create e-invoices (IRN) or e-way bills, or sync between devices.

## AI

`worker/worker.js` is a small Cloudflare Worker that uses Workers AI. It turns words or a photo into bill fields and stores nothing. Its address goes in `js/config.js` and in the `connect-src` rule in `app.html`. If it is missing, off, or over its daily limit, `js/reader.js` reads simple sentences without AI. The AI never does the maths.

## How it is built

Plain HTML, CSS and JavaScript modules. No build step and no server. Data stays in the browser's IndexedDB.

| File | Job |
| --- | --- |
| `js/core.js` | Money, tax, numbering, words. No page code, fully tested |
| `js/render.js` | Invoice layout and page breaks |
| `js/pdf.js` | PDF writer |
| `js/presets.js` | Trades, designs, labels |
| `js/store.js` | Saving, backup |
| `js/app.js` | Screens |

Run locally: `python3 -m http.server`, then open `http://localhost:8000`.
Run tests: `node --test tests/*.mjs`

When you change files, raise the version in `sw.js` so old offline copies are cleared.
