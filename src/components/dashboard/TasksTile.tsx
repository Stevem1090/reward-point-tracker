import { Link } from 'react-router-dom';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/contexts/AuthContext';
import { useFamilyMembers } from '@/hooks/useFamilyMembers';
import { useNow } from '@/hooks/useNow';
import { useTasks, type Task } from '@/hooks/useTasks';
import { formatTaskDue } from '@/lib/tasks/dateTime';
import { cn } from '@/lib/utils';
import { dashboardTasks } from '@/utils/dashboardTiles';
import DashboardTile from './DashboardTile';

const PREVIEW = 2;

export default function TasksTile() {
  const now = useNow();
  const { user } = useAuth();
  const { members } = useFamilyMembers();
  const { tasks, isLoading, isError, refetch, updateTask } = useTasks();
  const due = dashboardTasks(tasks, user?.id, members.map((m) => m.id), now);
  const isOverdue = (t: Task) => new Date(t.due_at!) < now;
  const overdue = due.filter(isOverdue).length;
  const today = due.length - overdue;

  const row = (t: Task) => (
    <li key={t.id} className="flex items-start gap-1 border-t">
      <label className="-ml-3 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center">
        <Checkbox
          checked={t.done}
          onCheckedChange={() => void updateTask(t.id, { done: true, done_at: new Date().toISOString() })}
          aria-label={`Mark ${t.title} done`}
          className="h-5 w-5"
        />
      </label>
      <Link to={`/tasks?task=${t.id}`} className="flex min-h-11 min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 py-2">
        <span className="min-w-0 break-words font-medium line-clamp-2 group-data-[state=open]:line-clamp-none">{t.title}</span>
        <span className={cn('text-xs text-muted-foreground', isOverdue(t) && 'text-destructive')}>
          {isOverdue(t) && 'Overdue · '}{formatTaskDue(t.due_at!, now)}
        </span>
      </Link>
    </li>
  );

  return (
    <DashboardTile
      path="/tasks"
      linkLabel="All tasks"
      loading={isLoading}
      failed={isError}
      onRetry={() => void refetch()}
      summary={due.length ? [overdue && `${overdue} overdue`, today && `${today} due today`].filter(Boolean).join(' · ') : 'Today and overdue'}
      more={due.length > PREVIEW ? <ul>{due.slice(PREVIEW).map(row)}</ul> : undefined}
      moreLabel={`Show ${due.length - PREVIEW} more`}
    >
      {due.length ? <ul>{due.slice(0, PREVIEW).map(row)}</ul> : <p className="text-muted-foreground">Nothing due today.</p>}
    </DashboardTile>
  );
}
