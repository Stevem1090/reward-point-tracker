import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ChevronDown, ChevronRight, Trash2 } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useSchoolEvents, useSchoolFamily, useSchoolMutations, type SchoolAction, type SchoolEvent } from '@/hooks/useSchoolEvents';
import { formatSchoolDate, formatSchoolTime, groupSchoolEvents, schoolEventWindow } from '@/utils/schoolEvents';
import SchoolActionButton from './SchoolActionButton';

const modalClass = '[&>button:last-child]:min-h-11 [&>button:last-child]:min-w-11';

function SwipeToDelete({ onDelete, children }: { onDelete: () => void; children: ReactNode }) {
  const [offset, setOffset] = useState(0);
  const drag = useRef<{ x: number; y: number; base: number; horizontal: boolean | null } | null>(null);
  const reveal = 88;
  return (
    <div className="relative overflow-hidden">
      <button type="button" aria-label="Delete event for family" onClick={() => { setOffset(0); onDelete(); }}
        className="absolute inset-y-0 right-0 flex w-[88px] items-center justify-center bg-destructive text-destructive-foreground" tabIndex={offset ? 0 : -1}>
        <Trash2 className="h-5 w-5" />
      </button>
      <div
        className="relative bg-card transition-transform duration-200 touch-pan-y"
        style={{ transform: `translateX(${offset}px)`, transitionDuration: drag.current ? '0ms' : undefined }}
        onPointerDown={(e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; drag.current = { x: e.clientX, y: e.clientY, base: offset, horizontal: null }; }}
        onPointerMove={(e) => {
          const d = drag.current; if (!d) return;
          const dx = e.clientX - d.x; const dy = e.clientY - d.y;
          if (d.horizontal === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) d.horizontal = Math.abs(dx) > Math.abs(dy);
          if (d.horizontal) setOffset(Math.max(-reveal * 1.5, Math.min(0, d.base + dx)));
        }}
        onPointerUp={() => { const d = drag.current; drag.current = null; if (d?.horizontal) setOffset((o) => (o < -reveal / 2 ? -reveal : 0)); }}
        onPointerCancel={() => { drag.current = null; setOffset((o) => (o < -reveal / 2 ? -reveal : 0)); }}
        onClickCapture={(e) => { if (offset !== 0) { e.preventDefault(); e.stopPropagation(); setOffset(0); } }}
      >
        {children}
      </div>
    </div>
  );
}

function SchoolEventItem({ event, actions, onDelete }: { event: SchoolEvent; actions: SchoolAction[]; onDelete: () => void }) {
  const { removeAction } = useSchoolMutations();
  const description = event.description?.trim();
  const firstLine = description?.split(/\r?\n/).find((line) => line.trim())?.trim();
  const time = event.start_at ? formatSchoolTime(event.start_at) : '';

  return (
    <SwipeToDelete onDelete={onDelete}>
      <div className="px-4 py-3">
        <Collapsible>
          <CollapsibleTrigger className="group flex min-h-11 w-full min-w-0 items-start gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span className="min-w-0 flex-1">
              <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="min-w-0 break-words font-medium leading-snug">{event.title}</span>
                {time && <span className="shrink-0 text-sm font-medium text-muted-foreground">{time}</span>}
              </span>
              {firstLine && <span className="mt-1 block truncate text-sm text-muted-foreground group-data-[state=open]:hidden">{firstLine}</span>}
            </span>
            {(description || event.end_date) && <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />}
          </CollapsibleTrigger>
          {(description || event.end_date) && (
            <CollapsibleContent className="space-y-2 pt-1">
              {description && <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{description}</p>}
              {event.end_date && <p className="text-sm text-muted-foreground">Ends {formatSchoolDate(event.end_date)}</p>}
            </CollapsibleContent>
          )}
        </Collapsible>
        {actions.length > 0 && (
          <Accordion type="single" collapsible className="mt-1">
            <AccordionItem value="actions" className="border-0">
              <AccordionTrigger className="min-h-11 py-2 text-sm font-semibold text-primary hover:no-underline">
                {actions.length} Action{actions.length === 1 ? '' : 's'}
              </AccordionTrigger>
              <AccordionContent className="space-y-2 pb-1">
                {actions.map((action) => (
                  <div key={action.id} className="space-y-2 rounded-lg bg-muted/40 p-3">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-medium">{action.description}</p>
                        {action.due_date && <p className="text-sm text-muted-foreground">Due {formatSchoolDate(action.due_date)}</p>}
                      </div>
                      <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0 text-muted-foreground hover:text-destructive" aria-label="Remove action"
                        disabled={removeAction.isPending} onClick={() => removeAction.mutate(action.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <SchoolActionButton action={action} />
                  </div>
                ))}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        )}
      </div>
    </SwipeToDelete>
  );
}

export default function SchoolEventsWidget() {
  const [now, setNow] = useState(() => new Date());
  const [deleteId, setDeleteId] = useState<string | null>(null);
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
  const failed = family.isError || query.isError;
  const loading = family.isLoading || query.isLoading;

  return (
    <>
      <Sheet>
        <SheetTrigger asChild>
          <button type="button" className="group flex h-[154px] min-w-0 flex-col overflow-hidden rounded-lg border bg-card p-4 text-left text-card-foreground shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5">
            <span className="mb-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-soft-blue"><CalendarDays className="h-6 w-6 text-kid-blue" /></span>
            <span className="flex items-center justify-between gap-1"><span className="whitespace-nowrap text-base font-bold">School today</span><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" /></span>
            <span className="mt-1 whitespace-nowrap text-xs text-muted-foreground">{today.length} event{today.length === 1 ? '' : 's'} · {todayActions.length} action{todayActions.length === 1 ? '' : 's'}</span>
            <span className="mt-1 min-h-0 flex-1 overflow-hidden text-xs leading-4 text-muted-foreground">
              {failed ? 'Could not load events. Open to retry.' : loading ? 'Loading…' : !today.length ? 'No school events today.' : today.slice(0, 1).map((event) => <span key={event.id} className="block truncate">{event.title}</span>)}
            </span>
          </button>
        </SheetTrigger>
        <SheetContent side="bottom" className={`flex h-[90dvh] flex-col overflow-hidden p-4 sm:p-6 ${modalClass}`}>
          <SheetHeader className="shrink-0 pr-10 text-left"><SheetTitle>School events</SheetTitle><SheetDescription>Today through {formatSchoolDate(window.endDate)} · swipe an event left to delete</SheetDescription></SheetHeader>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain pb-6">
            <Button asChild variant="outline" className="min-h-11"><Link to="/school-digest">Daily school digest</Link></Button>
            {failed ? <div role="alert"><p>Could not load school events.</p><Button className="mt-2 min-h-11" variant="outline" onClick={() => { void family.refetch(); void query.refetch(); }}>Retry</Button></div>
              : loading ? <p role="status">Loading school events…</p>
              : !events.length ? <p className="text-muted-foreground">No school events in this period.</p>
              : groupSchoolEvents(events).map(([date, dayEvents]) => (
                <Card key={date} className="overflow-hidden">
                  <CardHeader className="border-b bg-soft-primary px-4 py-3"><CardTitle className="text-base leading-snug">{formatSchoolDate(date)}</CardTitle></CardHeader>
                  <CardContent className="divide-y p-0">
                    {dayEvents.map((event) => (
                      <SchoolEventItem
                        key={event.id}
                        event={event}
                        actions={actions.filter((action) => action.event_id === event.id)}
                        onDelete={() => setDeleteId(event.id)}
                      />
                    ))}
                  </CardContent>
                </Card>
              ))}
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleteId} onOpenChange={(open) => { if (!open && !remove.isPending) setDeleteId(null); }}>
        <AlertDialogContent className="w-[calc(100%-2rem)]"><AlertDialogHeader><AlertDialogTitle>Delete this school event?</AlertDialogTitle><AlertDialogDescription>This removes it for everyone in your family and stops it being captured again from the same email.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter>
          <AlertDialogCancel disabled={remove.isPending} className="min-h-11">Cancel</AlertDialogCancel>
          <Button variant="destructive" className="min-h-11" disabled={remove.isPending || !deleteId} onClick={() => { if (deleteId) remove.mutate(deleteId, { onSuccess: () => setDeleteId(null) }); }}>{remove.isPending ? 'Deleting…' : 'Delete for family'}</Button>
        </AlertDialogFooter></AlertDialogContent>
      </AlertDialog>
    </>
  );
}
