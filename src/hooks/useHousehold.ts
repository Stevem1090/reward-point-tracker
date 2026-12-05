import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DAYS_OF_WEEK, DayOfWeek } from '@/types/meal';

export interface HouseholdMember {
  id: string;
  name: string;
  age: number | null;
  relationship: string | null;
  loves: string | null;
  dislikes: string | null;
  allergies: string | null;
  cooking_notes: string | null;
  spice_preference?: 'none' | 'mild' | 'medium' | 'hot' | null;
  sort_order: number;
}

export interface DayGuideline {
  id?: string;
  day_of_week: DayOfWeek;
  guideline: string;
  default_member_ids: string[];
  skip: boolean;
}

/** What the generator receives for one day. */
export interface DayPlanInput {
  day: DayOfWeek;
  diners: Omit<HouseholdMember, 'id' | 'sort_order'>[];
  guideline: string;
}

/** What a meal plan stores for the week. */
export interface StoredDayPlan {
  day: DayOfWeek;
  member_ids: string[];
  guideline: string;
  skip: boolean;
}

const db = supabase as any;

export function useHouseholdSummary() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['mealHouseholdSummary'],
    queryFn: async () => {
      const { data, error } = await supabase.from('meal_household_settings').select('family_id, summary').maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const save = useMutation({
    mutationFn: async (summary: string) => {
      // Resolve the family on each save; never carry an old family's key across sessions.
      const { data: familyId, error: familyError } = await supabase.rpc('current_family_id');
      if (familyError) throw familyError;
      if (!familyId) throw new Error('Family not found');
      const { error } = await supabase.from('meal_household_settings').upsert({ family_id: familyId, summary }, { onConflict: 'family_id' });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mealHouseholdSummary'] }),
  });
  return { ...query, save };
}

export function useHouseholdMembers() {
  return useQuery({
    queryKey: ['householdMembers'],
    queryFn: async () => {
      const { data, error } = await db.from('household_members').select('*').order('sort_order').order('created_at');
      if (error) throw error;
      return (data || []) as HouseholdMember[];
    },
  });
}

export function useDayGuidelines() {
  return useQuery({
    queryKey: ['mealDayGuidelines'],
    queryFn: async () => {
      const { data, error } = await db.from('meal_day_guidelines').select('*');
      if (error) throw error;
      return DAYS_OF_WEEK.map((day) => {
        const row = (data || []).find((r: any) => r.day_of_week === day);
        return row
          ? { id: row.id, day_of_week: day, guideline: row.guideline ?? '', default_member_ids: row.default_member_ids ?? [], skip: !!row.skip }
          : { day_of_week: day, guideline: '', default_member_ids: [], skip: false };
      }) as DayGuideline[];
    },
  });
}

export function useHouseholdMutations() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ['householdMembers'] });

  const saveMember = useMutation({
    mutationFn: async (m: Partial<HouseholdMember> & { name: string }) => {
      const { id, ...rest } = m;
      const q = id ? db.from('household_members').update(rest).eq('id', id) : db.from('household_members').insert(rest);
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const deleteMember = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.from('household_members').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const saveGuidelines = useMutation({
    mutationFn: async (rows: DayGuideline[]) => {
      const payload = rows.map(({ id, ...r }) => r);
      const { error } = await db.from('meal_day_guidelines').upsert(payload, { onConflict: 'family_id,day_of_week' });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mealDayGuidelines'] }),
  });

  return { saveMember, deleteMember, saveGuidelines };
}

export function toDayPlanInputs(stored: StoredDayPlan[], members: HouseholdMember[]): DayPlanInput[] {
  return stored
    .filter((d) => !d.skip)
    .map((d) => ({
      day: d.day,
      guideline: d.guideline,
      diners: members
        .filter((m) => d.member_ids.includes(m.id))
        .map(({ id, sort_order, ...rest }) => rest),
    }));
}
