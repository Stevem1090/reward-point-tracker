import { useDashboardSettings } from "@/hooks/useAnnualDates";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
export default function AnnualNotificationSetting() {
  const { query, save } = useDashboardSettings();
  return (
    <div className="border-t pt-4 space-y-2">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <label htmlFor="annual-notifications" className="font-medium">
          Birthdays, anniversaries & other dates
        </label>
        <Switch
          id="annual-notifications"
          checked={query.data?.annual_notifications ?? true}
          disabled={query.isLoading || query.isError || save.isPending}
          onCheckedChange={(annual_notifications) =>
            save.mutate({ annual_notifications })
          }
        />
      </div>
      <p className="text-sm text-muted-foreground">
        Your personal card and on-the-day reminders. Tasks are still created for
        the family when this is off. Reminders arrive from 9am UK time.
      </p>
      {query.isError && (
        <div role="alert">
          Could not load preference.
          <Button variant="outline" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </div>
      )}
    </div>
  );
}
