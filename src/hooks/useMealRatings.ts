import { isValidMealRating } from '@/utils/mealRating';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { MealRating } from '@/types/meal';
import { toast } from '@/lib/toast';

async function getCurrentUserId(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');
  return user.id;
}

export function useMealRatings() {
  const queryClient = useQueryClient();

  const useRatingForMeal = (mealId: string | null) => {
    return useQuery({
      queryKey: ['mealRating', mealId],
      queryFn: async (): Promise<MealRating | null> => {
        if (!mealId) return null;
        const { data, error } = await supabase
          .from('meal_ratings')
          .select('*')
          .eq('meal_id', mealId)
          .maybeSingle();
        if (error) throw error;
        return data;
      },
      enabled: !!mealId
    });
  };

  // Batch fetch ratings for multiple meals
  const useRatingsForMeals = (mealIds: string[]) => {
    return useQuery({
      queryKey: ['mealRatings', mealIds],
      queryFn: async (): Promise<MealRating[]> => {
        if (mealIds.length === 0) return [];
        const { data, error } = await supabase
          .from('meal_ratings')
          .select('*')
          .in('meal_id', mealIds);
        if (error) throw error;
        return data || [];
      },
      enabled: mealIds.length > 0
    });
  };

  const upsertRating = useMutation({
    mutationFn: async ({ mealId, rating, notes }: { mealId: string; rating: number; notes?: string }) => {
      if (rating !== 0 && !isValidMealRating(rating)) throw new Error('Choose 1–5 stars in half-star steps');
      const userId = await getCurrentUserId();

      // If rating is 0, delete the rating
      if (rating === 0) {
        const { error } = await supabase
          .from('meal_ratings')
          .delete()
          .eq('meal_id', mealId);
        if (error) throw error;
        return;
      }

      // Look up the recipe_id for this meal so the rating follows the recipe
      const { data: mealRow } = await supabase
        .from('meals')
        .select('recipe_id')
        .eq('id', mealId)
        .maybeSingle();
      const recipeId = mealRow?.recipe_id ?? null;

      const { data: existing } = await supabase
        .from('meal_ratings')
        .select('id')
        .eq('meal_id', mealId)
        .maybeSingle();

      if (existing) {
        const payload = notes !== undefined
          ? { rating, notes, recipe_id: recipeId }
          : { rating, recipe_id: recipeId };
        const { error } = await supabase
          .from('meal_ratings')
          .update(payload)
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('meal_ratings')
          .insert([{ meal_id: mealId, rating, notes, user_id: userId, recipe_id: recipeId }]);
        if (error) throw error;
      }
    },
    onMutate: async ({ mealId, rating, notes }) => {
      await queryClient.cancelQueries({ queryKey: ['mealRatings'] });
      await queryClient.cancelQueries({ queryKey: ['mealRating', mealId] });

      const prevLists = queryClient.getQueriesData<MealRating[]>({ queryKey: ['mealRatings'] });
      const prevSingle = queryClient.getQueryData<MealRating | null>(['mealRating', mealId]);

      const optimistic: MealRating | null = rating === 0 ? null : {
        id: `optimistic-${mealId}`,
        meal_id: mealId,
        user_id: '',
        rating,
        notes: notes ?? null,
        created_at: new Date().toISOString(),
      };

      for (const [key, list] of prevLists) {
        if (!Array.isArray(list)) continue;
        const next = rating === 0
          ? list.filter((r) => r.meal_id !== mealId)
          : list.some((r) => r.meal_id === mealId)
            ? list.map((r) => (r.meal_id === mealId ? { ...r, rating, ...(notes !== undefined ? { notes } : {}) } : r))
            : [...list, optimistic!];
        queryClient.setQueryData(key, next);
      }

      if (prevSingle !== undefined) {
        queryClient.setQueryData(['mealRating', mealId], rating === 0 ? null : { ...(prevSingle ?? optimistic!), rating });
      }

      return { prevLists, prevSingle, mealId };
    },
    onSuccess: (_data, { rating }) => {
      toast.success(rating === 0 ? 'Rating cleared' : 'Rating saved');
    },
    onError: (_err, _vars, context) => {
      if (context) {
        for (const [key, list] of context.prevLists) {
          queryClient.setQueryData(key, list);
        }
        if (context.prevSingle !== undefined) {
          queryClient.setQueryData(['mealRating', context.mealId], context.prevSingle);
        }
      }
      toast.error('Failed to save rating');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['mealRating'] });
      queryClient.invalidateQueries({ queryKey: ['mealRatings'] });
      queryClient.invalidateQueries({ queryKey: ['recipeStats'] });
    }
  });

  return { useRatingForMeal, useRatingsForMeals, upsertRating };
}
