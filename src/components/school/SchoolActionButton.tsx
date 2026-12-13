import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { SchoolAction, useSchoolMutations } from '@/hooks/useSchoolEvents';

export default function SchoolActionButton({ action }: { action: SchoolAction }) {
  const { convert } = useSchoolMutations();
  if (action.task_id) {
    return <Button asChild variant="outline" className="min-h-11"><Link to={`/tasks?task=${encodeURIComponent(action.task_id)}`}>View task</Link></Button>;
  }
  return (
    <Button className="min-h-11" disabled={convert.isPending} onClick={() => convert.mutate(action.id)}>
      {convert.isPending ? 'Adding…' : 'Add to task'}
    </Button>
  );
}
