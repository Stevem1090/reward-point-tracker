import { useEffect, useRef, useState } from 'react';
import { Clock, ChevronDown, ChevronUp, Star, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { StarRating } from './StarRating';
import { Meal, MealRating } from '@/types/meal';
import { cn } from '@/lib/utils';
import { useRecipeStats } from '@/hooks/useRecipeStats';
import { useRecipes } from '@/hooks/useRecipes';
import { useSwLog, getWeekStartMonday, formatDate } from '@/hooks/useSwLog';

interface HistoryMealItemProps {
  meal: Meal;
  rating: MealRating | null;
  onRate: (rating: number, notes?: string) => void;
  isRating?: boolean;
}

const DAY_ABBR: Record<string, string> = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
};

export function HistoryMealItem({ meal, rating, onRate, isRating }: HistoryMealItemProps) {
  const [showNotes, setShowNotes] = useState(false);
  const [notes, setNotes] = useState(rating?.notes || '');
  const [pendingRating, setPendingRating] = useState<number | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (saveTimer.current) clearTimeout(saveTimer.current); }, []);
  const { data: recipeStats } = useRecipeStats(meal.recipe_id ?? null);
  const { recipes } = useRecipes();
  const today = new Date();
  const { addEntry } = useSwLog(getWeekStartMonday(today));
  const recipe = meal.recipe_id ? (recipes || []).find((r: any) => r.id === meal.recipe_id) : null;
  const hasSw = recipe && ((recipe as any).sw_swips != null || (recipe as any).sw_healthy_extra_type);

  const handleLogSw = () => {
    if (!recipe) return;
    addEntry.mutate({
      log_date: formatDate(today),
      entry_type: 'recipe',
      recipe: recipe as any,
      quantity: 1,
    });
  };

  const handleRatingChange = (newRating: number) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (newRating === 0) {
      setPendingRating(null);
      // Clear rating - just save with 0
      onRate(0);
      return;
    }
    
    setPendingRating(newRating);
    // If no existing notes, expand to allow adding
    if (!rating?.notes) {
      setShowNotes(true);
    }
    // Auto-save after short delay if no notes interaction
    saveTimer.current = setTimeout(() => {
      if (!showNotes) {
        onRate(newRating, notes || undefined);
        setPendingRating(null);
      }
    }, 500);
  };

  const handleSaveNotes = () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    const ratingToSave = pendingRating ?? rating?.rating ?? 0;
    if (ratingToSave > 0) {
      onRate(ratingToSave, notes || undefined);
    }
    setPendingRating(null);
    setShowNotes(false);
  };

  const displayRating = pendingRating ?? rating?.rating ?? null;

  return (
    <div className="border-b last:border-b-0 py-3">
      <div className="flex flex-col gap-2">
        {/* Top row: day badge + meal info */}
        <div className="flex items-start gap-3">
          <Badge 
            variant="outline" 
            className="shrink-0 w-10 justify-center text-xs font-medium"
          >
            {DAY_ABBR[meal.day_of_week] || meal.day_of_week.slice(0, 3)}
          </Badge>

          <div className="flex-1 min-w-0">
            <h4 className={cn(
              "font-medium text-sm truncate",
              !meal.meal_name && "text-muted-foreground italic"
            )}>
              {meal.meal_name || 'No meal planned'}
            </h4>
            {meal.estimated_cook_minutes && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                <Clock className="h-3 w-3" />
                <span>{meal.estimated_cook_minutes} mins</span>
              </div>
            )}
            {!rating && recipeStats && recipeStats.avgRating != null && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                <span>Past avg {recipeStats.avgRating.toFixed(1)} ({recipeStats.ratingCount})</span>
              </div>
            )}
          </div>
        </div>

        {/* Rating row: aligned right */}
        {meal.meal_name ? (
          <div className="flex flex-wrap justify-end items-center gap-2">
            {hasSw && (
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-xs"
                onClick={handleLogSw}
                disabled={addEntry.isPending}
              >
                <Sparkles className="h-3 w-3 mr-1" />
                Log to SW
              </Button>
            )}
            <StarRating
              rating={displayRating}
              onRatingChange={handleRatingChange}
              size="sm"
            />
          </div>
        ) : (
          <div className="flex justify-end">
            <span className="text-xs text-muted-foreground">-</span>
          </div>
        )}
      </div>

      {/* Notes section */}
      {meal.meal_name && (displayRating || rating?.notes) && (
        <div className="mt-2 ml-13 pl-0.5">
          <button
            type="button"
            onClick={() => setShowNotes(!showNotes)}
            className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
          >
            {showNotes ? (
              <>
                <ChevronUp className="h-3 w-3" />
                Hide notes
              </>
            ) : (
              <>
                <ChevronDown className="h-3 w-3" />
                {rating?.notes ? 'View notes' : 'Add notes'}
              </>
            )}
          </button>

          {showNotes && (
            <div className="mt-2 space-y-2">
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add notes for AI (e.g., 'Too spicy', 'Kids loved it')"
                className="text-sm min-h-[60px] resize-none"
              />
              <Button
                size="sm"
                onClick={handleSaveNotes}
                disabled={isRating}
              >
                {isRating ? 'Saving...' : 'Save'}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
