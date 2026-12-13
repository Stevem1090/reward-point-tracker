import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ChevronRight, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useSchoolEvents, useSchoolFamily, useSchoolMutations } from '@/hooks/useSchoolEvents';
import { formatSchoolDate, groupSchoolEvents, safeSchoolLink, schoolEventWindow } from '@/utils/schoolEvents';
import SchoolActionButton from './SchoolActionButton';

const modalClass = '[&>button:last-child]:min-h-11 [&>button:last-child]:min-w-11';

export default function SchoolEventsWidget() {
  const [now, setNow] = useState(() => new Date());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const family = useSchoolFamily();
  const window = schoolEventWindow(now);
  const query = useSchoolEvents(family.data?.family_id, window.startDate, window.endDate);
  const { remove } = useSchoolMutations();
  useEffect(() => {
    const timer = globalThis.setInterval(() => setNow(new Date()), 60_000);
    return () => globalThis.clearInterval(timer);
  }, []);
  const events = query.data?.events ?? [];
  const actions = query.data?.actions ?? [];
  const today = events.filter((event) => event.event_date === window.startDate);
  const todayActions = actions.filter((action) => today.some((event) => event.id === action.event_id));
  const selected = events.find((event) => event.id === selectedId);
  const selectedActions = actions.filter((action) => action.event_id === selectedId);
  const failed = family.isError || query.isError;
  const loading = family.isLoading || query.isLoading;
  const sourceLink = safeSchoolLink(selected?.source_web_link ?? null);

  return (
    <>
      <Sheet>
        <SheetTrigger asChild>
          <button type="button" className="group flex h-[154px] min-w-0 flex-col overflow-hidden rounded-lg border bg-card p-4 text-left text-card-foreground shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5">
            <span className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 font-bold"><CalendarDays className="h-5 w-5 text-kid-blue" />School today</span><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" /></span>
            <span className="mt-2 flex flex-wrap gap-1"><Badge variant="secondary">{today.length} event{today.length === 1 ? '' : 's'}</Badge>{todayActions.length > 0 && <Badge variant="outline">{todayActions.length} action{todayActions.length === 1 ? '' : 's'}</Badge>}</span>
            <span className="mt-2 min-h-0 flex-1 overflow-hidden text-sm text-muted-foreground">
              {failed ? 'Could not load events. Open to retry.' : loading ? 'Loading…' : !today.length ? 'No school events today.' : today.slice(0, 2).map((event) => <span key={event.id} className="block truncate">{event.title}</span>)}
            </span>
            <span className="mt-1 text-xs font-medium text-kid-blue">Open through {new Date(`${window.endDate}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
          </button>
        </SheetTrigger>
        <SheetContent side="bottom" className={`flex h-[90dvh] flex-col overflow-hidden ${modalClass}`}>
          <SheetHeader className="shrink-0 pr-10"><SheetTitle>School events</SheetTitle><SheetDescription>Today through {formatSchoolDate(window.endDate)}</SheetDescription></SheetHeader>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain pb-6">
            <Button asChild variant="outline" className="min-h-11"><Link to="/school-digest">Daily school digest</Link></Button>
            {failed ? <div role="alert"><p>Could not load school events.</p><Button className="mt-2 min-h-11" variant="outline" onClick={() => { void family.refetch(); void query.refetch(); }}>Retry</Button></div>
              : loading ? <p role="status">Loading school events…</p>
              : !events.length ? <p className="text-muted-foreground">No school events in this period.</p>
              : groupSchoolEvents(events).map(([date, dayEvents]) => <section key={date} className="space-y-2">
                <h3 className="font-semibold">{formatSchoolDate(date)}</h3>
                {dayEvents.map((event) => <button key={event.id} className="block min-h-11 w-full min-w-0 space-y-2 rounded-lg border bg-card p-4 text-left hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setSelectedId(event.id)}>
                  <span className="block break-words font-medium">{event.title}</span>
                  {event.start_at && <span className="block text-sm text-muted-foreground">{new Date(event.start_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>}
                  <span className="flex flex-wrap gap-2">{event.category && <Badge variant="outline">{event.category}</Badge>}<Badge variant="secondary">{actions.filter((action) => action.event_id === event.id).length} actions</Badge></span>
                </button>)}
              </section>)}
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) { setSelectedId(null); setConfirmDelete(false); } }}>
        <DialogContent className={`max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto break-words ${modalClass}`}>
          <DialogHeader className="pr-10"><DialogTitle className="leading-snug">{selected?.title}</DialogTitle><DialogDescription>{selected && formatSchoolDate(selected.event_date)}</DialogDescription></DialogHeader>
          {selected && <>
            <div className="space-y-1 text-sm text-muted-foreground">
              {selected.category && <p>Category: {selected.category}</p>}
              {selected.end_date && <p>End date: {formatSchoolDate(selected.end_date)}</p>}
              {selected.start_at && <p>Starts: {new Date(selected.start_at).toLocaleString()}</p>}
              {selected.end_at && <p>Ends: {new Date(selected.end_at).toLocaleString()}</p>}
            </div>
            <p className="whitespace-pre-wrap">{selected.description || 'No further description.'}</p>
            {sourceLink && <Button asChild variant="outline" className="min-h-11"><a href={sourceLink} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Open original email or event</a></Button>}
            <section className="space-y-3"><h3 className="font-semibold">Things to do or bring</h3>
              {!selectedActions.length && <p className="text-sm text-muted-foreground">No actions for this event.</p>}
              {selectedActions.map((action) => <div key={action.id} className="space-y-2 rounded-lg border p-3"><p>{action.description}</p>{action.due_date && <p className="text-sm text-muted-foreground">Due {formatSchoolDate(action.due_date)}</p>}<SchoolActionButton action={action} /></div>)}
            </section>
            <Button variant="destructive" className="min-h-11" onClick={() => setConfirmDelete(true)}>Delete event for family</Button>
          </>}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent className="w-[calc(100%-2rem)]"><AlertDialogHeader><AlertDialogTitle>Delete this school event?</AlertDialogTitle><AlertDialogDescription>This removes it for everyone in your family and stops it being captured again from the same email.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter>
          <AlertDialogCancel disabled={remove.isPending} className="min-h-11">Cancel</AlertDialogCancel>
          <Button variant="destructive" className="min-h-11" disabled={remove.isPending || !selectedId} onClick={() => { if (selectedId) remove.mutate(selectedId, { onSuccess: () => { setConfirmDelete(false); setSelectedId(null); } }); }}>{remove.isPending ? 'Deleting…' : 'Delete for family'}</Button>
        </AlertDialogFooter></AlertDialogContent>
      </AlertDialog>
    </>
  );
}
