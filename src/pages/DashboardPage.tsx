import { useRef, useState, useEffect, type ComponentType } from "react";
import {
  Pencil,
  GripVertical,
  EyeOff,
  ArrowUp,
  ArrowDown,
  ImagePlus,
  Trash2,
  Expand,
  Minimize,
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
import TasksTile from "@/components/dashboard/TasksTile";
import BillsTile from "@/components/dashboard/BillsTile";
import MealsTile from "@/components/dashboard/MealsTile";
import { useDashboardSettings } from "@/hooks/useAnnualDates";
import { normaliseLayout } from "../../supabase/functions/_shared/annualDates";
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { optimizeImage } from '@/utils/imageOptimization';
import { dashboardPhotos, validateDashboardPhoto, type DashboardPhoto } from '@/utils/dashboardPhotos';
import DashboardPhotoTile from '@/components/annual/DashboardPhotoTile';
import { normaliseFullWidthTiles, toggleTileWidth } from "@/utils/dashboardLayout";
// Tile renderers share stable IDs; width is a separate per-user preference.
const contentTiles: Record<string, ComponentType> = {
  school: SchoolEventsWidget,
  "/annual-dates": AnnualDatesTile,
  "/tasks": TasksTile,
  "/bills": BillsTile,
  "/meals": MealsTile,
};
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
  photo,
  preview,
  remove,
  fullWidth,
  resize,
}: {
  id: string;
  name: string;
  first: boolean;
  last: boolean;
  hide: () => void;
  move: (n: number) => void;
  photo?: DashboardPhoto;
  preview?: string;
  remove?: () => void;
  fullWidth: boolean;
  resize: () => void;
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
      data-testid={`edit-tile:${id}`}
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "min-w-0 rounded-lg border-2 border-dashed border-primary bg-soft-primary p-4",
        isDragging && "opacity-60",
        fullWidth && "col-span-2",
      )}
    >
      {photo && <div className="mb-3"><DashboardPhotoTile photo={photo} preview={preview} /></div>}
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
        <Button variant="outline" className="min-h-11 px-2 text-xs" aria-label={`Make ${name} ${fullWidth ? 'half' : 'full'} width`} aria-pressed={fullWidth} onClick={resize}>
          {fullWidth ? <Minimize className="mr-1 h-4 w-4 shrink-0" /> : <Expand className="mr-1 h-4 w-4 shrink-0" />}
          {fullWidth ? '50% width' : '100% width'}
        </Button>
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
        {remove && <Button variant="outline" size="icon" className="h-11 w-11 text-destructive" aria-label={`Delete ${name}`} onClick={remove}><Trash2 className="h-4 w-4" /></Button>}
      </div>
    </div>
  );
}
export default function DashboardPage() {
  const { query, save } = useDashboardSettings();
  const { user } = useAuth();
  const { toast } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const pending = useRef(new Map<string, { blob: Blob; preview: string }>());
  const [editing, setEditing] = useState(false);
  const [photos, setPhotos] = useState<DashboardPhoto[]>([]);
  const [photoBusy, setPhotoBusy] = useState(false);
  const savedPhotos = dashboardPhotos(query.data?.image_tiles);
  const currentPhotos = editing ? photos : savedPhotos;
  const allTiles = [...tiles, ...currentPhotos.map(p => ({ id: p.id, name: p.name }))];
  const allIds = allTiles.map(t => t.id);
  const clearPending = () => {
    pending.current.forEach(p => URL.revokeObjectURL(p.preview));
    pending.current.clear();
  };
  useEffect(() => () => clearPending(), []);
  const [order, setOrder] = useState<string[]>(ids);
  const [hidden, setHidden] = useState<string[]>([]);
  const [fullWidth, setFullWidth] = useState<string[]>([]);
  const savedFullWidth = normaliseFullWidthTiles(query.data?.full_width_tiles, allIds);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const layout = normaliseLayout(
    query.data?.tile_order,
    query.data?.hidden_tiles,
    allIds,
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
  const removePhoto = (id: string) => {
    setPhotos(photos.filter(p => p.id !== id));
    setOrder(order.filter(x => x !== id));
    setHidden(hidden.filter(x => x !== id));
    setFullWidth(w => w.filter(x => x !== id));
    const draft = pending.current.get(id);
    if (draft) URL.revokeObjectURL(draft.preview);
    pending.current.delete(id);
  };
  const addPhoto = async (file: File) => {
    setPhotoBusy(true);
    try {
      if (!user) throw new Error('Sign in first');
      validateDashboardPhoto(file);
      const blob = await optimizeImage(file, { maxWidth: 1200, maxHeight: 1200 });
      const uuid = crypto.randomUUID();
      const photo = { id: `photo:${uuid}`, path: `${user.id}/${uuid}.jpg`, name: file.name.replace(/\.[^.]+$/, '') || 'Photo tile' };
      pending.current.set(photo.id, { blob, preview: URL.createObjectURL(blob) });
      setPhotos(p => [...p, photo]);
      setOrder(o => [...o, photo.id]);
    } catch (e) {
      toast({ title: 'Could not add photo', description: (e as Error).message, variant: 'destructive' });
    } finally { setPhotoBusy(false); }
  };
  const saveDashboard = async () => {
    setPhotoBusy(true);
    const uploaded: string[] = [];
    try {
      for (const photo of photos) {
        const draft = pending.current.get(photo.id);
        if (!draft) continue;
        const { error } = await supabase.storage.from('dashboard-images').upload(photo.path, draft.blob, { contentType: 'image/jpeg' });
        if (error) throw error;
        uploaded.push(photo.path);
      }
      await save.mutateAsync({ tile_order: order, hidden_tiles: hidden, image_tiles: photos, full_width_tiles: normaliseFullWidthTiles(fullWidth, allIds) });
    } catch (e) {
      if (uploaded.length) await supabase.storage.from('dashboard-images').remove(uploaded);
      toast({ title: 'Could not save dashboard', description: (e as Error).message, variant: 'destructive' });
      setPhotoBusy(false);
      return;
    }
    const removed = savedPhotos.filter(p => !photos.some(x => x.id === p.id)).map(p => p.path);
    if (removed.length) {
      const { error } = await supabase.storage.from('dashboard-images').remove(removed);
      if (error) toast({ title: 'Dashboard saved', description: 'Removed photos are hidden, but their stored files could not be cleared.' });
    }
    clearPending();
    setEditing(false);
    setPhotoBusy(false);
  };
  return (
    <div className="container mx-auto max-w-6xl px-4 pb-10 pt-3 sm:px-6 sm:pt-6">
      <header className="mb-6 flex flex-wrap justify-between items-center gap-3">
        <div>
          <p className="mb-1 text-sm font-medium text-muted-foreground">
            Your family, all in one place
          </p>
          <div className="flex items-center gap-1">
          <h2 className="text-3xl font-bold sm:text-4xl">
            {editing ? "Edit your dashboard" : "What do you need?"}
          </h2>
        {!editing && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Edit dashboard"
            className="h-11 w-11 shrink-0 text-muted-foreground"
            disabled={query.isLoading || query.isError}
            onClick={() => {
              setOrder(layout.order);
              setHidden(layout.hidden);
              setPhotos(savedPhotos);
              setFullWidth(savedFullWidth);
              setEditing(true);
            }}
          >
            <Pencil className="h-5 w-5" />
          </Button>
        )}
          </div>
        </div>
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
        <div aria-busy={photoBusy || save.isPending} className="mb-5 rounded-lg border border-primary bg-soft-primary p-4">
          <p className="font-semibold">Edit mode · changes are just for you</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Drag the handles or use the arrows. Hide a tile without removing its
            section or reminders. Use 100% width to stretch a tile, or 50% width to make it compact.
          </p>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" aria-label="Choose dashboard photo" onChange={e => {
            const file = e.target.files?.[0];
            if (file) void addPhoto(file);
            e.target.value = '';
          }} />
          <fieldset disabled={photoBusy || save.isPending} className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => fileInput.current?.click()}><ImagePlus className="mr-2 h-4 w-4" />Add image tile</Button>
            <Button
              className="min-h-11"
              onClick={() => void saveDashboard()}
            >
              {save.isPending ? "Saving…" : "Save dashboard"}
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              disabled={save.isPending}
              onClick={() => { clearPending(); setEditing(false); }}
            >
              Cancel
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => {
                setOrder(allIds);
                setHidden([]);
                setFullWidth([]);
              }}
            >
              Reset layout
            </Button>
          </fieldset>
          {photoBusy && <p role="status" className="mt-2 text-sm">Preparing photos…</p>}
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
                    Restore {allTiles.find((t) => t.id === id)?.name}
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
            className={cn("grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3", photoBusy && "pointer-events-none opacity-70")}
          >
            {visible.map((id, index) => {
              if (editing)
                return (
                  <EditTile
                    key={id}
                    fullWidth={fullWidth.includes(id)}
                    resize={() => setFullWidth(w => toggleTileWidth(w, id))}
                    id={id}
                    name={allTiles.find((t) => t.id === id)!.name}
                    photo={photos.find(p => p.id === id)}
                    preview={pending.current.get(id)?.preview}
                    remove={photos.some(p => p.id === id) ? () => removePhoto(id) : undefined}
                    first={index === 0}
                    last={index === visible.length - 1}
                    hide={() => setHidden([...hidden, id])}
                    move={(delta) => move(id, delta)}
                  />
                );
              const photo = savedPhotos.find(p => p.id === id);
              const shellClass = cn("dashboard-tile-shell min-w-0", savedFullWidth.includes(id) && "col-span-2");
              if (photo) return <div key={id} data-testid={`tile:${id}`} className={shellClass}><DashboardPhotoTile photo={photo} /></div>;
              const Content = contentTiles[id];
              if (Content)
                return (
                  <div key={id} data-testid={`tile:${id}`} className={shellClass}>
                    <Content />
                  </div>
                );
              const section = appSections.find((s) => s.path === id)!;
              const Icon = section.icon;
              return (
                <div key={id} data-testid={`tile:${id}`} className={shellClass}>
                <Link
                  to={section.path}
                  className="dashboard-tile-card block group min-w-0 rounded-lg border bg-card p-4 text-card-foreground shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5"
                >
                  <span className="dashboard-tile-header flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        "dashboard-tile-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-lg",
                        section.surfaceClass,
                      )}
                    >
                      <Icon
                        className={cn("h-6 w-6", section.iconClass)}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="min-w-0 break-words text-base font-bold leading-tight">
                      {section.shortName}
                    </span>
                  </span>
                  <span className="mt-3 block text-xs text-muted-foreground sm:text-sm">
                    {section.description}
                  </span>
                </Link>
                </div>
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
