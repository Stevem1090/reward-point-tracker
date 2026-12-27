import { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Bill } from '@/types/bill';
import { useBillOverrides } from '@/hooks/useBillOverrides';
import { calculateBillTotalForPayPeriod, getPayPeriodRange } from '@/utils/billCalculations';
import { currentPayPeriodKey, periodLabel, shiftPeriod } from '@/utils/committedSpending';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const MONTHS_AHEAD = 24;

const monthName = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
};

/** What the bill normally costs in a pay period, ignoring any planned change. */
const usualTotal = (bill: Bill, key: string) => {
  const [y, m] = key.split('-').map(Number);
  const { startDate, endDate } = getPayPeriodRange(y, m - 1);
  return calculateBillTotalForPayPeriod({ ...bill, overrides: [] }, startDate, endDate).totalAmount;
};

export const BillOverrides = ({ bill }: { bill: Bill }) => {
  const { overrides, loading, failed, save, remove } = useBillOverrides(bill.id);
  const current = currentPayPeriodKey();
  const periods = useMemo(
    () => Array.from({ length: MONTHS_AHEAD }, (_, i) => shiftPeriod(current, i)),
    [current]
  );
  const [period, setPeriod] = useState(() => shiftPeriod(current, 1));
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  const upcoming = overrides.filter((o) => o.pay_period >= current);
  const parsed = parseFloat(amount);
  const valid = amount.trim() !== '' && !isNaN(parsed) && parsed >= 0;

  const add = () => {
    if (!valid || save.isPending) return;
    save.mutate(
      { pay_period: period, amount: parsed, note: note.trim() || null },
      { onSuccess: () => { setAmount(''); setNote(''); } }
    );
  };

  // The section sits inside the bill form, so Enter must not submit the bill.
  const onEnter = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      add();
    }
  };

  return (
    <div className="space-y-3 rounded-lg border bg-soft-primary/40 p-3">
      <div>
        <h4 className="font-semibold">One-month changes</h4>
        <p className="text-sm text-muted-foreground">
          Pay a different amount in a single month. Every other month keeps the usual amount.
          These save straight away.
        </p>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {failed && <p className="text-sm text-destructive">Could not load the planned changes.</p>}

      {upcoming.length > 0 && (
        <ul className="divide-y rounded-md border bg-background">
          {upcoming.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <div className="min-w-0">
                <p className="font-medium">
                  {monthName(o.pay_period)} · £{o.amount.toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground break-words">
                  {periodLabel(o.pay_period)} · usually £{usualTotal(bill, o.pay_period).toFixed(2)}
                  {o.note ? ` · ${o.note}` : ''}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-11 w-11 shrink-0 text-destructive"
                aria-label={`Remove change for ${monthName(o.pay_period)}`}
                disabled={remove.isPending}
                onClick={() => remove.mutate(o.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-3">
        <div>
          <Label htmlFor="override_period">Month</Label>
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger id="override_period" className="bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {periods.map((key) => (
                <SelectItem key={key} value={key}>
                  {monthName(key)} ({periodLabel(key)})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="override_amount">Total for that month (£)</Label>
          <Input
            id="override_amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            className="bg-background"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onKeyDown={onEnter}
          />
          <p className="text-sm text-muted-foreground mt-1">
            Usually £{usualTotal(bill, period).toFixed(2)} in {monthName(period)}
          </p>
        </div>
        <div>
          <Label htmlFor="override_note">Note (optional)</Label>
          <Input
            id="override_note"
            className="bg-background"
            maxLength={120}
            placeholder="e.g. Summer holidays"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={onEnter}
          />
        </div>
        <Button type="button" variant="outline" disabled={!valid || save.isPending} onClick={add}>
          {save.isPending ? 'Saving…' : 'Add month change'}
        </Button>
      </div>
    </div>
  );
};
