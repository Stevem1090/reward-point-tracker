import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { MealPlan, Meal, MealPlanWithMeals, DayOfWeek, MealStatus, MealPlanStatus, RecipeSourceType, Ingredient, DAYS_OF_WEEK, MealType } from '@/types/meal';
import { toast } from '@/lib/toast';
import { getWeekStartDate } from '@/utils/getWeekBounds';
import { findRecipeDuplicate } from '@/utils/recipeDeduplication';

async function getCurrentUserId(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');
  return user.id;
}

export function useMealPlans() {
  const queryClient = useQueryClient();

  const useMealPlanForWeek = (weekStartDate: string) => {
    return useQuery({
      queryKey: ['mealPlan', weekStartDate],
      queryFn: async (): Promise<MealPlanWithMeals | null> => {
        const { data: mealPlan, error: planError } = await supabase
          .from('meal_plans')
          .select('*')
          .eq('week_start_date', weekStartDate)
          .maybeSingle();

        if (planError) throw planError;
        if (!mealPlan) return null;

        const { data: meals, error: mealsError } = await supabase
          .from('meals')
          .select(`*, recipe_card:recipe_cards(*)`)
          .eq('meal_plan_id', mealPlan.id)
          .order('sort_order');

        if (mealsError) throw mealsError;

        return {
          ...mealPlan,
          status: mealPlan.status as MealPlanStatus,
          meals: (meals || []).map(meal => ({
            ...meal,
            day_of_week: meal.day_of_week as DayOfWeek,
            status: meal.status as MealStatus,
            source_type: meal.source_type as Meal['source_type'],
            meal_type: (meal.meal_type || 'dinner') as MealType,
            recipe_card: Array.isArray(meal.recipe_card) ? meal.recipe_card[0] : meal.recipe_card
          }))
        } as MealPlanWithMeals;
      }
    });
  };

  const createMealPlan = useMutation({
    mutationFn: async (weekStartDate: string): Promise<MealPlan> => {
      const userId = await getCurrentUserId();
      const { data, error } = await supabase
        .from('meal_plans')
        .insert([{ week_start_date: weekStartDate, user_id: userId }])
        .select()
        .single();

      if (error) throw error;
      return { ...data, status: data.status as MealPlanStatus };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['mealPlan', data.week_start_date] });
      toast.success('Meal plan created');
    },
    onError: () => toast.error('Failed to create meal plan')
  });

  const createBlankMealPlan = useMutation({
    mutationFn: async (weekStartDate: string): Promise<MealPlan> => {
      const userId = await getCurrentUserId();
      
      // Create the meal plan
      const { data: plan, error: planError } = await supabase
        .from('meal_plans')
        .insert([{ week_start_date: weekStartDate, user_id: userId }])
        .select()
        .single();
      
      if (planError) throw planError;
      
      // Create 7 blank placeholder meals (one per day)
      const blankMeals = DAYS_OF_WEEK.map((day, index) => ({
        meal_plan_id: plan.id,
        day_of_week: day,
        meal_name: '', // Empty - will be filled by URL extraction
        source_type: 'user_custom',
        status: 'pending',
        servings: 4,
        sort_order: index,
      }));
      
      const { error: mealsError } = await supabase
        .from('meals')
        .insert(blankMeals);
      
      if (mealsError) throw mealsError;
      
      return { ...plan, status: plan.status as MealPlanStatus };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['mealPlan', data.week_start_date] });
      toast.success('Blank meal plan created');
    },
    onError: () => toast.error('Failed to create blank meal plan')
  });

  const updateMealStatus = useMutation({
    mutationFn: async ({ mealId, status, rejectionReason }: { mealId: string; status: MealStatus; rejectionReason?: string | null }) => {
      const updateData: { status: MealStatus; rejection_reason?: string | null } = { status };
      
      // Only include rejection_reason when rejecting
      if (status === 'rejected') {
        updateData.rejection_reason = rejectionReason || null;
      }
      
      const { error } = await supabase
        .from('meals')
        .update(updateData)
        .eq('id', mealId);

      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['mealPlan'] }),
    onError: () => toast.error('Failed to update meal')
  });

  const updateMealServings = useMutation({
    mutationFn: async ({ mealId, servings }: { mealId: string; servings: number }) => {
      const { error } = await supabase
        .from('meals')
        .update({ servings })
        .eq('id', mealId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['mealPlan'] }),
    onError: () => toast.error('Failed to update servings')
  });

  const updateMealUrl = useMutation({
    mutationFn: async ({ mealId, recipeUrl, mealName }: { mealId: string; recipeUrl: string; mealName: string }) => {
      // If URL is provided, extract recipe data to get name, description, and cook time
      if (recipeUrl) {
        try {
          const { data: extractData, error: extractError } = await supabase.functions
            .invoke('extract-recipe-from-url', {
              body: { url: recipeUrl, mealName }
            });
          
          if (!extractError && extractData?.recipe) {
            const recipe = extractData.recipe;
            // Update meal with extracted data
            const { error } = await supabase
              .from('meals')
              .update({ 
                recipe_url: recipeUrl,
                meal_name: recipe.name || mealName,
                description: recipe.description || null,
                estimated_cook_minutes: recipe.estimated_cook_minutes || null,
              })
              .eq('id', mealId);
            if (error) throw error;
            return { extracted: true };
          }
        } catch (e) {
          console.warn('Could not extract recipe, saving URL only:', e);
        }
      }
      
      // Fallback: just update the URL
      const { error } = await supabase
        .from('meals')
        .update({ recipe_url: recipeUrl })
        .eq('id', mealId);
      if (error) throw error;
      return { extracted: false };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['mealPlan'] });
      toast.success(result?.extracted ? 'Recipe details extracted!' : 'Recipe URL updated');
    },
    onError: () => toast.error('Failed to update recipe URL')
  });

  const replaceMeal = useMutation({
    mutationFn: async ({ 
      mealId, 
      mealName, 
      description, 
      recipeUrl, 
      servings, 
      estimatedCookMinutes,
      recipeId 
    }: { 
      mealId: string; 
      mealName: string; 
      description?: string; 
      recipeUrl?: string; 
      servings: number;
      estimatedCookMinutes?: number;
      recipeId?: string;
    }) => {
      const { error } = await supabase
        .from('meals')
        .update({ 
          meal_name: mealName,
          description: description || null,
          recipe_url: recipeUrl || null,
          servings,
          estimated_cook_minutes: estimatedCookMinutes || null,
          recipe_id: recipeId || null,
          source_type: recipeId ? 'user_library' : 'user_custom',
          status: 'pending' // Reset to pending for re-approval
        })
        .eq('id', mealId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mealPlan'] });
      toast.success('Meal replaced');
    },
    onError: () => toast.error('Failed to replace meal')
  });

  const addMealToDay = useMutation({
    mutationFn: async ({ 
      mealPlanId,
      dayOfWeek,
      mealName, 
      description, 
      recipeUrl, 
      servings, 
      estimatedCookMinutes,
      recipeId,
      mealType = 'dinner'
    }: { 
      mealPlanId: string;
      dayOfWeek: DayOfWeek;
      mealName: string; 
      description?: string; 
      recipeUrl?: string; 
      servings: number;
      estimatedCookMinutes?: number;
      recipeId?: string;
      mealType?: MealType;
    }) => {
      const { error } = await supabase
        .from('meals')
        .insert([{ 
          meal_plan_id: mealPlanId,
          day_of_week: dayOfWeek,
          meal_name: mealName,
          description: description || null,
          recipe_url: recipeUrl || null,
          servings,
          estimated_cook_minutes: estimatedCookMinutes || null,
          recipe_id: recipeId || null,
          source_type: recipeId ? 'user_library' : 'user_custom',
          status: 'pending',
          meal_type: mealType
        }]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mealPlan'] });
      toast.success('Meal added');
    },
    onError: () => toast.error('Failed to add meal')
  });

  const skipMeal = useMutation({
    mutationFn: async (mealId: string) => {
      const { error } = await supabase
        .from('meals')
        .update({ status: 'skipped' })
        .eq('id', mealId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mealPlan'] });
    },
    onError: () => toast.error('Failed to skip meal')
  });

  const unskipMeal = useMutation({
    mutationFn: async (mealId: string) => {
      const { error } = await supabase
        .from('meals')
        .update({ status: 'pending' })
        .eq('id', mealId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mealPlan'] });
    },
    onError: () => toast.error('Failed to restore meal')
  });

  const deleteMeal = useMutation({
    mutationFn: async (mealId: string) => {
      const { error } = await supabase
        .from('meals')
        .delete()
        .eq('id', mealId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mealPlan'] });
    },
    onError: () => toast.error('Failed to delete meal')
  });

  const saveAIRecipesToLibrary = async (meals: Array<{
    id: string;
    meal_name: string;
    description: string | null;
    recipe_url: string | null;
    source_type: string;
    recipe_id: string | null;
    estimated_cook_minutes: number | null;
    recipe_card?: {
      ingredients: Ingredient[];
      steps: string[];
      base_servings: number;
    };
  }>) => {
    const userId = await getCurrentUserId();

    // Filter to AI-generated meals with recipe cards that aren't already from library
    const aiMealsToSave = meals.filter(m =>
      m.source_type === 'ai_generated' &&
      m.recipe_card &&
      !m.recipe_id
    );

    if (aiMealsToSave.length === 0) return 0;

    const { data: existingRecipes, error: lookupError } = await supabase
      .from('recipes')
      .select('id, name, recipe_url')
      .order('created_at', { ascending: true });
    if (lookupError) throw lookupError;

    const knownRecipes = [...(existingRecipes || [])];
    let savedCount = 0;
    for (const meal of aiMealsToSave) {
      const duplicate = findRecipeDuplicate(knownRecipes, {
        name: meal.meal_name,
        recipe_url: meal.recipe_url,
      });

      if (duplicate) {
        const { error: linkError } = await supabase
          .from('meals')
          .update({ recipe_id: duplicate.id, source_type: 'user_library' })
          .eq('id', meal.id);
        if (linkError) throw linkError;
        continue;
      }

      // Cast ingredients to JSON-compatible format for Supabase
      const ingredientsJson = meal.recipe_card!.ingredients.map(ing => ({
        quantity: ing.quantity,
        unit: ing.unit,
        name: ing.name,
        group: ing.group,
      }));

      const { data: created, error } = await supabase.from('recipes').insert([{
        user_id: userId,
        name: meal.meal_name,
        description: meal.description,
        source_type: (meal.recipe_url ? 'website' : 'cookbook') as RecipeSourceType,
        recipe_url: meal.recipe_url,
        ingredients: ingredientsJson,
        steps: meal.recipe_card!.steps,
        servings: meal.recipe_card!.base_servings,
        estimated_cook_minutes: meal.estimated_cook_minutes,
      }]).select('id, name, recipe_url').single();

      if (error) {
        console.error('Failed to save recipe:', error);
      } else {
        savedCount++;
        knownRecipes.push(created);
        const { error: linkError } = await supabase
          .from('meals')
          .update({ recipe_id: created.id, source_type: 'user_library' })
          .eq('id', meal.id);
        if (linkError) throw linkError;
      }
    }

    return savedCount;
  };

  const approveMealPlan = useMutation({
    mutationFn: async (mealPlanId: string) => {
      const { error } = await supabase
        .from('meal_plans')
        .update({ status: 'approved', approved_at: new Date().toISOString() })
        .eq('id', mealPlanId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mealPlan'] });
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success('Meal plan approved!');
    },
    onError: () => toast.error('Failed to approve meal plan')
  });

  const deleteMealPlan = useMutation({
    mutationFn: async (mealPlanId: string) => {
      const { error } = await supabase.from('meal_plans').delete().eq('id', mealPlanId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mealPlan'] });
      toast.success('Meal plan deleted');
    },
    onError: () => toast.error('Failed to delete meal plan')
  });

  const usePreviousMealPlans = () => {
    const currentWeekStart = getWeekStartDate();
    return useQuery({
      queryKey: ['previousMealPlans'],
      queryFn: async (): Promise<MealPlan[]> => {
        const { data, error } = await supabase
          .from('meal_plans')
          .select('*')
          .lt('week_start_date', currentWeekStart)
          .order('week_start_date', { ascending: false })
          .limit(12);

        if (error) throw error;
        return (data || []).map(p => ({ ...p, status: p.status as MealPlanStatus }));
      }
    });
  };

  // Fetch all meal plans (current + previous) with meals for history view
  const useAllMealPlansWithMeals = () => {
    return useQuery({
      queryKey: ['allMealPlansWithMeals'],
      queryFn: async (): Promise<(MealPlan & { meals: Meal[] })[]> => {
        // Fetch meal plans (current week and previous)
        const { data: plans, error: plansError } = await supabase
          .from('meal_plans')
          .select('*')
          .order('week_start_date', { ascending: false })
          .limit(13); // Current + 12 previous

        if (plansError) throw plansError;
        if (!plans || plans.length === 0) return [];

        // Fetch all meals for these plans
        const planIds = plans.map(p => p.id);
        const { data: meals, error: mealsError } = await supabase
          .from('meals')
          .select('*')
          .in('meal_plan_id', planIds)
          .order('sort_order');

        if (mealsError) throw mealsError;

        // Group meals by plan
        const mealsByPlan = new Map<string, Meal[]>();
        (meals || []).forEach(meal => {
          const list = mealsByPlan.get(meal.meal_plan_id) || [];
          list.push({
            ...meal,
            day_of_week: meal.day_of_week as DayOfWeek,
            status: meal.status as MealStatus,
            source_type: meal.source_type as Meal['source_type'],
            meal_type: (meal.meal_type || 'dinner') as MealType,
          });
          mealsByPlan.set(meal.meal_plan_id, list);
        });

        return plans.map(p => ({
          ...p,
          status: p.status as MealPlanStatus,
          meals: mealsByPlan.get(p.id) || []
        }));
      }
    });
  };

  const reorderMeals = useMutation({
    mutationFn: async (updates: { mealId: string; dayOfWeek: DayOfWeek }[]) => {
      // Update each meal's day_of_week in sequence
      for (const update of updates) {
        const { error } = await supabase
          .from('meals')
          .update({ day_of_week: update.dayOfWeek })
          .eq('id', update.mealId);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mealPlan'] });
      toast.success('Meals reordered');
    },
    onError: () => toast.error('Failed to reorder meals')
  });

  return {
    useMealPlanForWeek,
    usePreviousMealPlans,
    useAllMealPlansWithMeals,
    createMealPlan,
    createBlankMealPlan,
    updateMealStatus,
    updateMealServings,
    updateMealUrl,
    replaceMeal,
    addMealToDay,
    approveMealPlan,
    deleteMealPlan,
    saveAIRecipesToLibrary,
    reorderMeals,
    skipMeal,
    unskipMeal,
    deleteMeal
  };
}
