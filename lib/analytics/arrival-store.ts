import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { Arrival, ArrivalEvent } from "@/lib/analytics/arrival";

/** Never throws: until supabase/attribution-schema.sql has been run, counting is skipped and the site works as before. */
export async function recordArrival(event: ArrivalEvent, arrival: Arrival): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;
  const { error } = await supabase.rpc("increment_site_arrival", { p_event: event, p_arrival: arrival });
  if (error) console.warn("Arrival not counted:", error.message);
}

export type ArrivalStats = Partial<Record<ArrivalEvent, Partial<Record<Arrival, number>>>>;

/** Totals for the last `days` days (UTC), by event and arrival. Empty when the table does not exist yet. */
export async function getArrivalStats(days = 30): Promise<ArrivalStats> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return {};
  const since = new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from("site_arrival_daily")
    .select("event,arrival,arrival_count")
    .gte("arrival_date", since);
  if (error) return {};
  const stats: ArrivalStats = {};
  for (const row of data ?? []) {
    const event = row.event as ArrivalEvent;
    const arrival = row.arrival as Arrival;
    const byArrival = (stats[event] ??= {});
    byArrival[arrival] = (byArrival[arrival] ?? 0) + Number(row.arrival_count ?? 0);
  }
  return stats;
}
