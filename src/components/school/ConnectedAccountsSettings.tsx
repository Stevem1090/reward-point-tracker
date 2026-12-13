import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { SchoolIntegration, useSchoolFamily } from '@/hooks/useSchoolEvents';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

const names: Record<string, string> = { outlook: 'Outlook', gmail: 'Gmail', google_calendar: 'Google Calendar' };
const validSender = (value: string) => /^@[a-z0-9.-]+\.[a-z]{2,}$/i.test(value) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

function IntegrationEditor({ integration, editable }: { integration: SchoolIntegration; editable: boolean }) {
  const [enabled, setEnabled] = useState(integration.enabled);
  const [emails, setEmails] = useState(integration.scan_emails);
  const [calendar, setCalendar] = useState(integration.scan_calendar);
  const [senders, setSenders] = useState(integration.monitored_senders.length ? integration.monitored_senders.join('\n') : '@schoolcomms.com');
  const [notes, setNotes] = useState(integration.ai_context_notes);
  const [dirty, setDirty] = useState(false);
  const qc = useQueryClient();
  const { toast } = useToast();
  const isMail = integration.provider !== 'google_calendar';
  const supportsCalendar = integration.provider === 'outlook' || integration.provider === 'google_calendar';
  const refresh = () => qc.invalidateQueries({ queryKey: ['school'] });
  const failure = (error: Error) => toast({ title: 'Connected account update failed', description: error.message, variant: 'destructive' });

  const save = useMutation({
    mutationFn: async () => {
      if (!editable) throw new Error('Only family masters can edit accounts.');
      const senderList = [...new Set(senders.split(/[\n,]+/).map((s) => s.trim().toLowerCase()).filter(Boolean))];
      if (isMail && senderList.some((sender) => !validSender(sender))) throw new Error('Use complete email addresses or @domain filters, one per line.');
      if (!notes.trim()) throw new Error('Add a short Year 3 context note for the AI.');
      const { error } = await supabase.from('family_integrations').update({
        enabled, scan_emails: isMail ? emails : false, scan_calendar: supportsCalendar ? calendar : false,
        monitored_senders: isMail ? senderList : integration.monitored_senders,
        ai_context_notes: notes.trim(),
      }).eq('id', integration.id).eq('family_id', integration.family_id);
      if (error) throw error;
    },
    onSuccess: async () => { setDirty(false); toast({ title: 'Connected account saved' }); await refresh(); },
    onError: failure,
  });

  const scan = useMutation({
    mutationFn: async () => {
      if (!editable) throw new Error('Only family masters can scan accounts.');
      const { data, error } = await supabase.functions.invoke('scan-connected-emails', { body: { integration_id: integration.id } });
      if (error) {
        if (error instanceof FunctionsHttpError) {
          const body = await error.context.json().catch(() => null);
          throw new Error(body?.details ?? body?.error ?? error.message);
        }
        throw error;
      }
      if (data?.error) throw new Error(String(data.details ?? data.error));
      return data?.results?.[0];
    },
    onSuccess: async (result) => {
      toast({ title: 'Scan finished', description: `${result?.emails ?? 0} emails checked; ${result?.events ?? 0} events added or updated.` });
      await refresh();
    },
    onError: failure,
  });

  const busy = save.isPending || scan.isPending;
  const toggle = (id: string, title: string, checked: boolean, change: (value: boolean) => void) => (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <Label htmlFor={id} className="flex min-h-11 flex-1 items-center">{title}</Label>
      <Switch id={id} className="shrink-0" checked={checked} disabled={!editable || busy} onCheckedChange={(value) => { change(value); setDirty(true); }} />
    </div>
  );

  return (
    <section className="min-w-0 space-y-3 rounded-lg border p-4">
      <h3 className="font-semibold">{names[integration.provider] ?? integration.provider} — connected</h3>
      {toggle(`${integration.id}-enabled`, 'Enabled', enabled, setEnabled)}
      {isMail && toggle(`${integration.id}-emails`, 'Scan school emails', emails, setEmails)}
      {supportsCalendar && toggle(`${integration.id}-calendar`, 'Scan calendar', calendar, setCalendar)}
      {isMail && <div className="space-y-2">
        <Label htmlFor={`${integration.id}-senders`}>Monitored senders</Label>
        <Textarea id={`${integration.id}-senders`} value={senders} readOnly={!editable} disabled={busy} onChange={(event) => { setSenders(event.target.value); setDirty(true); }} />
        <p className="text-sm text-muted-foreground">One email address or @domain per line. The initial filter is @schoolcomms.com.</p>
      </div>}
      <div className="space-y-2">
        <Label htmlFor={`${integration.id}-context`}>Year 3 AI context</Label>
        <Textarea id={`${integration.id}-context`} value={notes} placeholder="Our child is in Year 3. Include whole-school and Year 3 notices." readOnly={!editable} disabled={busy} onChange={(event) => { setNotes(event.target.value); setDirty(true); }} />
      </div>
      <div className="space-y-1 break-words text-sm text-muted-foreground">
        <p>Last scan: {integration.last_scanned_at ? new Date(integration.last_scanned_at).toLocaleString() : 'Not scanned yet'}</p>
        {integration.paused_reason && <p>Paused: {integration.paused_reason}</p>}
        {integration.last_error && <p className="text-destructive">Last error: {integration.last_error}</p>}
      </div>
      {editable && <div className="flex flex-wrap gap-2">
        <Button className="min-h-11" disabled={busy || !dirty} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : 'Save'}</Button>
        <Button variant="outline" className="min-h-11" disabled={busy || dirty || !enabled} onClick={() => scan.mutate()}>{scan.isPending ? 'Scanning…' : integration.paused_reason ? 'Retry scan' : 'Scan now'}</Button>
        {dirty && <p className="w-full text-sm text-muted-foreground">Save your changes before scanning.</p>}
      </div>}
    </section>
  );
}

export default function ConnectedAccountsSettings() {
  const family = useSchoolFamily();
  const accounts = useQuery({
    queryKey: ['school', 'integrations', family.data?.family_id],
    enabled: !!family.data,
    queryFn: async () => {
      const { data, error } = await supabase.from('family_integrations').select('*').eq('family_id', family.data!.family_id)
        .in('provider', ['outlook', 'gmail', 'google_calendar']).order('provider');
      if (error) throw error;
      return data ?? [];
    },
  });
  const failed = family.isError || accounts.isError;
  return (
    <Card>
      <CardHeader><CardTitle>Connected school accounts</CardTitle><CardDescription>Capture school events and actions from your connected email and calendars.</CardDescription></CardHeader>
      <CardContent className="space-y-4">
        <Button asChild variant="outline" className="min-h-11"><Link to="/school-digest">View daily school digest</Link></Button>
        {failed ? <div role="alert"><p>Could not load connected accounts.</p><Button variant="outline" className="mt-2 min-h-11" onClick={() => { void family.refetch(); void accounts.refetch(); }}>Retry</Button></div>
          : family.isLoading || accounts.isLoading ? <p role="status">Loading connected accounts…</p> : <>
            {family.data?.role !== 'master' && <p className="text-sm text-muted-foreground">Only family masters can edit or scan connected accounts.</p>}
            {!accounts.data?.length && <p className="text-sm text-muted-foreground">No connected-account settings were found for this family.</p>}
            {accounts.data?.map((integration) => <IntegrationEditor key={integration.id} integration={integration} editable={family.data?.role === 'master'} />)}
          </>}
      </CardContent>
    </Card>
  );
}
