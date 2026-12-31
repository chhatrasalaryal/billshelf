import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../js/core.js';
const b = { id: 'b', credit: true, taxMode: 'gst', state: '29', currency: 'INR', cols: { qty: true, disc: true } };
const L = (qty, rate, tax, o) => ({ qty, rate, tax, ...o });
test('rounding', () => { assert.equal(C.round(1.005), 1.01); assert.equal(C.round(3 * 1.115), 3.35); assert.equal(C.round(-2.345), -2.35); });
test('intra-state splits CGST and SGST', () => { const c = C.calc({ pos: '29', lines: [L(2, 500, 18)] }, b); assert.deepEqual([c.taxable, c.cgst, c.sgst, c.igst, c.total], [1000, 90, 90, 0, 1180]); });
test('inter-state uses IGST', () => { const c = C.calc({ pos: '27', lines: [L(1, 999.99, 18)] }, b); assert.deepEqual([c.cgst, c.igst, c.total], [0, 180, 1179.99]); });
test('inclusive always adds back to the price', () => { for (let p = 1; p < 400; p++) for (const t of [5, 18, 40]) for (const pos of ['29', '27']) { const c = C.calc({ pos, inclusive: true, lines: [L(1, p + .37, t)] }, b); assert.equal(c.total, C.round(p + .37)); assert.equal(C.round(c.taxable + c.cgst + c.sgst + c.igst), c.total); } });
test('overall discount is shared before tax, no paisa lost', () => { const c = C.calc({ pos: '29', disc: '100', discType: 'amt', lines: [L(1, 100, 5), L(1, 100, 18), L(1, 100, 0)] }, b); assert.equal(c.taxable, 200); assert.equal(C.round(c.lines.reduce((s, l) => s + l.share, 0)), 100); });
test('line discount, charges, round off', () => { const c = C.calc({ pos: '29', round: true, charges: [{ label: 'Freight', amount: 50, tax: 18 }], lines: [L(3, 33.33, 18, { disc: 10 })] }, b); assert.equal(c.sub, 89.99); assert.equal(c.total, 165); assert.equal(C.round(c.taxable + c.tax + c.roundOff), 165); });
test('reverse charge is shown but not collected; LUT and composition charge none', () => {
  const l = [L(1, 1000, 18)]; let c = C.calc({ pos: '29', rcm: true, lines: l }, b); assert.deepEqual([c.tax, c.total], [180, 1000]);
  c = C.calc({ pos: '96', supply: 'lut', lines: l }, b); assert.equal(c.total, 1000); c = C.calc({ lines: l }, { ...b, composition: true }); assert.equal(c.total, 1000); });
test('multiply columns', () => { const c = C.calc({ lines: [L(4, 100, 0, { x: { a: '3', z: '2.5' } }), L(1, 10, 0, { x: { a: '' } })] }, { ...b, custom: [{ id: 'a', kind: 'multiply' }, { id: 'z', kind: 'multiply' }] }); assert.equal(c.total, 3010); });
test('VAT, JPY and KWD', () => { const v = { taxMode: 'single', cols: { qty: true } }; assert.equal(C.calc({ currency: 'GBP', lines: [L(1, 99.99, 20)] }, v).total, 119.99); assert.equal(C.calc({ currency: 'JPY', lines: [L(1, 999, 10)] }, v).total, 1099); assert.equal(C.calc({ currency: 'KWD', lines: [L(1, 1.2345, 0)] }, v).total, 1.235); });
test('words', () => { assert.equal(C.amountWords(12345678.5), 'Rupees One Crore Twenty Three Lakh Forty Five Thousand Six Hundred Seventy Eight and Fifty Paise Only'); assert.equal(C.amountWords(1234567.05, 'USD'), 'Dollars One Million Two Hundred Thirty Four Thousand Five Hundred Sixty Seven and Five Cents Only'); });
test('numbering continues, resets each financial year, honours a starting number', () => {
  const d = [{ bizId: 'b', type: 'inv', no: 'INV/26-27/009' }, { bizId: 'x', type: 'inv', no: 'INV/26-27/050' }];
  assert.equal(C.nextNumber(b, 'inv', '2027-01-01', d), 'INV/26-27/010'); assert.equal(C.nextNumber(b, 'inv', '2027-04-01', d), 'INV/27-28/001');
  assert.equal(C.nextNumber({ ...b, formats: { inv: 'A-{0125}' } }, 'inv', '2027-01-01', []), 'A-0125'); });
test('dates', () => { assert.equal(C.addPeriod('2027-01-31', 'monthly'), '2027-02-28'); assert.deepEqual(C.fyRange('2027-01-01'), ['2026-04-01', '2027-03-31']); });
test('GSTIN check digit', () => { assert.equal(C.gstinCheck('27AAPFU0939F1ZV'), ''); assert.notEqual(C.gstinCheck('27AAPFU0939F1ZA'), ''); });
test('status: part, credit note, overdue', () => {
  const d = { id: 'i', type: 'inv', status: 'issued', due: '2026-12-01', lines: [L(1, 100, 0)], payments: [{ amount: 40 }] };
  assert.equal(C.statusOf(d, b, [], '2027-01-01').key, 'overdue'); assert.equal(C.statusOf({ ...d, due: '' }, b, []).key, 'part');
  assert.equal(C.statusOf(d, b, [{ type: 'credit', fromId: 'i', status: 'issued', lines: [L(1, 60, 0)] }]).key, 'paid'); });
test('csv is safe and round-trips', () => { assert.match(C.csv([['=1+1', -5]]), /'=1\+1,-5/); assert.deepEqual(C.parseCsv('a,"b ""x"", c"\r\n1,2'), [['a', 'b "x", c'], ['1', '2']]); });
test('without credit a finished bill has no balance and is never overdue', () => { const s = C.statusOf({ id: 'i', type: 'inv', status: 'issued', due: '2020-01-01', lines: [L(1, 100, 0)] }, { ...b, credit: false }, []); assert.deepEqual([s.key, s.balance, s.total], ['issued', 0, 100]); });
