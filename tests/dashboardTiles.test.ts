import { describe, expect, it } from 'bun:test';
import { calculatePayPeriodTotal } from '../src/utils/billCalculations';
import { dashboardBills, dashboardTasks, weekDinners } from '../src/utils/dashboardTiles';
import type { Bill } from '../src/types/bill';

const bill = (over: Partial<Bill>): Bill => ({
  id: 'b', name: 'Bill', amount: 10, bill_type_id: null, account_id: 'bills', frequency: 'monthly',
  payment_day: 1, active: true, created_at: '', updated_at: '', ...over,
});
// Thursday 14 January 2027, inside the 27 Dec – 26 Jan period
const now = new Date('2027-01-14T12:00:00Z');
const run = (b: Bill, at = now) => dashboardBills([b], 'bills', at);

describe('dashboard bills', () => {
  it('drops monthly bills once their payment date has passed and keeps ones due today or later', () => {
    expect(run(bill({ payment_day: 1 }))).toMatchObject({ total: 10, leftTotal: 0 });
    expect(run(bill({ payment_day: 14 })).leftTotal).toBe(10);
    expect(run(bill({ payment_day: 20 })).leftTotal).toBe(10);
  });
  it('multiplies weekly bills by the weekdays left in the period', () => {
    const r = run(bill({ frequency: 'weekly', weekly_days: ['Tuesday', 'Wednesday'] }));
    expect(r.total).toBe(90); // Tue 29 Dec–26 Jan (5) + Wed 30 Dec–20 Jan (4)
    expect(r.leftTotal).toBe(30); // Tue 19, Wed 20, Tue 26
  });
  it('multiplies daily bills by the days left', () => {
    expect(run(bill({ frequency: 'daily' })).leftTotal).toBe(130);
  });
  it('only counts active bills paid from the chosen account', () => {
    expect(run(bill({ payment_day: 20, account_id: 'groceries' }))).toMatchObject({ total: 0, leftTotal: 0 });
    expect(run(bill({ payment_day: 20, active: false })).total).toBe(0);
  });
  it('shares a one-month change across that month\'s payments', () => {
    const overrides = [{ id: 'o', bill_id: 'b', pay_period: '2027-01', amount: 45 }];
    const r = run(bill({ frequency: 'weekly', weekly_days: ['Tuesday', 'Wednesday'], overrides }));
    expect(r).toMatchObject({ total: 45, leftTotal: 15 });
  });
  it('caps recurring payments at their expiry date', () => {
    expect(run(bill({ frequency: 'daily', expiry_date: '2027-01-16' }))).toMatchObject({ total: 210, leftTotal: 30 });
    expect(run(bill({ frequency: 'daily', expiry_date: '2026-12-20' }))).toMatchObject({ total: 0, leftTotal: 0 });
  });
  it('only leaves dated yearly and one-time bills with dates still ahead', () => {
    expect(run(bill({ frequency: 'yearly', payment_date: '2027-01-20' })).leftTotal).toBe(10);
    expect(run(bill({ frequency: 'one-time', payment_date: '2027-01-05' }))).toMatchObject({ total: 10, leftTotal: 0 });
    expect(run(bill({ frequency: 'one-time', payment_date: '2027-01-27' })).total).toBe(0);
  });
  it('keeps undated custom bills outstanding instead of inventing dates', () => {
    const r = run(bill({ frequency: 'custom', custom_count: 4 }));
    expect(r).toMatchObject({ total: 40, leftTotal: 40 });
    expect(r.left[0].dates).toEqual([]);
  });
  it('starts the next period on the 27th', () => {
    expect(run(bill({}), new Date('2026-12-31T12:00:00Z'))).toMatchObject({ periodKey: '2027-01', leftTotal: 10 });
  });
  it('never has more left than the total on the first day of a period', () => {
    for (let m = 0; m < 12; m++)
      for (const b of [bill({ frequency: 'daily' }), bill({ payment_day: 31 }), bill({ frequency: 'weekly', weekly_days: ['Sunday'] })]) {
        const r = run(b, new Date(Date.UTC(2027, m, 27, 12)));
        expect(r.leftTotal).toBe(r.total);
      }
  });
  it('counts a dated bill on the last day of a summer period', () => {
    expect(calculatePayPeriodTotal([bill({ frequency: 'one-time', payment_date: '2027-07-26' })], 2027, 6).grandTotal).toBe(10);
  });
});

describe('dashboard tasks', () => {
  const task = (id: string, over = {}) => ({ id, done: false, due_at: '2027-01-14T18:00:00Z', is_private: false, owner_id: 'other', assigned_to: null as string | null, ...over });
  const ids = (list: ReturnType<typeof task>[]) => dashboardTasks(list, 'me', ['me', 'other'], now).map((t) => t.id);
  it('shows today and overdue, but not done, undated or future tasks', () => {
    expect(ids([task('today'), task('late', { due_at: '2027-01-10T09:00:00Z' }), task('future', { due_at: '2027-01-15T09:00:00Z' }), task('none', { due_at: null }), task('done', { done: true })])).toEqual(['late', 'today']);
  });
  it('only shows tasks meant for the signed-in person', () => {
    expect(ids([task('mine', { assigned_to: 'me' }), task('theirs', { assigned_to: 'other', owner_id: 'me' }), task('family'), task('my-private', { is_private: true, owner_id: 'me' }), task('their-private', { is_private: true })])).toEqual(['mine', 'family', 'my-private']);
  });
});

it('lists dinners Monday to Sunday without skipped, rejected or other meals', () => {
  const meal = (day_of_week: string, meal_name: string, over = {}) => ({ day_of_week, meal_name, meal_type: 'dinner', status: 'approved', ...over });
  const week = weekDinners([meal('Monday', 'Curry'), meal('Monday', 'Toast', { meal_type: 'breakfast' }), meal('Tuesday', 'Pie', { status: 'skipped' }), meal('Wednesday', 'Soup', { status: 'rejected' })]);
  expect(week.map((d) => d.dinner)).toEqual(['Curry', null, null, null, null, null, null]);
});
