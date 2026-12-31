import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useNow } from '@/hooks/useNow';
import { cn } from '@/lib/utils';
import { londonDay, weekDinners } from '@/utils/dashboardTiles';
import { getWeekStartDate } from '@/utils/getWeekBounds';
import DashboardTile from './DashboardTile';

export default function MealsTile() {
  const today = londonDay(useNow());
  const { user } = useAuth();
  const weekStart = getWeekStartDate(today);
  const query = useQuery({
    // Under 'mealPlan' so every meal edit refreshes this tile too
    queryKey: ['mealPlan', weekStart, 'dashboard', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('meal_plans')
        .select('id, meals(day_of_week, meal_name, meal_type, status, sort_order)')
        .eq('week_start_date', weekStart)
        .order('sort_order', { referencedTable: 'meals' })
        .maybeSingle();
      if (error) throw error;
      return data?.meals ?? [];
    },
  });
  const week = weekDinners(query.data ?? []);
  const todayIndex = (today.getDay() + 6) % 7;
  const tonight = week[todayIndex].dinner;

  return (
    <DashboardTile
      path="/meals"
      linkLabel="Meal planner"
      loading={query.isLoading}
      failed={query.isError}
      onRetry={() => void query.refetch()}
      summary="Tonight's dinner"
      more={week.some((d) => d.dinner) ? (
        <ul className="mt-3">
          {week.map(({ day, dinner }, i) => (
            <li key={day} aria-current={i === todayIndex ? 'date' : undefined} className={cn('dashboard-meal-row flex gap-3 border-t py-2', i === todayIndex && 'font-semibold')}>
              <span className="w-24 shrink-0 text-muted-foreground">{day}</span>
              <span className={cn('min-w-0 break-words', !dinner && 'text-muted-foreground')}>{dinner ?? 'No dinner planned'}</span>
            </li>
          ))}
        </ul>
      ) : undefined}
      moreLabel="Show the whole week"
    >
      <p className={tonight ? 'break-words text-base font-medium line-clamp-2 group-data-[state=open]:line-clamp-none' : 'text-muted-foreground'}>{tonight ?? 'No dinner planned'}</p>
    </DashboardTile>
  );
}
