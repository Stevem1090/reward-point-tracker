import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSchoolFamily } from "@/hooks/useSchoolEvents";
import { useToast } from "@/hooks/use-toast";
import type { AnnualDate } from "../../supabase/functions/_shared/annualDates";
export type { AnnualDate };
export function useAnnualDates() {
  const family = useSchoolFamily();
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({
    queryKey: ["annual", family.data?.family_id],
    enabled: !!family.data?.family_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("annual_events")
        .select("*")
        .eq("family_id", family.data!.family_id);
      if (error) throw error;
      return data as AnnualDate[];
    },
  });
  const save = useMutation({
    mutationFn: async (
      event: Omit<AnnualDate, "id" | "family_id"> & { id?: string },
    ) => {
      if (!family.data) throw new Error("Family is still loading");
      // Upcoming list rows also contain display-only nextDate/age values.
      const payload = {
        family_id: family.data.family_id,
        kind: event.kind,
        name: event.name,
        month: event.month,
        day: event.day,
        year: event.year,
        details: event.details,
        send_card: event.send_card,
      };
      const result = event.id
        ? await supabase
            .from("annual_events")
            .update(payload)
            .eq("id", event.id)
            .select("id")
            .single()
        : await supabase
            .from("annual_events")
            .insert(payload)
            .select("id")
            .single();
      if (result.error) throw result.error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["annual"] });
      toast({ title: "Annual date saved" });
    },
    onError: (e: Error) =>
      toast({
        title: "Could not save date",
        description: e.message,
        variant: "destructive",
      }),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("annual_events")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["annual"] });
      toast({ title: "Annual date removed" });
    },
    onError: (e: Error) =>
      toast({
        title: "Could not remove date",
        description: e.message,
        variant: "destructive",
      }),
  });
  return { query, save, remove, family };
}
export function useDashboardSettings() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  const key = ["dashboard-settings", user?.id];
  const query = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("personal_dashboard_settings")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const save = useMutation({
    mutationFn: async (value: {
      tile_order?: string[];
      hidden_tiles?: string[];
      full_width_tiles?: string[];
      annual_notifications?: boolean;
      image_tiles?: import('@/utils/dashboardPhotos').DashboardPhoto[];
    }) => {
      if (!user) throw new Error("Sign in first");
      const { error } = await supabase
        .from("personal_dashboard_settings")
        .upsert({ user_id: user.id, ...value }, { onConflict: "user_id" });
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: key });
      toast({ title: "Personal settings saved" });
    },
    onError: (e: Error) =>
      toast({
        title: "Could not save settings",
        description: e.message,
        variant: "destructive",
      }),
  });
  return { query, save };
}
