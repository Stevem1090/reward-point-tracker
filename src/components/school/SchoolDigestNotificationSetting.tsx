import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';

export default function SchoolDigestNotificationSetting() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const key = ['school', 'digest-notifications', user?.id];
  const query = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('user_profiles').select('school_digest_notifications').eq('id', user!.id).single();
      if (error) throw error;
      return data.school_digest_notifications;
    },
  });
  const update = useMutation({
    mutationFn: async (value: boolean) => {
      if (!user) throw new Error('Sign in to update notifications.');
      const { error } = await supabase.from('user_profiles').update({ school_digest_notifications: value }).eq('id', user.id).select('id').single();
      if (error) throw error;
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: key }); toast({ title: 'School digest preference saved' }); },
    onError: (error: Error) => toast({ title: 'Could not save school digest preference', description: error.message, variant: 'destructive' }),
  });
  return (
    <div className="space-y-2 border-t pt-4">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <Label htmlFor="school-digest-notifications" className="flex min-h-11 flex-1 items-center">Daily school email summary</Label>
        <Switch id="school-digest-notifications" checked={query.data ?? false} disabled={!user || query.isLoading || query.isError || update.isPending} onCheckedChange={(value) => update.mutate(value)} />
      </div>
      <p className="text-sm text-muted-foreground">Your personal school-summary preference, independent of task notifications.</p>
      {query.isLoading && <p role="status" className="text-sm">Loading preference…</p>}
      {query.isError && <div role="alert"><p className="text-sm text-destructive">Could not load school-summary preference.</p><Button variant="outline" className="mt-2 min-h-11" onClick={() => void query.refetch()}>Retry</Button></div>}
    </div>
  );
}
