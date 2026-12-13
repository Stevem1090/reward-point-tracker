import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { useToast } from '@/hooks/use-toast';
import { parseDigestActions } from '@/utils/schoolEvents';

type Tables = Database['public']['Tables'];
export type SchoolEvent = Tables['family_captured_events']['Row'];
export type SchoolAction = Tables['family_event_actions']['Row'];
export type SchoolIntegration = Tables['family_integrations']['Row'];

export function useSchoolFamily() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['school', 'family', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('family_members').select('family_id, role').eq('user_id', user!.id).single();
      if (error) throw error;
      return data;
    },
  });
}

export function useSchoolEvents(familyId: string | undefined, startDate: string, endDate: string) {
  return useQuery({
    queryKey: ['school', 'events', familyId, startDate, endDate],
    enabled: !!familyId,
    queryFn: async () => {
      const { data: events, error } = await supabase.from('family_captured_events').select('*')
        .eq('family_id', familyId!).is('deleted_at', null).gte('event_date', startDate).lte('event_date', endDate)
        .order('event_date').order('start_at', { nullsFirst: true });
      if (error) throw error;
      const ids = (events ?? []).map((event) => event.id);
      if (!ids.length) return { events: [], actions: [] };
      const { data: actions, error: actionError } = await supabase.from('family_event_actions').select('*')
        .eq('family_id', familyId!).in('event_id', ids).is('deleted_at', null).order('due_date', { nullsFirst: false });
      if (actionError) throw actionError;
      return { events: events ?? [], actions: actions ?? [] };
    },
  });
}

export function useSchoolDigest(familyId: string | undefined, date: string) {
  return useQuery({
    queryKey: ['school', 'digest', familyId, date],
    enabled: !!familyId,
    queryFn: async () => {
      const { data: digest, error } = await supabase.from('daily_email_digests').select('*')
        .eq('family_id', familyId!).eq('digest_date', date).maybeSingle();
      if (error) throw error;
      const items = parseDigestActions(digest?.action_items);
      const ids = [...new Set(items.map((item) => item.action_id))];
      if (!ids.length) return { digest, items, actions: [] };
      const { data: actions, error: actionError } = await supabase.from('family_event_actions').select('*')
        .eq('family_id', familyId!).in('id', ids).is('deleted_at', null);
      if (actionError) throw actionError;
      return { digest, items, actions: actions ?? [] };
    },
  });
}

export function useSchoolMutations() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const refresh = async () => {
    await Promise.all([qc.invalidateQueries({ queryKey: ['school'] }), qc.invalidateQueries({ queryKey: ['tasks'] })]);
  };
  const failed = (error: Error) => toast({ title: 'School update failed', description: error.message, variant: 'destructive' });
  const convert = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.rpc('convert_event_action_to_task', { _action: id });
      if (error) throw error;
      return data;
    },
    onSuccess: async () => { toast({ title: 'Action added to tasks' }); await refresh(); },
    onError: failed,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('delete_captured_event', { _event: id });
      if (error) throw error;
    },
    onSuccess: async () => { toast({ title: 'Event removed for the family' }); await refresh(); },
    onError: failed,
  });
  const removeAction = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('delete_event_action', { _action: id });
      if (error) throw error;
    },
    onSuccess: async () => { toast({ title: 'Action removed' }); await refresh(); },
    onError: failed,
  });
  return { convert, remove, removeAction };
}
