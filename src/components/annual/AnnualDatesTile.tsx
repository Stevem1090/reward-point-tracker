import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarHeart, ChevronDown, ArrowRight } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useAnnualDates } from "@/hooks/useAnnualDates";
import {
  upcoming,
  annualLabel,
} from "../../../supabase/functions/_shared/annualDates";
export function annualDateText(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", {
    timeZone: "Europe/London",
    weekday: "long",
    day: "numeric",
    month: "short",
  });
}
export default function AnnualDatesTile() {
  const { query, family } = useAnnualDates();
  const [open, setOpen] = useState(false);
  const dates = upcoming(query.data ?? [], undefined, 14);
  const row = (e: (typeof dates)[number]) => (
    <li
      key={e.id}
      className="flex flex-wrap justify-between gap-x-3 gap-y-1 border-t py-2 text-sm"
    >
      <span className="font-medium break-words">
        {annualLabel(e)}
        {e.age !== null ? ` · turning ${e.age}` : ""}
      </span>
      <span className="text-muted-foreground">
        {annualDateText(e.nextDate)}
      </span>
    </li>
  );
  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="dashboard-tile-card min-w-0 rounded-lg border bg-card p-4 shadow-sm sm:p-5"
    >
      <div className="dashboard-tile-header flex items-center gap-3">
        <span className="dashboard-tile-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-soft-primary">
          <CalendarHeart className="h-6 w-6 text-primary" />
        </span>
        <div className="min-w-0">
          <h3 className="text-base font-bold break-words">Birthdays & annual dates</h3>
          <p className="text-xs text-muted-foreground">
            Coming up in the next two weeks
          </p>
        </div>
      </div>
      {query.isError || family.isError ? (
        <p role="alert" className="py-3 text-sm">
          Could not load dates.{" "}
          <button
            onClick={() => {
              void query.refetch();
              void family.refetch();
            }}
            className="underline min-h-11"
          >
            Retry
          </button>
        </p>
      ) : query.isLoading || family.isLoading ? (
        <p role="status" className="py-3 text-sm">
          Loading dates…
        </p>
      ) : dates.length ? (
        <ul className="mt-3">{dates.slice(0, 2).map(row)}</ul>
      ) : (
        <p className="py-3 text-sm text-muted-foreground">
          No annual dates in the next two weeks.
        </p>
      )}
      <CollapsibleContent>
        <ul>{dates.slice(2).map(row)}</ul>
      </CollapsibleContent>
      <div className="dashboard-tile-footer flex flex-wrap justify-between gap-2">
        {dates.length > 2 && (
          <CollapsibleTrigger className="flex min-h-11 items-center gap-2 text-sm font-medium text-primary">
            {open ? "Show fewer" : `Show all ${dates.length} dates`}
            <ChevronDown className={`h-4 w-4 ${open ? "rotate-180" : ""}`} />
          </CollapsibleTrigger>
        )}
        <Link
          to="/annual-dates"
          className="flex min-h-11 items-center gap-2 text-sm font-medium text-primary"
        >
          Manage annual dates
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </Collapsible>
  );
}
