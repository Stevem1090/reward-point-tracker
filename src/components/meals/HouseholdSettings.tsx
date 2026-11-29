import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { DayGuideline, HouseholdMember, useDayGuidelines, useHouseholdMembers, useHouseholdMutations } from '@/hooks/useHousehold';

type Draft = Partial<HouseholdMember> & { name: string };
const EMPTY: Draft = { name: '', age: null, relationship: '', loves: '', dislikes: '', allergies: '', cooking_notes: '' };

function MemberForm({ initial, onDone }: { initial: Draft; onDone: () => void }) {
  const [d, setD] = useState<Draft>(initial);
  const { saveMember } = useHouseholdMutations();
  const set = (k: keyof Draft, v: any) => setD((x) => ({ ...x, [k]: v }));
  const save = async () => {
    if (!d.name.trim()) return toast.error('Add a name');
    try {
      await saveMember.mutateAsync({ ...d, name: d.name.trim(), age: d.age === null || (d.age as any) === '' ? null : Number(d.age) });
      onDone();
    } catch { toast.error('Could not save'); }
  };
  return (
    <div className="space-y-3 rounded-lg border p-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="col-span-2 space-y-1"><Label htmlFor="hm-name">Name</Label>
          <Input id="hm-name" value={d.name} onChange={(e) => set('name', e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="hm-rel">Relationship</Label>
          <Input id="hm-rel" placeholder="Dad, Mum, Son…" value={d.relationship ?? ''} onChange={(e) => set('relationship', e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="hm-age">Age</Label>
          <Input id="hm-age" type="number" inputMode="numeric" value={d.age ?? ''} onChange={(e) => set('age', e.target.value)} /></div>
      </div>
      <div className="space-y-1"><Label htmlFor="hm-loves">Loves</Label>
        <Textarea id="hm-loves" rows={2} value={d.loves ?? ''} onChange={(e) => set('loves', e.target.value)} /></div>
      <div className="space-y-1"><Label htmlFor="hm-dislikes">Doesn't like</Label>
        <Textarea id="hm-dislikes" rows={2} value={d.dislikes ?? ''} onChange={(e) => set('dislikes', e.target.value)} /></div>
      <div className="space-y-1"><Label htmlFor="hm-allergies">Allergies</Label>
        <Input id="hm-allergies" value={d.allergies ?? ''} onChange={(e) => set('allergies', e.target.value)} /></div>
      <div className="space-y-1"><Label htmlFor="hm-notes">Likes to cook / other notes</Label>
        <Textarea id="hm-notes" rows={2} value={d.cooking_notes ?? ''} onChange={(e) => set('cooking_notes', e.target.value)} /></div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onDone}>Cancel</Button>
        <Button onClick={save} disabled={saveMember.isPending}>{saveMember.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Save</Button>
      </div>
    </div>
  );
}

function DayGuidelinesEditor({ members }: { members: HouseholdMember[] }) {
  const { data } = useDayGuidelines();
  const { saveGuidelines } = useHouseholdMutations();
  const [rows, setRows] = useState<DayGuideline[]>([]);
  useEffect(() => { if (data) setRows(data); }, [data]);
  const update = (day: string, patch: Partial<DayGuideline>) => setRows((r) => r.map((x) => (x.day_of_week === day ? { ...x, ...patch } : x)));
  const save = async () => {
    try { await saveGuidelines.mutateAsync(rows); toast.success('Week saved'); } catch { toast.error('Could not save'); }
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Usual week</CardTitle>
        <CardDescription>Who normally eats each night and what the day needs. You can change it each week before planning.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {rows.map((r) => (
          <div key={r.day_of_week} className={cn('space-y-2 rounded-lg border p-3', r.skip && 'opacity-60')}>
            <div className="flex items-center justify-between">
              <span className="font-semibold">{r.day_of_week}</span>
              <Button size="sm" variant={r.skip ? 'secondary' : 'ghost'} className="min-h-[44px]" onClick={() => update(r.day_of_week, { skip: !r.skip })}>
                {r.skip ? 'Usually skipped' : 'Skip'}
              </Button>
            </div>
            {!r.skip && (
              <>
                {members.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {members.map((m) => {
                      const on = r.default_member_ids.length === 0 || r.default_member_ids.includes(m.id);
                      return (
                        <button key={m.id} type="button" aria-pressed={on}
                          onClick={() => {
                            const base = r.default_member_ids.length ? r.default_member_ids : members.map((x) => x.id);
                            update(r.day_of_week, { default_member_ids: on ? base.filter((x) => x !== m.id) : [...base, m.id] });
                          }}
                          className={cn('min-h-[44px] rounded-full border px-4 text-sm', on ? 'bg-primary text-primary-foreground border-primary' : 'text-muted-foreground')}>
                          {m.name}
                        </button>
                      );
                    })}
                  </div>
                )}
                <Input aria-label={`${r.day_of_week} guideline`} placeholder="e.g. Both working – quick or slow cooker"
                  value={r.guideline} onChange={(e) => update(r.day_of_week, { guideline: e.target.value })} />
              </>
            )}
          </div>
        ))}
        <Button className="w-full" onClick={save} disabled={saveGuidelines.isPending}>
          {saveGuidelines.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Save usual week
        </Button>
      </CardContent>
    </Card>
  );
}

export function HouseholdSettings() {
  const { data: members = [], isLoading } = useHouseholdMembers();
  const { deleteMember } = useHouseholdMutations();
  const [editing, setEditing] = useState<Draft | null>(null);

  return (
    <div className="space-y-4 min-w-0">
      <Card>
        <CardHeader>
          <CardTitle>Family</CardTitle>
          <CardDescription>The planner uses ages, likes and dislikes to fit each dinner to who's eating.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {isLoading && <Loader2 className="h-5 w-5 animate-spin" />}
          {members.map((m) => editing?.id === m.id ? (
            <MemberForm key={m.id} initial={editing} onDone={() => setEditing(null)} />
          ) : (
            <div key={m.id} className="flex items-start justify-between gap-2 rounded-lg border p-3 min-w-0">
              <div className="min-w-0 text-sm">
                <div className="font-semibold">{m.name}<span className="font-normal text-muted-foreground">{[m.relationship, m.age != null ? `${m.age}` : null].filter(Boolean).length ? ` · ${[m.relationship, m.age != null ? `age ${m.age}` : null].filter(Boolean).join(', ')}` : ''}</span></div>
                {m.loves && <div className="break-words text-muted-foreground">Loves: {m.loves}</div>}
                {m.dislikes && <div className="break-words text-muted-foreground">Doesn't like: {m.dislikes}</div>}
                {m.allergies && <div className="break-words text-destructive">Allergies: {m.allergies}</div>}
              </div>
              <div className="flex shrink-0">
                <Button size="icon" variant="ghost" className="h-11 w-11" aria-label={`Edit ${m.name}`} onClick={() => setEditing(m)}><Pencil className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" className="h-11 w-11" aria-label={`Remove ${m.name}`}
                  onClick={() => { if (confirm(`Remove ${m.name}?`)) deleteMember.mutate(m.id); }}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
          ))}
          {editing && !editing.id ? (
            <MemberForm initial={editing} onDone={() => setEditing(null)} />
          ) : (
            <Button variant="outline" className="w-full gap-2" onClick={() => setEditing({ ...EMPTY, sort_order: members.length })}>
              <Plus className="h-4 w-4" /> Add person
            </Button>
          )}
        </CardContent>
      </Card>
      <DayGuidelinesEditor members={members} />
    </div>
  );
}
