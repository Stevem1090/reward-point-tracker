import { describe, expect, it } from 'bun:test';
import { calculatePayPeriodTotal } from '../src/utils/billCalculations';
import type { Bill } from '../src/types/bill';

const bill = (over: Partial<Bill>): Bill => ({
  id: 'b1', name: 'Childcare', amount: 120, bill_type_id: null, frequency: 'monthly',
  payment_day: 1, active: true, created_at: '', updated_at: '', ...over,
});
const override = (pay_period: string, amount: number) => ({ id: 'o1', bill_id: 'b1', pay_period, amount });
const total = (b: Bill, year: number, month: number) => calculatePayPeriodTotal([b], year, month).grandTotal;

describe('one-month bill changes', () => {
  it('uses the changed amount only in the chosen month', () => {
    const b = bill({ overrides: [override('2027-08', 80)] });
    expect(total(b, 2027, 7)).toBe(80); // August 2027
    expect(total(b, 2027, 6)).toBe(120); // July
    expect(total(b, 2027, 8)).toBe(120); // September
  });

  it('replaces the whole month total for a bill paid several times', () => {
    const weekly = bill({ frequency: 'weekly', weekly_days: ['Monday'], amount: 50 });
    const usual = total(weekly, 2027, 7);
    expect(usual).toBeGreaterThan(150);
    expect(total({ ...weekly, overrides: [override('2027-08', 60)] }, 2027, 7)).toBe(60);
  });

  it('keeps the usual total alongside the change for the summary', () => {
    const calc = calculatePayPeriodTotal([bill({ overrides: [override('2027-08', 0)] })], 2027, 7).calculations[0];
    expect(calc.totalAmount).toBe(0);
    expect(calc.standardTotalAmount).toBe(120);
  });

  it('ignores a change on a one-time bill or a bill that has already stopped', () => {
    const oneTime = bill({ frequency: 'one-time', payment_date: '2027-03-05', overrides: [override('2027-08', 80)] });
    expect(total(oneTime, 2027, 7)).toBe(0);
    const stopped = bill({ expiry_date: '2027-06-30', overrides: [override('2027-08', 80)] });
    expect(total(stopped, 2027, 7)).toBe(0);
  });
});
