// Fictional deliveries. All prices are whole currency units per pack.
// Rebuild from a journal so retry decisions survive a restart of the reducer.
import assert from 'node:assert/strict';
import { test } from 'node:test';

export function reconcile(events) {
  const receipts = new Map();
  let units = 0n;
  let total = 0n;
  for (const { id, packs, perPack, packPrice } of events) {
    if (typeof id !== 'string' || !id || id.trim() !== id)
      throw new TypeError('Missing or ambiguous delivery ID');
    if (![packs, perPack].every((n) => Number.isSafeInteger(n) && n > 0))
      throw new RangeError('Expected positive whole counts');
    if (typeof packPrice !== 'bigint' || packPrice < 0n)
      throw new RangeError('Expected nonnegative integer money');
    const prior = receipts.get(id);
    if (prior) {
      if (prior.packs !== packs || prior.perPack !== perPack || prior.packPrice !== packPrice)
        throw new Error('Conflicting delivery');
      continue;
    }
    receipts.set(id, { packs, perPack, packPrice });
    units += BigInt(packs) * BigInt(perPack);
    total += BigInt(packs) * packPrice;
  }
  return { deliveries: receipts.size, units, total };
}

const countDeliveries = (events) => reconcile(events).units;

const box = { id: 'demo-1', packs: 2, perPack: 6, packPrice: 1150n };
test('adds different pack sizes in single units', () => {
  assert.equal(
    countDeliveries([box, { id: 'demo-2', packs: 3, perPack: 1, packPrice: 250n }]),
    15n,
  );
});
test('a replay counts once', () => assert.equal(countDeliveries([box, box]), 12n));
test('same total with changed packaging is a conflict', () => {
  assert.throws(() => countDeliveries([box, { ...box, packs: 3, perPack: 4 }]), /Conflicting/);
});
test('rejects fractional packs', () => {
  assert.throws(() => countDeliveries([{ ...box, packs: 0.5 }]), RangeError);
});
test('avoids rounding large totals', () => {
  assert.equal(
    countDeliveries([{ ...box, packs: Number.MAX_SAFE_INTEGER }]),
    BigInt(Number.MAX_SAFE_INTEGER) * 6n,
  );
});

test('a journal replay and a retried last delivery have the same result', () => {
  const journal = [box, { id: 'demo-2', packs: 3, perPack: 1, packPrice: 250n }];
  const expected = { deliveries: 2, units: 15n, total: 3050n };
  assert.deepEqual(reconcile(journal), expected);
  assert.deepEqual(reconcile([...journal, journal.at(-1)]), expected);
});
test('a changed price on retry requires review', () => {
  assert.throws(() => reconcile([box, { ...box, packPrice: 1149n }]), /Conflicting/);
});
test('rejects floating-point money even on retry', () => {
  assert.throws(() => reconcile([box, { ...box, packPrice: 0.5 }]), RangeError);
});
test('totals remain exact past the safe number limit', () => {
  const packPrice = 9007199254740993n;
  assert.equal(reconcile([{ ...box, packPrice }]).total, 18014398509481986n);
});
