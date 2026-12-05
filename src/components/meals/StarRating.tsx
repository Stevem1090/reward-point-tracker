import { useRef, useState } from 'react';
import { Star, StarHalf } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { scrubMealRating, stepMealRating, tapStarRating } from '@/utils/mealRating';

interface StarRatingProps {
  rating: number | null;
  onRatingChange?: (rating: number) => void;
  readOnly?: boolean;
  size?: 'sm' | 'md';
}

export function StarRating({ rating, onRatingChange, readOnly = false, size = 'md' }: StarRatingProps) {
  const iconSize = size === 'sm' ? '!size-4' : '!size-5';
  const [dragRating, setDragRating] = useState<number | null>(null);
  const pointerRef = useRef<{ id: number; startX: number; startY: number; dragging: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const shownRating = dragRating ?? rating;

  const ratingFromClientX = (el: HTMLDivElement, clientX: number) => {
    const box = el.getBoundingClientRect();
    return scrubMealRating((clientX - box.left) / box.width);
  };

  return (
    <div className="flex max-w-full flex-wrap items-center gap-0" role="group" aria-label="Meal rating">
      <div
        className="flex items-center touch-pan-y select-none"
        onPointerDown={e => {
          if (readOnly || !onRatingChange) return;
          pointerRef.current = { id: e.pointerId, startX: e.clientX, startY: e.clientY, dragging: false };
        }}
        onPointerMove={e => {
          const active = pointerRef.current;
          if (!active || active.id !== e.pointerId) return;
          if (!active.dragging) {
            const dx = Math.abs(e.clientX - active.startX);
            const dy = Math.abs(e.clientY - active.startY);
            if (dx <= 8 || dx <= dy) return;
            active.dragging = true;
            try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
          }
          setDragRating(ratingFromClientX(e.currentTarget, e.clientX));
        }}
        onPointerUp={e => {
          const active = pointerRef.current;
          if (!active || active.id !== e.pointerId) return;
          pointerRef.current = null;
          if (active.dragging && onRatingChange) {
            const next = ratingFromClientX(e.currentTarget, e.clientX);
            suppressClickRef.current = true;
            setTimeout(() => { suppressClickRef.current = false; }, 0);
            setDragRating(null);
            if (next !== rating) onRatingChange(next);
            return;
          }
          setDragRating(null);
        }}
        onPointerCancel={() => {
          pointerRef.current = null;
          setDragRating(null);
        }}
      >
        {[1, 2, 3, 4, 5].map(star => {
          const full = (shownRating ?? 0) >= star;
          const half = !full && (shownRating ?? 0) >= star - 0.5;
          return (
            <Button key={star} variant="ghost" size="icon" type="button" disabled={readOnly}
              className="h-11 w-11 shrink-0 p-0" aria-label={`Rate ${star} stars`}
              onClick={() => {
                if (suppressClickRef.current) {
                  suppressClickRef.current = false;
                  return;
                }
                if (readOnly || !onRatingChange) return;
                onRatingChange(tapStarRating(rating, star));
              }}
              onKeyDown={e => {
                if (readOnly || !onRatingChange) return;
                if (['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp'].includes(e.key)) {
                  e.preventDefault();
                  onRatingChange(stepMealRating(rating, ['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 1));
                }
              }}>
              <span className="relative inline-flex" aria-hidden="true">
                <Star className={cn(iconSize, full ? 'fill-[hsl(var(--rating))] text-[hsl(var(--rating))]' : 'text-muted-foreground/40')} />
                {half && <StarHalf className={cn(iconSize, 'absolute inset-0 fill-[hsl(var(--rating))] text-[hsl(var(--rating))]')} />}
              </span>
            </Button>
          );
        })}
      </div>
      <span className="min-w-8 text-center text-xs tabular-nums text-muted-foreground" aria-live="polite">
        {shownRating ? `${shownRating}/5` : '—'}
      </span>
    </div>
  );
}
