import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Sparkles } from 'lucide-react';
import { DAYS_OF_WEEK } from '@/types/meal';
import { StoredDayPlan, useDayGuidelines, useHouseholdMembers } from '@/hooks/useHousehold';
import { cn } from '@/lib/utils';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initial?: StoredDayPlan[] | null;
  busy?: boolean;
  onConfirm: (plan: StoredDayPlan[], notes: string) => void;
  onOpenSetup: () => void;
}

export function WhosInDialog({ open, onOpenChange, initial, busy, onConfirm, onOpenSetup }: Props) {
  const { data: members = [] } = useHouseholdMembers();
  const { data: guidelines } = useDayGuidelines();
  const [plan, setPlan] = useState<StoredDayPlan[]>([]);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open || !guidelines) return;
    setPlan(
      DAYS_OF_WEEK.map((day) => {
        const prev = initial?.find((d) => d.day === day);
        if (prev) return prev;
        const g = guidelines.find((x) => x.day_of_week === day)!;
        const ids = g.default_member_ids.length ? g.default_member_ids : members.map((m) => m.id);
        return { day, member_ids: ids.filter((id) => members.some((m) => m.id === id)), guideline: g.guideline, skip: g.skip };
      }),
    );
  }, [open, guidelines, members, initial]);

  const update = (day: string, patch: Partial<StoredDayPlan>) =>
    setPlan((p) => p.map((d) => (d.day === day ? { ...d, ...patch } : d)));

  const toggle = (day: string, id: string) => {
    const d = plan.find((x) => x.day === day)!;
    update(day, { member_ids: d.member_ids.includes(id) ? d.member_ids.filter((x) => x !== id) : [...d.member_ids, id] });
  };

  const daysToPlan = plan.filter((d) => !d.skip).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-lg max-h-[90dvh] overflow-y-auto overflow-x-hidden p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>Who's eating this week?</DialogTitle>
          <DialogDescription>Tap names to change who's in each night. Portions follow the headcount.</DialogDescription>
        </DialogHeader>

        {members.length === 0 && (
          <div className="rounded-lg border border-dashed p-3 text-sm">
            Add your family first so meals fit who's around.{' '}
            <button type="button" className="font-medium text-primary underline" onClick={onOpenSetup}>Set up family</button>
          </div>
        )}

        <div className="space-y-3 min-w-0">
          {plan.map((d) => (
            <div key={d.day} className={cn('rounded-lg border p-3 space-y-2 min-w-0', d.skip && 'opacity-60')}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{d.day}</span>
                <div className="flex items-center gap-2">
                  {!d.skip && <span className="text-xs text-muted-foreground">{d.member_ids.length || members.length || 4} eating</span>}
                  <Button type="button" size="sm" variant={d.skip ? 'secondary' : 'ghost'} className="min-h-[44px]"
                    onClick={() => update(d.day, { skip: !d.skip })}>
                    {d.skip ? 'Skipped' : 'Skip'}
                  </Button>
                </div>
              </div>
              {!d.skip && (
                <>
                  {members.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {members.map((m) => {
                        const on = d.member_ids.includes(m.id);
                        return (
                          <button key={m.id} type="button" aria-pressed={on} onClick={() => toggle(d.day, m.id)}
                            className={cn('min-h-[44px] rounded-full border px-4 text-sm transition-colors',
                              on ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-muted-foreground')}>
                            {m.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <Input value={d.guideline} placeholder="e.g. Both working – quick or slow cooker"
                    aria-label={`${d.day} guideline`} onChange={(e) => update(d.day, { guideline: e.target.value })} />
                </>
              )}
            </div>
          ))}
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything else this week? (optional)" rows={2} />
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={busy || daysToPlan === 0} onClick={() => onConfirm(plan, notes)} className="gap-2">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Plan {daysToPlan} dinner{daysToPlan === 1 ? '' : 's'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
