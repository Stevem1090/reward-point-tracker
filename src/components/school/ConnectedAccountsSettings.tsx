import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { Link2, Mail, Unplug } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { SchoolIntegration, useSchoolFamily } from '@/hooks/useSchoolEvents';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { DEFAULT_SCHOOL_AI_CONTEXT, accountConnectionUpdate, parseSenderFilters } from '@/utils/schoolAccountSettings';

const providerNames: Record<string, string> = { outlook: 'Outlook', gmail: 'Gmail' };

function SharedInstructions({ familyId, editable }: { familyId: string; editable: boolean }) {
  const [notes, setNotes] = useState(DEFAULT_SCHOOL_AI_CONTEXT);
  const [dirty, setDirty] = useState(false);
  const qc = useQueryClient();
  const { toast } = useToast();
  const settings = useQuery({
    queryKey: ['school', 'shared-settings', familyId],
    queryFn: async () => {
      const { data, error } = await supabase.from('family_school_settings').select('ai_context_notes')
        .eq('family_id', familyId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (!dirty && settings.data) setNotes(settings.data.ai_context_notes);
  }, [dirty, settings.data]);

  const save = useMutation({
    mutationFn: async () => {
      if (!editable) throw new Error('Only family masters can edit school summary instructions.');
      if (!notes.trim()) throw new Error('Add a short school context note for the AI.');
      const { error } = await supabase.from('family_school_settings').upsert({
        family_id: familyId,
        ai_context_notes: notes.trim(),
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      setDirty(false);
      toast({ title: 'School summary instructions saved' });
      await qc.invalidateQueries({ queryKey: ['school'] });
    },
    onError: (error: Error) => toast({ title: 'Could not save instructions', description: error.message, variant: 'destructive' }),
  });

  return (
    <section className="space-y-3 rounded-lg border bg-soft-primary/40 p-4">
      <div>
        <h3 className="font-semibold">School summary instructions</h3>
        <p className="mt-1 text-sm text-muted-foreground">One set of instructions for every connected email account.</p>
      </div>
      {settings.isError ? (
        <div role="alert">
          <p className="text-sm text-destructive">Could not load the shared instructions.</p>
          <Button variant="outline" className="mt-2 min-h-11" onClick={() => void settings.refetch()}>Retry</Button>
        </div>
      ) : settings.isLoading ? <p role="status" className="text-sm text-muted-foreground">Loading instructions…</p> : <>
        <Label htmlFor="school-ai-context">What should the AI look for?</Label>
        <Textarea
          id="school-ai-context"
          className="min-h-28 bg-background"
          value={notes}
          placeholder="Our child is in Year 3. Include whole-school and Year 3 notices."
          readOnly={!editable}
          disabled={save.isPending}
          onChange={(event) => { setNotes(event.target.value); setDirty(true); }}
        />
        {editable && <Button className="min-h-11" disabled={!dirty || save.isPending} onClick={() => save.mutate()}>
          {save.isPending ? 'Saving…' : 'Save instructions'}
        </Button>}
      </>}
    </section>
  );
}

function IntegrationEditor({ integration, editable }: { integration: SchoolIntegration; editable: boolean }) {
  const [scanning, setScanning] = useState(integration.scan_emails);
  const [senders, setSenders] = useState(integration.monitored_senders.length ? integration.monitored_senders.join('\n') : '@schoolcomms.com');
  const [dirty, setDirty] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const qc = useQueryClient();
  const { toast } = useToast();
  const name = providerNames[integration.provider] ?? integration.provider;
  const enabled = integration.enabled;
  const accountEmail = integration.account_email;
  const refresh = () => qc.invalidateQueries({ queryKey: ['school'] });
  const failure = (error: Error) => toast({ title: 'School account update failed', description: error.message, variant: 'destructive' });

  useEffect(() => {
    if (!dirty) {
      setScanning(integration.scan_emails);
      setSenders(integration.monitored_senders.length ? integration.monitored_senders.join('\n') : '@schoolcomms.com');
    }
  }, [dirty, integration.monitored_senders, integration.scan_emails]);

  const save = useMutation({
    mutationFn: async () => {
      if (!editable) throw new Error('Only family masters can edit accounts.');
      const senderList = parseSenderFilters(senders);
      if (scanning && !senderList.length) throw new Error('Add at least one sender filter before turning on scanning.');
      const { error } = await supabase.from('family_integrations').update({
        scan_emails: scanning,
        scan_calendar: false,
        monitored_senders: senderList,
      }).eq('id', integration.id).eq('family_id', integration.family_id);
      if (error) throw error;
    },
    onSuccess: async () => {
      setDirty(false);
      toast({ title: `${name} email settings saved` });
      await refresh();
    },
    onError: failure,
  });

  const setConnection = useMutation({
    mutationFn: async (connect: boolean) => {
      if (!editable) throw new Error('Only family masters can connect or disconnect accounts.');
      const { error } = await supabase.from('family_integrations').update(accountConnectionUpdate(connect))
        .eq('id', integration.id).eq('family_id', integration.family_id);
      if (error) throw error;
      return connect;
    },
    onSuccess: async (connect) => {
      setConfirmDisconnect(false);
      setDirty(false);
      setScanning(false);
      toast({
        title: connect ? `${name} enabled` : `${name} disconnected`,
        description: connect ? 'Turn on email scanning and save when you are ready.' : 'Existing school events and actions have been kept.',
      });
      await refresh();
    },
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

  const busy = save.isPending || scan.isPending || setConnection.isPending;
  const scanningStatus = !enabled ? 'Not included in school summaries'
    : integration.paused_reason ? 'Scanning paused'
      : integration.scan_emails ? 'Scanning school emails' : 'Email scanning off';

  return (
    <section className="min-w-0 space-y-4 rounded-lg border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-soft-primary text-primary">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold">{name}</h3>
            <p className="break-all text-sm text-foreground">{accountEmail ?? 'Mailbox address unavailable'}</p>
            <p className="mt-1 text-xs text-muted-foreground">{scanningStatus}</p>
          </div>
        </div>
        <Badge variant={enabled ? 'default' : 'secondary'}>{enabled ? 'Enabled' : 'Not enabled'}</Badge>
      </div>

      {enabled ? <>
        <div className="flex min-h-11 items-center justify-between gap-4">
          <Label htmlFor={`${integration.id}-emails`} className="flex min-h-11 flex-1 items-center">Scan school emails</Label>
          <Switch
            id={`${integration.id}-emails`}
            className="shrink-0"
            checked={scanning}
            disabled={!editable || busy}
            onCheckedChange={(value) => { setScanning(value); setDirty(true); }}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${integration.id}-senders`}>Monitored senders</Label>
          <Textarea
            id={`${integration.id}-senders`}
            value={senders}
            readOnly={!editable}
            disabled={busy}
            onChange={(event) => { setSenders(event.target.value); setDirty(true); }}
          />
          <p className="text-sm text-muted-foreground">One email address or @domain per line.</p>
        </div>
        <div className="space-y-1 break-words text-sm text-muted-foreground">
          <p>Last scan: {integration.last_scanned_at ? new Date(integration.last_scanned_at).toLocaleString() : 'Not scanned yet'}</p>
          {integration.paused_reason && <p>Paused: {integration.paused_reason}</p>}
          {integration.last_error && <p className="text-destructive">Last error: {integration.last_error}</p>}
        </div>
        {editable && <div className="flex flex-wrap gap-2">
          <Button className="min-h-11" disabled={busy || !dirty} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : 'Save email settings'}</Button>
          <Button variant="outline" className="min-h-11" disabled={busy || dirty || !scanning} onClick={() => scan.mutate()}>
            {scan.isPending ? 'Scanning…' : integration.paused_reason ? 'Retry scan' : 'Scan now'}
          </Button>
          <Button variant="outline" className="min-h-11 text-destructive" disabled={busy || dirty} onClick={() => setConfirmDisconnect(true)}>
            <Unplug className="mr-2 h-4 w-4" aria-hidden="true" />Disconnect
          </Button>
          {dirty && <p className="w-full text-sm text-muted-foreground">Save your changes before scanning or disconnecting.</p>}
          {!dirty && !scanning && <p className="w-full text-sm text-muted-foreground">Turn on email scanning and save to include this account.</p>}
        </div>}
      </> : <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {accountEmail ? `${accountEmail} is already authorised. Enable it to include this mailbox in school summaries.` : 'This mailbox is already authorised. Enable it to include it in school summaries.'}
        </p>
        {editable && <Button variant="outline" className="min-h-11" disabled={busy} onClick={() => setConnection.mutate(true)}>
          <Link2 className="mr-2 h-4 w-4" aria-hidden="true" />{setConnection.isPending ? 'Enabling…' : 'Enable account'}
        </Button>}
      </div>}

      <AlertDialog open={confirmDisconnect} onOpenChange={(open) => { if (!setConnection.isPending) setConfirmDisconnect(open); }}>
        <AlertDialogContent className="w-[calc(100%-2rem)]">
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect {name}?</AlertDialogTitle>
            <AlertDialogDescription>This stops email scans and new school summaries from this account. Existing events and actions stay in your family hub.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={setConnection.isPending} className="min-h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="min-h-11 bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={setConnection.isPending}
              onClick={(event) => { event.preventDefault(); setConnection.mutate(false); }}
            >{setConnection.isPending ? 'Disconnecting…' : 'Disconnect'}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
        .in('provider', ['outlook', 'gmail']).order('provider');
      if (error) throw error;
      return data ?? [];
    },
  });
  const failed = family.isError || accounts.isError;
  const editable = family.data?.role === 'master';

  return (
    <Card>
      <CardHeader>
        <CardTitle>School email accounts</CardTitle>
        <CardDescription>These mailboxes are already authorised. Enable an account to include it in school summaries, then choose its email scanning settings.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button asChild variant="outline" className="min-h-11"><Link to="/school-digest">View daily school digest</Link></Button>
        {failed ? <div role="alert">
          <p>Could not load school email accounts.</p>
          <Button variant="outline" className="mt-2 min-h-11" onClick={() => { void family.refetch(); void accounts.refetch(); }}>Retry</Button>
        </div> : family.isLoading || accounts.isLoading ? <p role="status">Loading school email accounts…</p> : <>
          {!editable && <p className="text-sm text-muted-foreground">Only family masters can edit or scan school email accounts.</p>}
          {family.data && <SharedInstructions familyId={family.data.family_id} editable={editable} />}
          {!accounts.data?.length && <p className="text-sm text-muted-foreground">No school email accounts are set up for this family.</p>}
          {accounts.data?.map((integration) => <IntegrationEditor key={integration.id} integration={integration} editable={editable} />)}
        </>}
      </CardContent>
    </Card>
  );
}
