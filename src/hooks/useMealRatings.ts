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
        const { error } = await supabase
          .from('meal_ratings')
          .update({ rating, notes, recipe_id: recipeId })
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('meal_ratings')
          .insert([{ meal_id: mealId, rating, notes, user_id: userId, recipe_id: recipeId }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mealRating'] });
      queryClient.invalidateQueries({ queryKey: ['mealRatings'] });
      queryClient.invalidateQueries({ queryKey: ['recipeStats'] });
      toast.success('Rating saved!');
    },
    onError: () => toast.error('Failed to save rating')
  });

  return { useRatingForMeal, useRatingsForMeals, upsertRating };
}
