import { geminiJson, geminiErrorResponse } from "../_shared/gemini.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { getCaller } from "../_shared/auth.ts";
import {
  ALL_DAYS, DayPlan, HistoryMeal, bucketRecentMeals, servingsFor, buildHouseholdContext, normaliseMealName, eligibleLibraryRating, suggestionProblems,
} from "./planning.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Deliberately light: a few common-sense principles, the family's own day guidelines and
// who's eating, plus a decaying recency rule. No rigid quotas or counting rules.
const SYSTEM_PROMPT = `You plan dinners for a household, choosing mainly from their own recipe library.

HOW TO PLAN EACH DAY
- family_context contains the saved family summary, who is eating and each day's own guideline. Use these for cooking time, equipment, routine, cuisines and familiarity; do not invent household rules when they are unspecified.
- Fit spice and food choices to the diners' explicit spice_preference, loves, dislikes and cooking_notes and the family summary. Never infer spice tolerance or adventurousness from age, relationship or an adult-only night.
- Never include anything a diner is allergic to. Respect every diner's dislikes and spice limits, even if the family summary is more adventurous. Lean towards what they love.
- Specific day guidelines and this week's extra notes refine the general summary, but never override allergies or a diner's food restrictions.

USE THE LIBRARY
- Choose mainly from library_recipes. When you use one, copy its name EXACTLY into meal_name.
- Use ratings as one signal, not a ranking to always pick the same favourites. Rotate in unrated recipes and suitable recipes rated 3–3.9 stars; unrated means untried, not disliked. Take feedback notes into account.
- Suggest fresh non-library ideas when they fit the family summary and day plans well, even when a library recipe could work. For a full week, aim for one or two fresh ideas alongside library meals, not a rigid quota. For partial regeneration, consider the retained week's balance before adding more new ideas. Explicit household preferences and weekly notes take priority.

VARIETY (use judgement, not rules)
- Keep the week naturally varied: avoid the same main protein or same style of dish night after night, and mix up carbs and cuisines.
- These are soft goals. The household's own habits and a great fit for the day matter more than perfect variety; consecutive proteins or styles are fine if the family prefers them.

RECENT MEALS
- last_week_meals: do NOT repeat these or close variants.
- two_three_weeks_ago: prefer something fresher, but a meal from this list is fine if it is clearly the best fit for that day (e.g. a top-rated favourite that suits the guideline perfectly).
- Anything older is free to use.
- Never duplicate current_week_meals or rejected_this_week.

For each meal give a one-sentence reason saying why it suits that day and its diners.`;

interface AiMeal {
  day_of_week: string;
  meal_name: string;
  description: string;
  estimated_cook_minutes: number;
  is_spicy: boolean;
  reason: string;
}

type Client = any;

async function fetchHistory(supabase: Client, targetWeekStart: string): Promise<HistoryMeal[]> {
  const from = new Date(Date.parse(targetWeekStart + "T00:00:00Z") - 28 * 86400000).toISOString().slice(0, 10);
  const { data: plans } = await supabase
    .from("meal_plans").select("id, week_start_date")
    .gte("week_start_date", from).lt("week_start_date", targetWeekStart);
  if (!plans?.length) return [];
  const weekById = new Map(plans.map((p: any) => [p.id, p.week_start_date]));
  const { data: meals } = await supabase
    .from("meals").select("meal_name, meal_plan_id, status")
    .in("meal_plan_id", plans.map((p: any) => p.id));
  return (meals || [])
    .filter((m: any) => m.status !== "rejected" && m.meal_name?.trim())
    .map((m: any) => ({ meal_name: m.meal_name, week_start_date: weekById.get(m.meal_plan_id) as string }));
}

async function fetchLibrary(supabase: Client) {
  const { data: recipes } = await supabase
    .from("recipes").select("id, name, estimated_cook_minutes, description").limit(400);
  const { data: ratings } = await supabase.from("meal_ratings").select("recipe_id, rating, notes").not("recipe_id", "is", null);
  const agg = new Map<string, { total: number; count: number; notes: string[] }>();
  for (const r of ratings || []) {
    const a = agg.get(r.recipe_id) || { total: 0, count: 0, notes: [] };
    a.total += r.rating; a.count++;
    if (r.notes && a.notes.length < 2) a.notes.push(r.notes);
    agg.set(r.recipe_id, a);
  }
  return (recipes || [])
    .map((r: any) => {
      const a = agg.get(r.id);
      return { ...r, avg: a ? a.total / a.count : null, notes: a?.notes ?? [] };
    })
    .filter((r: any) => eligibleLibraryRating(r.avg));
}

async function fetchHousehold(supabase: Client) {
  const { data } = await supabase.from("household_members").select("*").order("sort_order");
  return data || [];
}

async function fetchSummary(supabase: Client): Promise<string> {
  const { data, error } = await supabase.from('meal_household_settings').select('summary').maybeSingle();
  if (error) throw error;
  return data?.summary ?? '';
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const caller = await getCaller(req);
    if (!caller) {
      return new Response(JSON.stringify({ error: "Not signed in" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const body = await req.json().catch(() => ({}));
    const { preferences, excludeMeals, rejectedMeals, daysToRegenerate } = body;
    const weekStartDate: string = typeof body.weekStartDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.weekStartDate)
      ? body.weekStartDate : new Date().toISOString().slice(0, 10);
    const inputPlans: DayPlan[] = Array.isArray(body.dayPlans) ? body.dayPlans.slice(0, 7) : [];

    const supabase = caller.client as Client;
    const [history, library, household, summary] = await Promise.all([
      fetchHistory(supabase, weekStartDate), fetchLibrary(supabase), fetchHousehold(supabase), fetchSummary(supabase),
    ]);

    // Without a "who's in" step, assume everyone in the household eats every day.
    const planByDay = new Map<string, DayPlan>();
    for (const day of ALL_DAYS) {
      const given = inputPlans.find((p) => p.day === day);
      planByDay.set(day, given ?? { day, diners: household, guideline: "" });
    }
    const requested: string[] = Array.isArray(daysToRegenerate) && daysToRegenerate.length
      ? daysToRegenerate
      : inputPlans.length ? inputPlans.map((p) => p.day) : [...ALL_DAYS];
    const days = ALL_DAYS.filter((d) => requested.includes(d));
    if (!days.length) {
      return new Response(JSON.stringify({ meals: [] }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { hardBlock, softAvoid } = bucketRecentMeals(history, weekStartDate);
    let currentWeek: string[] = Array.isArray(excludeMeals) ? excludeMeals.filter((m) => typeof m === 'string') : [];
    // Read retained meals through the caller's family-scoped client, not client exclusions alone.
    if (body.mealPlanId !== undefined) {
      if (typeof body.mealPlanId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.mealPlanId)) {
        return new Response(JSON.stringify({ error: 'Invalid meal plan' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
      if (Array.isArray(daysToRegenerate) && daysToRegenerate.length) {
        const { data: retained, error } = await supabase.from('meals')
          .select('meal_name, day_of_week, status, meal_type').eq('meal_plan_id', body.mealPlanId);
        if (error) throw error;
        currentWeek = [...new Set([...currentWeek, ...(retained || [])
          .filter((m: any) => !days.includes(m.day_of_week) && m.status !== 'skipped'
            && (!m.meal_type || m.meal_type === 'dinner') && m.meal_name?.trim())
          .map((m: any) => m.meal_name.trim())])];
      }
    }
    const rejected: { name: string; reason: string }[] = rejectedMeals || [];

    const context = buildHouseholdContext(summary, ALL_DAYS.flatMap((day) => {
      const p = planByDay.get(day);
      return p ? [p] : [];
    }));

    const libraryLines = library.map((r: any) => {
      const rating = r.avg !== null ? ` ★${r.avg.toFixed(1)}` : "";
      const notes = r.notes.length ? ` – "${r.notes.join('"; "')}"` : "";
      return `- "${r.name}" (${r.estimated_cook_minutes ?? "?"} mins)${rating || " (unrated)"}${notes}${r.description ? ` — ${r.description}` : ""}`;
    }).join("\n");

    const userPrompt = `Plan dinners for these days:

family_context:
${JSON.stringify(context, null, 2)}

library_recipes:
${libraryLines || "(empty)"}

last_week_meals (do not repeat):
${hardBlock.map((m) => "- " + m).join("\n") || "(none)"}

two_three_weeks_ago (prefer fresher, allowed if clearly best fit):
${softAvoid.map((m) => `- ${m.name} (${m.weeksAgo} weeks ago)`).join("\n") || "(none)"}
${currentWeek.length ? `\ncurrent_week_meals (never duplicate):\n${currentWeek.map((m) => "- " + m).join("\n")}\n` : ""}${rejected.length ? `\nrejected_this_week (never suggest again; use the reason):\n${rejected.map((m) => `- ${m.name} (${m.reason})`).join("\n")}\n` : ""}${preferences ? `\nExtra notes for this week: ${preferences}\n` : ""}
Return exactly one dinner for each of: ${days.join(", ")}.`;

    console.log("generate-meal-plan", { days, library: library.length, hard: hardBlock.length, soft: softAvoid.length, household: household.length });

    const generate = async (correction = "") => (await geminiJson<{ meals: AiMeal[] }>({
      system: SYSTEM_PROMPT,
      user: userPrompt + correction,
      temperature: 0.8,
      schema: {
        type: "object",
        properties: {
          meals: {
            type: "array",
            items: {
              type: "object",
              properties: {
                day_of_week: { type: "string", enum: [...ALL_DAYS] },
                meal_name: { type: "string" },
                description: { type: "string" },
                estimated_cook_minutes: { type: "number" },
                is_spicy: { type: "boolean" },
                reason: { type: "string" },
              },
              required: ["day_of_week", "meal_name", "description", "estimated_cook_minutes", "is_spicy", "reason"],
            },
          },
        },
        required: ["meals"],
      },
    })).meals || [];

    let ai = await generate();
    const blocked = [...hardBlock, ...currentWeek, ...rejected.map(m => m.name)];
    let problems = suggestionProblems(ai, days, blocked);
    if (problems.length) {
      console.warn('Retrying invalid meal suggestions:', problems);
      ai = await generate(`\nYour previous suggestions had these errors: ${problems.join('; ')}. Replace these suggestions and return the complete requested set without duplicates or blocked meals.`);
      problems = suggestionProblems(ai, days, blocked);
    }
    if (problems.length) {
      return new Response(JSON.stringify({ error: 'The suggestions repeated an existing or recent meal. Your plan is unchanged; please try again.' }),
        { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const libByName = new Map(library.map((r: any) => [normaliseMealName(r.name), r]));
    const meals = days.map((day) => {
      const m = ai.find((x) => x.day_of_week === day);
      const servings = servingsFor(planByDay.get(day));
      if (!m) {
        return { day_of_week: day, meal_name: "Meal suggestion unavailable", description: "Please regenerate or add manually",
          suggested_url: "", url_confidence: "low", estimated_cook_minutes: 30, servings, is_spicy: false, recipe_id: null, source_type: "ai_generated" };
      }
      const lib: any = libByName.get(normaliseMealName(m.meal_name));
      return {
        day_of_week: day,
        meal_name: lib ? lib.name : m.meal_name,
        description: m.reason ? `${m.description} — ${m.reason}` : m.description,
        suggested_url: "",
        url_confidence: "low",
        estimated_cook_minutes: lib?.estimated_cook_minutes ?? m.estimated_cook_minutes,
        servings,
        is_spicy: m.is_spicy,
        recipe_id: lib ? lib.id : null,
        source_type: lib ? "user_library" : "ai_generated",
      };
    });

    console.log("Generated:", meals.map((m) => `${m.day_of_week}: ${m.meal_name} x${m.servings} (${m.source_type})`));
    return new Response(JSON.stringify({ meals }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error) {
    console.error("Error generating meal plan:", error);
    return geminiErrorResponse(error, corsHeaders);
  }
});
