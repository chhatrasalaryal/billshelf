// Starting points per trade. Everything here can be changed later in Setup.
const c = (id, label, kind = 'text') => ({ id, label, kind });
const f = (...l) => l.map(label => ({ label, value: '' }));
export const COLORS = ['#9E1B32', '#1F5F8B', '#1B6B4A', '#6B3FA0', '#B4470F', '#0F6E75', '#8A1C6B', '#3E4A5C', '#7A5B00', '#2E3FA8'];
export const UNITS = ['', 'pcs', 'nos', 'box', 'kg', 'g', 'ltr', 'ml', 'mtr', 'sq ft', 'sq mtr', 'hrs', 'days', 'months', 'trip', 'km', 'ton', 'dozen', 'set', 'pair', 'bag', 'plate', 'session'];
const base = { cols: { hsn: true, qty: true, disc: false, tax: true }, custom: [], fields: [], labels: {}, terms: '', template: 'ledger', unit: 'pcs' };
export const TRADES = {
  shop: { name: 'Shop or trading', ...base, terms: 'Goods once sold can be exchanged within 7 days with this invoice.' },
  wholesale: { name: 'Wholesale or manufacturing', ...base, cols: { ...base.cols, disc: true }, custom: [c('batch', 'Batch no.')], fields: f('PO number', 'E-way bill no.', 'Vehicle no.'), unit: 'box' },
  freelance: { name: 'Freelance or agency', ...base, template: 'clean', labels: { rate: 'Fee', item: 'Work' }, fields: f('Project'), unit: '' },
  consult: { name: 'Consultant or professional (CA, lawyer, architect)', ...base, template: 'letterhead', font: 'Martel', labels: { rate: 'Rate per hour', qty: 'Hours', item: 'Service' }, fields: f('Matter or project'), unit: 'hrs' },
  food: { name: 'Restaurant, café or catering', ...base, template: 'thermal', paper: '80mm', cols: { hsn: false, qty: true, disc: false, tax: true }, labels: { item: 'Dish' }, fields: f('Table no.'), terms: 'Thank you. Please visit again.', unit: '' },
  transport: { name: 'Transport or logistics', ...base, labels: { item: 'Trip', qty: 'Weight' }, custom: [c('from', 'From'), c('to', 'To')], fields: f('LR number', 'Vehicle no.', 'Driver'), unit: 'ton' },
  build: { name: 'Interiors or construction', ...base, custom: [c('len', 'Length', 'multiply'), c('wid', 'Width', 'multiply')], fields: f('Site address', 'Work order no.'), labels: { item: 'Work' }, unit: 'sq ft', template: 'band' },
  rent: { name: 'Rental or events', ...base, custom: [c('days', 'Days', 'multiply')], fields: f('Event date', 'Venue'), unit: '', template: 'band' },
  clinic: { name: 'Clinic or diagnostics', ...base, cols: { hsn: false, qty: true, disc: false, tax: false }, labels: { billTo: 'Patient', item: 'Treatment' }, fields: f('Doctor', 'Patient ID'), unit: '', template: 'clean' },
  teach: { name: 'Coaching or education', ...base, cols: { hsn: false, qty: false, disc: false, tax: false }, labels: { billTo: 'Student', item: 'Course or fee', amount: 'Fee' }, custom: [c('period', 'Period')], fields: f('Batch', 'Roll no.'), unit: '', template: 'stripe' },
  salon: { name: 'Salon, spa or fitness', ...base, template: 'stripe', cols: { hsn: false, qty: true, disc: true, tax: true }, labels: { item: 'Service' }, custom: [c('staff', 'Done by')], unit: '' },
  repair: { name: 'Repair or service workshop', ...base, fields: f('Vehicle or device', 'Serial or reg. no.', 'KM reading'), labels: { item: 'Part or service' }, unit: 'nos' },
  export: { name: 'Export', ...base, template: 'clean', fields: f('Port of loading', 'Final destination', 'IEC', 'Incoterm'), unit: 'pcs' },
  other: { name: 'Something else', ...base, template: 'clean', unit: '' },
};
export const TEMPLATES = { ledger: 'Ledger', clean: 'Clean', band: 'Band', stripe: 'Stripe', letterhead: 'Letterhead', compact: 'Compact', thermal: 'Till roll' };
export const FONTS = { 'IBM Plex Sans': 'Plain', Mukta: 'Soft', Martel: 'Classic' };
export const PAPERS = { A4: 'A4', Letter: 'US Letter', A5: 'A5', '80mm': 'Till roll, 80 mm', '58mm': 'Till roll, 58 mm' };
export const LABELS = { billTo: 'Bill to', shipTo: 'Ship to', no: 'Number', date: 'Date', due: 'Due date', valid: 'Valid until', pos: 'Place of supply', sno: 'No.', item: 'Item', hsn: 'HSN/SAC', qty: 'Qty', rate: 'Rate', disc: 'Disc %', tax: 'Tax %', amount: 'Amount', subtotal: 'Subtotal', discount: 'Discount', taxable: 'Taxable value', roundOff: 'Round off', total: 'Total', paid: 'Paid', credited: 'Credited', balance: 'Balance due', words: 'Amount in words', bank: 'Bank details', scan: 'Scan to pay by UPI', terms: 'Terms', notes: 'Notes', sign: 'Authorised signatory' };
export const HINDI = { billTo: 'ग्राहक', shipTo: 'डिलीवरी पता', no: 'क्रमांक', date: 'दिनांक', due: 'देय तिथि', valid: 'मान्य तिथि', pos: 'आपूर्ति स्थान', sno: 'क्र.', item: 'विवरण', qty: 'मात्रा', rate: 'दर', disc: 'छूट %', tax: 'कर %', amount: 'राशि', subtotal: 'उप-योग', discount: 'छूट', taxable: 'कर योग्य राशि', roundOff: 'राउंड ऑफ', total: 'कुल', paid: 'प्राप्त', balance: 'शेष राशि', words: 'राशि शब्दों में', bank: 'बैंक विवरण', scan: 'UPI से भुगतान करें', terms: 'शर्तें', notes: 'टिप्पणी', sign: 'अधिकृत हस्ताक्षर' };
export const SHOW = { logo: 'Logo', email: 'Email, phone and website', bank: 'Bank details', qr: 'UPI payment QR', words: 'Amount in words', hsnSummary: 'Tax summary by HSN/SAC', sign: 'Signature', terms: 'Terms', paid: 'Payments received' };

export const OLD_TERMS = 'Payment is due by the date shown above.';
export function newBiz(id, o = {}) {
  const t = TRADES[o.trade] || TRADES.other;
  return { id, name: '', trade: 'other', color: COLORS[0], currency: 'INR', taxMode: 'gst', state: '', taxId: '', address: '', email: '', phone: '', web: '', logo: '', signature: '', signName: '',
    composition: false, credit: false, inclusive: false, round: true, defaultTax: 0, taxLabel: 'VAT', fyStart: 4, dueDays: 15, formats: {}, titles: {}, bank: { name: '', acc: '', ifsc: '', branch: '' }, upi: '', notes: '', dateFormat: 'dmy',
    show: { logo: true, email: true, bank: true, qr: true, words: true, hsnSummary: false, sign: true, terms: true, paid: true }, paper: 'A4', font: 'IBM Plex Sans', ...structuredClone(t), ...o, name: o.name || '' };
}
