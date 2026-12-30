import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import {
  londonDate,
  reminderGroups,
  reminderCopy,
  type AnnualDate,
} from "../_shared/annualDates.ts";
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: key, error: keyError } = await admin
      .from("internal_settings")
      .select("value")
      .eq("key", "push_internal_key")
      .maybeSingle();
    if (keyError) throw keyError;
    if (!key?.value || req.headers.get("X-Internal-Key") !== key.value)
      return json({ error: "Not allowed" }, 403);
    const body = z
      .object({})
      .strict()
      .safeParse(await req.json());
    if (!body.success) return json({ error: "Invalid request" }, 400);
    const now = new Date();
    const today = londonDate(now);
    const hour = Number(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/London",
        hour: "2-digit",
        hourCycle: "h23",
      }).format(now),
    );
    if (hour < 9) return json({ skipped: "Before 9am UK time" });
    const events: AnnualDate[] = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await admin
        .from("annual_events")
        .select("*")
        .order("id")
        .range(offset, offset + 499);
      if (error) throw error;
      events.push(...((data ?? []) as AnnualDate[]));
      if ((data?.length ?? 0) < 500) break;
    }
    const groups = reminderGroups(events, today);
    let delivered = 0;
    let pending = 0;
    for (const group of groups) {
      const copy = reminderCopy(group.events, group.early);
      const { data: batch, error: batchError } = await admin.rpc(
        "create_annual_reminder_batch",
        {
          _family: group.family,
          _date: group.date,
          _kind: group.early ? "early" : "today",
          _title: copy.title,
          _body: copy.body,
        },
      );
      if (batchError) throw batchError;
      const { data: members, error: memberError } = await admin
        .from("family_members")
        .select("user_id")
        .eq("family_id", group.family);
      if (memberError) throw memberError;
      const ids = (members ?? []).map((m) => m.user_id);
      if (!ids.length) continue;
      const { data: prefs, error: prefError } = await admin
        .from("personal_dashboard_settings")
        .select("user_id,annual_notifications")
        .in("user_id", ids);
      if (prefError) throw prefError;
      const allowed = ids.filter(
        (id) =>
          !prefs?.some((p) => p.user_id === id && !p.annual_notifications),
      );
      for (const userId of allowed) {
        const { error: insertError } = await admin
          .from("annual_reminder_deliveries")
          .upsert(
            { batch_id: batch.id, user_id: userId },
            { onConflict: "batch_id,user_id", ignoreDuplicates: true },
          );
        if (insertError) throw insertError;
        const { data: claim, error: claimError } = await admin
          .from("annual_reminder_deliveries")
          .update({
            lease_until: new Date(now.getTime() + 10 * 60_000).toISOString(),
          })
          .eq("batch_id", batch.id)
          .eq("user_id", userId)
          .is("sent_at", null)
          .or(`lease_until.is.null,lease_until.lt.${now.toISOString()}`)
          .select("user_id")
          .maybeSingle();
        if (claimError) throw claimError;
        if (!claim) continue;
        let sent = false;
        try {
          const response = await fetch(
            `${Deno.env.get("SUPABASE_URL")}/functions/v1/send-push-notification`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                apikey: Deno.env.get("SUPABASE_ANON_KEY")!,
                Authorization: `Bearer ${Deno.env.get("SUPABASE_ANON_KEY")!}`,
                "X-Internal-Key": key.value,
              },
              body: JSON.stringify({
                kind: "annual-dates",
                userIds: [userId],
                title: batch.title,
                body: batch.body,
                url: batch.task_id
                  ? `/tasks?task=${batch.task_id}`
                  : "/annual-dates",
                itemId: batch.id,
                taskId: batch.task_id ?? undefined,
              }),
            },
          );
          if (!response.ok)
            throw new Error(`Notification service returned ${response.status}`);
          const result = await response.json();
          sent = result.sent > 0;
        } catch (e) {
          console.error("Annual notification failed", batch.id, e);
        }
        const { error: updateError } = await admin
          .from("annual_reminder_deliveries")
          .update({
            lease_until: null,
            ...(sent ? { sent_at: new Date().toISOString() } : {}),
          })
          .eq("batch_id", batch.id)
          .eq("user_id", userId);
        if (updateError) throw updateError;
        if (sent) delivered++;
        else pending++;
      }
    }
    return json({ groups: groups.length, delivered, pending });
  } catch (e) {
    console.error(e);
    return json({ error: "Annual reminders could not run" }, 500);
  }
});
