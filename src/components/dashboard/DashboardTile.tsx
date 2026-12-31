import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { appSections } from '@/config/appSections';
import { cn } from '@/lib/utils';

interface Props {
  path: string;
  summary: ReactNode;
  linkLabel: string;
  loading?: boolean;
  failed?: boolean;
  onRetry?: () => void;
  children: ReactNode;
  /** Extra content behind the accordion; leave out when everything already fits. */
  more?: ReactNode;
  moreLabel?: string;
}

/** Adaptive dashboard tile: icon, name and summary on top, a short preview, and the rest behind an accordion. */
export default function DashboardTile({ path, summary, linkLabel, loading, failed, onRetry, children, more, moreLabel }: Props) {
  const [open, setOpen] = useState(false);
  const section = appSections.find((s) => s.path === path)!;
  const Icon = section.icon;
  const ready = !loading && !failed;
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="dashboard-tile-card group min-w-0 rounded-lg border bg-card p-4 shadow-sm sm:p-5">
      <div className="dashboard-tile-header flex items-center gap-3">
        <span className={cn('dashboard-tile-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-lg', section.surfaceClass)}>
          <Icon className={cn('h-6 w-6', section.iconClass)} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="text-base font-bold break-words">{section.shortName}</h3>
          {ready && <p className="text-xs text-muted-foreground">{summary}</p>}
        </div>
      </div>
      <div className="mt-3 text-sm">
        {failed ? (
          <div role="alert" className="flex flex-wrap items-center gap-3">
            Could not load {section.shortName.toLowerCase()}.
            <Button variant="outline" className="min-h-11" onClick={onRetry}>Retry</Button>
          </div>
        ) : loading ? (
          <p role="status" className="text-muted-foreground">Loading…</p>
        ) : children}
      </div>
      {ready && more && <CollapsibleContent className="text-sm">{more}</CollapsibleContent>}
      <div className="dashboard-tile-footer mt-1 flex flex-wrap justify-between gap-x-3">
        {ready && more && (
          <CollapsibleTrigger className="flex min-h-11 items-center gap-2 text-sm font-medium text-primary">
            {open ? 'Show less' : moreLabel}
            <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} aria-hidden="true" />
          </CollapsibleTrigger>
        )}
        <Link to={path} className="flex min-h-11 items-center gap-2 text-sm font-medium text-primary">
          {linkLabel}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </Collapsible>
  );
}
