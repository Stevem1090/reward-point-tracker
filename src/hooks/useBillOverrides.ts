import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { BillOverride } from '@/types/bill';
import { toast } from '@/lib/toast';

export const useBillOverrides = (billId: string) => {
  const qc = useQueryClient();
  const key = ['bill-overrides', billId];

  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bill_overrides')
        .select('id, bill_id, pay_period, amount, note')
        .eq('bill_id', billId)
        .order('pay_period');
      if (error) throw error;
      return (data || []).map((o) => ({ ...o, amount: Number(o.amount) })) as BillOverride[];
    },
  });

  const save = useMutation({
    mutationFn: async (input: { pay_period: string; amount: number; note: string | null }) => {
      const { error } = await supabase
        .from('bill_overrides')
        .upsert({ bill_id: billId, ...input }, { onConflict: 'bill_id,pay_period' });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Month change saved');
      qc.invalidateQueries({ queryKey: key });
    },
    onError: () => toast.error('Could not save the month change'),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('bill_overrides').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Month change removed');
      qc.invalidateQueries({ queryKey: key });
    },
    onError: () => toast.error('Could not remove the month change'),
  });

  return { overrides: query.data || [], loading: query.isLoading, failed: query.isError, save, remove };
};
