import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useNow } from '@/hooks/useNow';
import type { Bill } from '@/types/bill';
import { periodLabel } from '@/utils/committedSpending';
import { dashboardBills, type BillLeft } from '@/utils/dashboardTiles';
import DashboardTile from './DashboardTile';

const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
const day = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const when = ({ dates }: BillLeft) =>
  !dates.length ? 'No set date' : dates.length === 1 ? day(dates[0]) : `${dates.length} left · next ${day(dates[0])}`;

export default function BillsTile() {
  const now = useNow();
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['dashboard-bills', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data: account, error } = await supabase
        .from('bill_accounts').select('id, name').eq('show_on_dashboard', true).maybeSingle();
      if (error) throw error;
      if (!account) return null;
      const bills = await supabase.from('bills').select('*, overrides:bill_overrides(*)').eq('account_id', account.id).eq('active', true);
      if (bills.error) throw bills.error;
      return { account, bills: bills.data as unknown as Bill[] };
    },
  });
  const result = query.data ? dashboardBills(query.data.bills, query.data.account.id, now) : null;

  return (
    <DashboardTile
      path="/bills"
      linkLabel="Open bills"
      loading={query.isLoading}
      failed={query.isError}
      onRetry={() => void query.refetch()}
      summary={result ? `${query.data!.account.name} · ${periodLabel(result.periodKey)}` : 'No account chosen'}
      more={result?.left.length ? (
        <ul className="mt-3">
          {result.left.map((item) => (
            <li key={item.bill.id} className="dashboard-bill-row flex items-center justify-between gap-3 border-t py-2">
              <span className="min-w-0">
                <span className="block break-words font-medium">{item.bill.name}</span>
                <span className="text-xs text-muted-foreground">{when(item)}</span>
              </span>
              <span className="shrink-0 font-medium">{gbp.format(item.amount)}</span>
            </li>
          ))}
        </ul>
      ) : undefined}
      moreLabel={`Show ${result?.left.length} left to pay`}
    >
      {result ? (
        <dl className="dashboard-bill-totals grid grid-cols-2 gap-3">
          <div>
            <dt className="text-xs text-muted-foreground">Total bills</dt>
            <dd className="text-lg font-bold">{gbp.format(result.total)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Left to pay</dt>
            <dd className="text-lg font-bold">{gbp.format(result.leftTotal)}</dd>
          </div>
        </dl>
      ) : (
        <p className="text-muted-foreground">Choose an account for this tile in the Bills settings.</p>
      )}
    </DashboardTile>
  );
}
