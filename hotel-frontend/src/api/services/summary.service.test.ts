import { describe, expect, it } from 'vitest';
import { dayIso } from '@/lib/dates';
import { billingApi } from './billing.service';
import { summaryApi } from './summary.service';

// The summaries replace numbers pages used to compute themselves; these guard
// that they still agree with the underlying lists.

describe('summaryApi (mock)', () => {
  it('payment summary adds up to its own breakdown and matches the list', async () => {
    const range = { from: dayIso(-30), to: dayIso(0) };
    const [summary, list] = await Promise.all([
      summaryApi.payments(range),
      billingApi.payments({ ...range, pageSize: 1 }),
    ]);

    const byMethodTotal = Object.values(summary.byMethod).reduce((acc, value) => acc + (value ?? 0), 0);
    expect(byMethodTotal).toBeCloseTo(summary.total, 2);
    expect(summary.cash + summary.card).toBeLessThanOrEqual(summary.total + 0.01);
    expect(summary.count).toBe(list.total);
  });

  it('open folio count matches the filtered folio list', async () => {
    const [summary, list] = await Promise.all([
      summaryApi.folios(),
      billingApi.folios({ status: 'open', pageSize: 1 }),
    ]);
    expect(summary.openCount).toBe(list.total);
    expect(summary.highBalanceCount).toBeLessThanOrEqual(summary.openCount);
  });

  it('inventory warehouse buckets cover every item', async () => {
    const summary = await summaryApi.inventory();
    const bucketed = Object.values(summary.byWarehouse).reduce((acc, bucket) => acc + bucket.itemCount, 0);
    expect(bucketed).toBe(summary.itemCount);
  });
});
