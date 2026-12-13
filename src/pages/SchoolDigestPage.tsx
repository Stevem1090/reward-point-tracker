import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useSchoolDigest, useSchoolFamily } from '@/hooks/useSchoolEvents';
import { formatSchoolDate, localDateKey, validSchoolDate } from '@/utils/schoolEvents';
import SchoolActionButton from '@/components/school/SchoolActionButton';

export default function SchoolDigestPage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('date');
  const date = validSchoolDate(requested) ? requested : localDateKey(new Date());
  const family = useSchoolFamily();
  const query = useSchoolDigest(family.data?.family_id, date);
  const failed = family.isError || query.isError;
  return (
    <div className="container mx-auto max-w-4xl space-y-6 px-4 pb-10">
      <header className="space-y-2"><h1 className="text-3xl font-bold">Daily school digest</h1><p className="text-muted-foreground">{formatSchoolDate(date)}</p></header>
      <div className="max-w-xs space-y-2">
        <Label htmlFor="digest-date">Digest date</Label>
        <Input id="digest-date" type="date" className="min-h-11" value={date} onChange={(event) => {
          if (!validSchoolDate(event.target.value)) return;
          const next = new URLSearchParams(params); next.set('date', event.target.value); setParams(next);
        }} />
        {requested && !validSchoolDate(requested) && <p role="status" className="text-sm text-muted-foreground">Invalid date; showing today.</p>}
      </div>
      {failed ? (
        <div role="alert"><p>Could not load this school digest.</p><Button variant="outline" className="mt-2 min-h-11" onClick={() => { void family.refetch(); void query.refetch(); }}>Retry</Button></div>
      ) : family.isLoading || query.isLoading ? <p role="status">Loading digest…</p> : !query.data?.digest ? (
        <Card><CardContent className="pt-6 text-muted-foreground">No school digest is available for this date. The next summary is prepared at 6pm when monitored emails arrived.</CardContent></Card>
      ) : (
        <>
          <Card><CardHeader><CardTitle>School summary</CardTitle><CardDescription>{query.data.digest.source_count} source{query.data.digest.source_count === 1 ? '' : 's'}</CardDescription></CardHeader><CardContent className="whitespace-pre-wrap break-words">{query.data.digest.summary_text}</CardContent></Card>
          <section className="min-w-0 space-y-3">
            <h2 className="text-xl font-semibold">Actions</h2>
            {!query.data.items.length ? <p className="text-muted-foreground">No action items in this digest.</p> : (
              <div className="overflow-x-auto rounded-lg border"><table className="w-full min-w-[420px] text-left text-sm">
                <caption className="sr-only">School digest action items</caption>
                <thead><tr className="border-b"><th scope="col" className="w-[62%] p-3">Action and due date</th><th scope="col" className="p-3">Task</th></tr></thead>
                <tbody>{query.data.items.map((item) => {
                  const current = query.data.actions.find((action) => action.id === item.action_id);
                  const due = current ? current.due_date : item.due_date;
                  return <tr key={item.action_id} className="border-b align-top last:border-0"><td className="space-y-1 break-words p-3"><p className="font-medium">{current?.description ?? item.description}</p>{item.event_title && <p className="text-muted-foreground">{item.event_title}</p>}<p className="text-muted-foreground">{due ? `Due ${formatSchoolDate(due)}` : 'No due date'}</p></td><td className="break-words p-3">{current ? <SchoolActionButton action={current} /> : <span className="text-muted-foreground">Action no longer available</span>}</td></tr>;
                })}</tbody>
              </table></div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
