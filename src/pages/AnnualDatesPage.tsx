import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarHeart, Plus, Pencil, Trash2 } from "lucide-react";
import { useAnnualDates, type AnnualDate } from "@/hooks/useAnnualDates";
import {
  upcoming,
  annualLabel,
} from "../../supabase/functions/_shared/annualDates";
import { annualDateText } from "@/components/annual/AnnualDatesTile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
const empty = {
  kind: "birthday" as AnnualDate["kind"],
  name: "",
  month: 1,
  day: 1,
  year: null as number | null,
  details: "",
  send_card: false,
};
export default function AnnualDatesPage() {
  const { query, save, remove, family } = useAnnualDates();
  const [params, setParams] = useSearchParams();
  const filter = params.get("type") ?? "all";
  const [editing, setEditing] = useState<
    (typeof empty & { id?: string }) | null
  >(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const events = upcoming(query.data ?? []).filter(
    (e) => filter === "all" || e.kind === filter,
  );
  return (
    <div className="container mx-auto max-w-3xl px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <CalendarHeart className="text-primary" />
            Annual dates
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Birthdays, anniversaries and the other dates that matter.
          </p>
        </div>
        <Button
          className="min-h-11"
          onClick={() => {
            setError("");
            setEditing({ ...empty });
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add annual date
        </Button>
      </header>
      <div
        className="flex flex-wrap gap-2 mb-5"
        aria-label="Filter annual dates"
      >
        {[
          ["all", "All"],
          ["birthday", "Birthdays"],
          ["anniversary", "Anniversaries"],
          ["other", "Other"],
        ].map(([id, label]) => (
          <Button
            key={id}
            variant={filter === id ? "default" : "outline"}
            className="min-h-11"
            aria-pressed={filter === id}
            onClick={() =>
              setParams((prev) => {
                prev.set("type", id);
                return prev;
              })
            }
          >
            {label}
          </Button>
        ))}
      </div>
      {query.isError || family.isError ? (
        <div role="alert">
          Could not load annual dates.
          <Button
            onClick={() => {
              void query.refetch();
              void family.refetch();
            }}
          >
            Retry
          </Button>
        </div>
      ) : query.isLoading || family.isLoading ? (
        <p role="status">Loading annual dates…</p>
      ) : !events.length ? (
        <div className="rounded-lg border bg-card p-6 text-muted-foreground">
          No dates here yet. Add a date to start your family’s annual reminders.
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((e) => (
            <article key={e.id} className="rounded-lg border bg-card p-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold break-words">
                    {annualLabel(e)}
                  </h2>
                  <p className="mt-1 text-sm text-primary">
                    {annualDateText(e.nextDate)}
                    {e.age !== null ? ` · turning ${e.age}` : ""}
                    {e.kind === "anniversary" && e.year
                      ? ` · ${Number(e.nextDate.slice(0, 4)) - e.year} years`
                      : ""}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {e.send_card ? "Card reminder two weeks before · " : " "}
                    On-the-day reminder
                  </p>
                  {e.details && (
                    <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground break-words">
                      {e.details}
                    </p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11"
                  aria-label={`Edit ${e.name}`}
                  onClick={() => {
                    setError("");
                    setEditing(e);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 text-destructive"
                  aria-label={`Delete ${e.name}`}
                  onClick={() => setDeleteId(e.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
      <Dialog
        open={!!editing}
        onOpenChange={(open) => {
          if (!open && !save.isPending) setEditing(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto w-[calc(100%-2rem)]">
          <DialogHeader>
            <DialogTitle>
              {editing?.id ? "Edit annual date" : "Add annual date"}
            </DialogTitle>
            <DialogDescription>
              Shared with your family. Notifications follow each person’s
              preference.
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                const year = editing.year ?? 2000;
                const date = new Date(
                  Date.UTC(year, editing.month - 1, editing.day),
                );
                if (
                  date.getUTCMonth() !== editing.month - 1 ||
                  date.getUTCDate() !== editing.day
                ) {
                  setError("Please enter a valid date.");
                  return;
                }
                if (editing.year && editing.year > new Date().getFullYear()) {
                  setError("The year cannot be in the future.");
                  return;
                }
                try {
                  await save.mutateAsync({
                    ...editing,
                    name: editing.name.trim(),
                  });
                  setEditing(null);
                } catch {
                  /* mutation displays error */
                }
              }}
            >
              <div>
                <Label>Type</Label>
                <Select
                  value={editing.kind}
                  onValueChange={(kind) =>
                    setEditing({ ...editing, kind: kind as AnnualDate["kind"] })
                  }
                >
                  <SelectTrigger className="min-h-11" aria-label="Date type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="birthday">Birthday</SelectItem>
                    <SelectItem value="anniversary">Anniversary</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="annual-name">
                  {editing.kind === "other" ? "Title" : "Name(s)"}
                </Label>
                <Input
                  id="annual-name"
                  required
                  maxLength={200}
                  value={editing.name}
                  onChange={(e) =>
                    setEditing({ ...editing, name: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label htmlFor="annual-day">Day</Label>
                  <Input
                    id="annual-day"
                    type="number"
                    min={1}
                    max={31}
                    required
                    value={editing.day}
                    onChange={(e) =>
                      setEditing({ ...editing, day: Number(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="annual-month">Month</Label>
                  <Input
                    id="annual-month"
                    type="number"
                    min={1}
                    max={12}
                    required
                    value={editing.month}
                    onChange={(e) =>
                      setEditing({ ...editing, month: Number(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="annual-year">
                    Year{editing.kind !== "anniversary" ? " (optional)" : ""}
                  </Label>
                  <Input
                    id="annual-year"
                    type="number"
                    min={1}
                    max={new Date().getFullYear()}
                    required={editing.kind === "anniversary"}
                    value={editing.year ?? ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        year: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  />
                </div>
              </div>
              {editing.kind === "birthday" && (
                <p className="text-xs text-muted-foreground">
                  Add the birth year to show their age at the next birthday.
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                29 February is observed on 28 February in non-leap years.
              </p>
              <div>
                <Label htmlFor="annual-details">
                  {editing.kind === "other" ? "Details" : "Notes (optional)"}
                </Label>
                <Textarea
                  id="annual-details"
                  maxLength={2000}
                  value={editing.details}
                  onChange={(e) =>
                    setEditing({ ...editing, details: e.target.value })
                  }
                />
              </div>
              <div className="flex min-h-11 justify-between items-center gap-3">
                <Label htmlFor="annual-card">Buy or make a card</Label>
                <Switch
                  id="annual-card"
                  checked={editing.send_card}
                  onCheckedChange={(send_card) =>
                    setEditing({ ...editing, send_card })
                  }
                />
              </div>
              <p className="text-sm text-muted-foreground">
                When on, a reminder and task are created two weeks ahead. The
                task is due on this date. Everyone gets an on-the-day reminder,
                if their annual notifications are on.
              </p>
              {error && (
                <p role="alert" className="text-destructive text-sm">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                disabled={save.isPending || !family.data}
                className="min-h-11 w-full"
              >
                {save.isPending ? "Saving…" : "Save annual date"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={!!deleteId}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this annual date?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes it for the family. Any already-created card task is
              kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={remove.isPending}
              onClick={async () => {
                if (deleteId) {
                  try {
                    await remove.mutateAsync(deleteId);
                    setDeleteId(null);
                  } catch {
                    /* toast */
                  }
                }
              }}
            >
              Delete date
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
