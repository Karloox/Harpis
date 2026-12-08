// Works with both the server and the browser Supabase client.
import type { SupabaseClient } from "@supabase/supabase-js";
import { today } from "./dates.ts";
import { ddmm, type OriginType } from "./tasks.ts";

/** PostgREST returns at most 1000 rows per request; page through the rest so counters stay right. */
export async function selectAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + 999);
    if (error) throw new Error(error.message);
    const batch = data as T[];
    rows.push(...batch);
    if (batch.length < 1000) return rows;
  }
}

export type Origin = { label: string; href?: string; quote?: string };
type Meeting = { title: string; starts_at: string; deleted_at: string | null };

const GONE = { meeting: "Reunião excluída", decision: "Decisão excluída", document: "Documento excluído" };

/** RN-013: chip label and link for each task, keyed by task id. */
export async function getOrigins(
  supabase: SupabaseClient,
  tasks: { id: string; origin_type: OriginType; origin_id: string | null }[],
  timeZone: string,
): Promise<Record<string, Origin>> {
  const ids = (type: OriginType) => [...new Set(tasks.filter((t) => t.origin_type === type).map((t) => t.origin_id!))];
  const found = new Map<string, Origin>();

  async function load<T>(table: string, columns: string, list: string[], add: (row: T) => void) {
    // chunked so the query string stays short
    for (let i = 0; i < list.length; i += 100) {
      const { data, error } = await supabase.from(table).select(columns).in("id", list.slice(i, i + 100));
      if (error) throw new Error(error.message);
      (data as unknown as T[]).forEach(add);
    }
  }
  const meetingLabel = (kind: string, m: Meeting) =>
    `${kind} ${ddmm(today(timeZone, new Date(m.starts_at)))} · ${m.title}`;

  await Promise.all([
    load<Meeting & { id: string }>("meetings", "id, title, starts_at, deleted_at", ids("meeting"), (m) => {
      if (!m.deleted_at) found.set(m.id, { label: meetingLabel("Reunião", m), href: `/reunioes/${m.id}` });
    }),
    load<{ id: string; text: string; meeting_id: string; meetings: Meeting }>(
      "decisions",
      "id, text, meeting_id, meetings(title, starts_at, deleted_at)",
      ids("decision"),
      (d) => {
        if (d.meetings.deleted_at) return;
        found.set(d.id, { label: meetingLabel("Decisão", d.meetings), href: `/reunioes/${d.meeting_id}`, quote: d.text });
      },
    ),
    load<{ id: string; title: string; deleted_at: string | null }>(
      "documents",
      "id, title, deleted_at",
      ids("document"),
      (d) => {
        if (!d.deleted_at) found.set(d.id, { label: d.title, href: `/documentos/${d.id}` });
      },
    ),
  ]);

  return Object.fromEntries(
    tasks.map((t) => [
      t.id,
      t.origin_type === "manual" ? { label: "Manual" } : (found.get(t.origin_id!) ?? { label: GONE[t.origin_type] }),
    ]),
  );
}
