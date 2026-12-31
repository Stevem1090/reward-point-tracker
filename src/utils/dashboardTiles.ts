import { calculateBillTotalForPayPeriod, countDaysInMonth, getPaymentDay, getPayPeriodRange } from '@/utils/billCalculations';
import { currentPayPeriodKey } from '@/utils/committedSpending';
import { londonDate } from '../../supabase/functions/_shared/annualDates';
import type { Bill } from '@/types/bill';
import type { Task } from '@/hooks/useTasks';

/** Midnight (device time) on today's UK calendar day. */
export const londonDay = (now = new Date()) => new Date(`${londonDate(now)}T00:00:00`);

/**
 * Open tasks due today or earlier that belong on this person's dashboard: their own private tasks,
 * tasks assigned to them, and unassigned family tasks. A task left with someone who is no longer
 * in the family counts as unassigned.
 */
export function dashboardTasks<T extends Pick<Task, 'done' | 'due_at' | 'is_private' | 'owner_id' | 'assigned_to'>>(
  tasks: T[], userId: string | undefined, memberIds: string[] = [], now = new Date(),
): T[] {
  if (!userId) return [];
  const today = londonDate(now);
  return tasks
    .filter((t) => !t.done && !!t.due_at && londonDate(new Date(t.due_at)) <= today)
    .filter((t) => {
      if (t.is_private) return t.owner_id === userId;
      const departed = !!t.assigned_to && memberIds.length > 0 && !memberIds.includes(t.assigned_to);
      return !t.assigned_to || t.assigned_to === userId || departed;
    })
    .sort((a, b) => Date.parse(a.due_at!) - Date.parse(b.due_at!));
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const localDay = (value: string) => new Date(`${value.slice(0, 10)}T00:00:00`);

/** Every payment of a bill from one day to another, both included. */
function paymentDates(bill: Bill, from: Date, to: Date): Date[] {
  const last = bill.expiry_date && localDay(bill.expiry_date) < to ? localDay(bill.expiry_date) : to;
  const dates: Date[] = [];
  for (const d = new Date(from); d <= last; d.setDate(d.getDate() + 1)) {
    const due =
      bill.frequency === 'daily' ||
      (bill.frequency === 'weekly' && !!bill.weekly_days?.includes(WEEKDAYS[d.getDay()])) ||
      (bill.frequency === 'monthly' &&
        d.getDate() === Math.min(getPaymentDay(bill), countDaysInMonth(d.getFullYear(), d.getMonth()))) ||
      ((bill.frequency === 'yearly' || bill.frequency === 'one-time') &&
        !!bill.payment_date && localDay(bill.payment_date).getTime() === d.getTime());
    if (due) dates.push(new Date(d));
  }
  return dates;
}

export interface BillLeft { bill: Bill; amount: number; dates: Date[] }

/** This pay period's total for one account, and what is still to be paid from today (included) onwards. */
export function dashboardBills(bills: Bill[], accountId: string, now = new Date()) {
  const today = londonDay(now);
  const periodKey = currentPayPeriodKey(today);
  const [year, month] = periodKey.split('-').map(Number);
  const { startDate, endDate } = getPayPeriodRange(year, month - 1);

  let total = 0;
  const left: BillLeft[] = [];
  for (const bill of bills) {
    if (!bill.active || bill.account_id !== accountId) continue;
    const { totalAmount, paymentCount } = calculateBillTotalForPayPeriod(bill, startDate, endDate, periodKey);
    total += totalAmount;
    if (!totalAmount) continue;
    const dates = paymentDates(bill, today, endDate);
    // "Custom" bills have no payment dates, so they stay outstanding until the period ends.
    const undated = bill.frequency === 'custom' || paymentCount === 0;
    // A one-month change covers the whole period, so share it evenly across that period's payments.
    const amount = undated ? totalAmount : (totalAmount * dates.length) / paymentCount;
    if (amount > 0) left.push({ bill, amount, dates });
  }
  left.sort((a, b) => (a.dates[0]?.getTime() ?? Infinity) - (b.dates[0]?.getTime() ?? Infinity) || a.bill.name.localeCompare(b.bill.name));
  return { periodKey, total, left, leftTotal: left.reduce((sum, x) => sum + x.amount, 0) };
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export type DinnerRow = { day_of_week: string; meal_name: string; meal_type: string | null; status: string };

/** Monday to Sunday with each day's dinner name, or null when nothing is planned. */
export const weekDinners = (meals: DinnerRow[]) =>
  DAYS.map((day) => ({
    day,
    dinner:
      meals
        .filter((m) => m.day_of_week.toLowerCase() === day.toLowerCase() && (m.meal_type || 'dinner') === 'dinner')
        .filter((m) => m.status !== 'skipped' && m.status !== 'rejected' && m.meal_name.trim())
        .map((m) => m.meal_name.trim())
        .join(' & ') || null,
  }));
