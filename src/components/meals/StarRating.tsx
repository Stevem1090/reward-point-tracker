import { Star, StarHalf } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ratingAtStar, stepMealRating } from '@/utils/mealRating';

interface StarRatingProps {
  rating: number | null;
  onRatingChange?: (rating: number) => void;
  readOnly?: boolean;
  size?: 'sm' | 'md';
}

export function StarRating({ rating, onRatingChange, readOnly = false, size = 'md' }: StarRatingProps) {
  const iconSize = size === 'sm' ? '!size-4' : '!size-5';
  return (
    <div className="flex max-w-full flex-wrap items-center gap-0" role="group" aria-label="Meal rating">
      {[1, 2, 3, 4, 5].map(star => {
        const full = (rating ?? 0) >= star;
        const half = !full && (rating ?? 0) >= star - 0.5;
        return (
          <Button key={star} variant="ghost" size="icon" type="button" disabled={readOnly}
            className="h-11 w-11 shrink-0 p-0" aria-label={`Rate ${star} stars`}
            onClick={e => {
              if (readOnly || !onRatingChange) return;
              const box = e.currentTarget.getBoundingClientRect();
              const value = e.detail === 0 ? star : ratingAtStar(star, (e.clientX - box.left) / box.width);
              onRatingChange(rating === value ? 0 : value);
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
      <span className="min-w-8 text-center text-xs tabular-nums text-muted-foreground" aria-live="polite">
        {rating ? `${rating}/5` : '—'}
      </span>
    </div>
  );
}
