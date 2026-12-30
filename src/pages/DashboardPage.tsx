import { useState } from "react";
import {
  ArrowRight,
  Pencil,
  GripVertical,
  EyeOff,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { appSections } from "@/config/appSections";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import SchoolEventsWidget from "@/components/school/SchoolEventsWidget";
import AnnualDatesTile from "@/components/annual/AnnualDatesTile";
import { useDashboardSettings } from "@/hooks/useAnnualDates";
import { normaliseLayout } from "../../supabase/functions/_shared/annualDates";
const tiles = [
  { id: "school", name: "School events" },
  ...appSections.map((s) => ({ id: s.path, name: s.shortName })),
];
const ids = tiles.map((t) => t.id);
function EditTile({
  id,
  name,
  first,
  last,
  hide,
  move,
}: {
  id: string;
  name: string;
  first: boolean;
  last: boolean;
  hide: () => void;
  move: (n: number) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "min-w-0 rounded-lg border-2 border-dashed border-primary bg-soft-primary p-4",
        isDragging && "opacity-60",
        (id === "school" || id === "/annual-dates") && "col-span-2",
      )}
    >
      <div className="flex items-center gap-2">
        <button
          {...attributes}
          {...listeners}
          aria-label={`Drag ${name}`}
          className="flex h-11 w-11 shrink-0 touch-none items-center justify-center rounded-md bg-card"
        >
          <GripVertical className="h-5 w-5" />
        </button>
        <h3 className="font-bold break-words">{name}</h3>
      </div>
      <div className="mt-3 flex flex-wrap gap-1">
        <Button
          variant="outline"
          size="icon"
          className="h-11 w-11"
          disabled={first}
          aria-label={`Move ${name} earlier`}
          onClick={() => move(-1)}
        >
          <ArrowUp className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="h-11 w-11"
          disabled={last}
          aria-label={`Move ${name} later`}
          onClick={() => move(1)}
        >
          <ArrowDown className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={hide}
          aria-label={`Hide ${name}`}
        >
          <EyeOff className="mr-2 h-4 w-4" />
          Hide
        </Button>
      </div>
    </div>
  );
}
export default function DashboardPage() {
  const { query, save } = useDashboardSettings();
  const [editing, setEditing] = useState(false);
  const [order, setOrder] = useState<string[]>(ids);
  const [hidden, setHidden] = useState<string[]>([]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const layout = normaliseLayout(
    query.data?.tile_order,
    query.data?.hidden_tiles,
    ids,
  );
  const visible = (editing ? order : layout.order).filter(
    (id) => !(editing ? hidden : layout.hidden).includes(id),
  );
  const move = (id: string, delta: number) => {
    const at = visible.indexOf(id);
    if (at + delta < 0 || at + delta >= visible.length) return;
    setOrder(
      arrayMove(order, order.indexOf(id), order.indexOf(visible[at + delta])),
    );
  };
  const dragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id)
      setOrder(
        arrayMove(
          order,
          order.indexOf(String(active.id)),
          order.indexOf(String(over.id)),
        ),
      );
  };
  return (
    <div className="container mx-auto max-w-6xl px-4 pb-10 pt-3 sm:px-6 sm:pt-6">
      <header className="mb-6 flex flex-wrap justify-between items-center gap-3">
        <div>
          <p className="mb-1 text-sm font-medium text-muted-foreground">
            Your family, all in one place
          </p>
          <h2 className="text-3xl font-bold sm:text-4xl">
            {editing ? "Edit your dashboard" : "What do you need?"}
          </h2>
        </div>
        {!editing && (
          <Button
            variant="outline"
            className="min-h-11"
            disabled={query.isLoading || query.isError}
            onClick={() => {
              setOrder(layout.order);
              setHidden(layout.hidden);
              setEditing(true);
            }}
          >
            <Pencil className="mr-2 h-4 w-4" />
            Edit dashboard
          </Button>
        )}
      </header>
      {query.isError && (
        <div role="alert" className="mb-4">
          Could not load your layout. Showing default tiles.{" "}
          <Button variant="outline" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </div>
      )}
      {editing && (
        <div className="mb-5 rounded-lg border border-primary bg-soft-primary p-4">
          <p className="font-semibold">Edit mode · changes are just for you</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Drag the handles or use the arrows. Hide a tile without removing its
            section or reminders.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              className="min-h-11"
              disabled={save.isPending}
              onClick={async () => {
                try {
                  await save.mutateAsync({
                    tile_order: order,
                    hidden_tiles: hidden,
                  });
                  setEditing(false);
                } catch {
                  /* toast */
                }
              }}
            >
              {save.isPending ? "Saving…" : "Save dashboard"}
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              disabled={save.isPending}
              onClick={() => setEditing(false)}
            >
              Cancel
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => {
                setOrder(ids);
                setHidden([]);
              }}
            >
              Reset layout
            </Button>
          </div>
          {hidden.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-semibold">Hidden tiles</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {hidden.map((id) => (
                  <Button
                    key={id}
                    variant="outline"
                    className="min-h-11"
                    onClick={() => setHidden(hidden.filter((x) => x !== id))}
                  >
                    Restore {tiles.find((t) => t.id === id)?.name}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={dragEnd}
      >
        <SortableContext items={visible} strategy={rectSortingStrategy}>
          <nav
            aria-label="Family Hub sections"
            className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3"
          >
            {visible.map((id, index) => {
              if (editing)
                return (
                  <EditTile
                    key={id}
                    id={id}
                    name={tiles.find((t) => t.id === id)!.name}
                    first={index === 0}
                    last={index === visible.length - 1}
                    hide={() => setHidden([...hidden, id])}
                    move={(delta) => move(id, delta)}
                  />
                );
              if (id === "school")
                return (
                  <div key={id} className="col-span-2 min-w-0">
                    <SchoolEventsWidget />
                  </div>
                );
              if (id === "/annual-dates")
                return (
                  <div key={id} className="col-span-2 min-w-0">
                    <AnnualDatesTile />
                  </div>
                );
              const section = appSections.find((s) => s.path === id)!;
              const Icon = section.icon;
              return (
                <Link
                  key={id}
                  to={section.path}
                  className="group min-w-0 rounded-lg border bg-card p-4 text-card-foreground shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5"
                >
                  <span
                    className={cn(
                      "mb-5 flex h-12 w-12 items-center justify-center rounded-lg",
                      section.surfaceClass,
                    )}
                  >
                    <Icon
                      className={cn("h-6 w-6", section.iconClass)}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="flex min-w-0 items-center justify-between gap-2">
                    <span className="min-w-0 text-base font-bold sm:text-lg">
                      {section.shortName}
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </span>
                  <span className="mt-1 hidden text-sm text-muted-foreground sm:block">
                    {section.description}
                  </span>
                </Link>
              );
            })}
          </nav>
        </SortableContext>
      </DndContext>
      {!visible.length && !editing && (
        <p className="text-muted-foreground">
          Your dashboard is empty. Use Edit dashboard to restore tiles.
        </p>
      )}
    </div>
  );
}
