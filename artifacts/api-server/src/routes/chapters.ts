import { Router } from "express";
import { supabase } from "../lib/supabase";

const router = Router();
const TABLE = "chapters_new";

const DIFFICULTY_RANK: Record<string, number> = { Hard: 3, Medium: 2, Easy: 1 };

/**
 * Strict per-exam subject whitelist — uses exact DB casing.
 * DB stores: "physics", "chemistry", "mathematics", "Biology"
 */
const EXAM_ALLOWED_SUBJECTS: Record<string, string[]> = {
  "JEE Main":    ["physics", "chemistry", "mathematics"],
  "NEET":        ["physics", "chemistry", "Biology"],
  "MHT-CET PCM": ["physics", "chemistry", "mathematics"],
  "MHT-CET PCB": ["physics", "chemistry", "Biology"],
};

function applyExamSubjectFilter(
  query: ReturnType<typeof supabase.from>,
  exam: string | undefined,
) {
  const allowed = exam ? EXAM_ALLOWED_SUBJECTS[exam] : undefined;
  if (allowed) {
    return (query as any).in("subject", allowed);
  }
  return query;
}

// ─── GET /api/chapters ──────────────────────────────────────────────────────
router.get("/chapters", async (req, res) => {
  const { exam, class: classFilter } = req.query as Record<string, string | undefined>;

  if (!exam || !classFilter) {
    return res.status(400).json({ error: "exam and class query params are required" });
  }

  let query = supabase.from(TABLE).select("*").eq("exam", exam).eq("class", classFilter);
  query = applyExamSubjectFilter(query, exam);

  const { data, error } = await query.order("subject").order("chapter_name");
  if (error) {
    req.log.error({ error }, "Failed to fetch chapters");
    return res.status(500).json({ error: error.message });
  }

  return res.json((data ?? []).map(mapRow));
});

// ─── GET /api/chapters/summary ──────────────────────────────────────────────
router.get("/chapters/summary", async (req, res) => {
  const { exam, class: classFilter } = req.query as Record<string, string | undefined>;

  if (!exam || !classFilter) {
    return res.status(400).json({ error: "exam and class query params are required" });
  }

  let query = supabase
    .from(TABLE)
    .select("subject, progress, status")
    .eq("exam", exam)
    .eq("class", classFilter);
  query = applyExamSubjectFilter(query, exam);

  const { data, error } = await query;
  if (error) {
    req.log.error({ error }, "Failed to fetch chapter summary");
    return res.status(500).json({ error: error.message });
  }

  const rows = data ?? [];
  const subjectMap: Record<string, {
    total: number; completed: number; in_progress: number; not_started: number; progress_sum: number;
  }> = {};

  for (const row of rows) {
    const s = normalizeSubjectDisplay(row.subject as string);
    if (!subjectMap[s]) subjectMap[s] = { total: 0, completed: 0, in_progress: 0, not_started: 0, progress_sum: 0 };
    subjectMap[s].total++;
    subjectMap[s].progress_sum += (row.progress as number) ?? 0;
    const st = (row.status as string).toLowerCase();
    if (st === "completed") subjectMap[s].completed++;
    else if (st === "in progress") subjectMap[s].in_progress++;
    else subjectMap[s].not_started++;
  }

  const summary = Object.entries(subjectMap).map(([subject, stats]) => ({
    subject,
    total_chapters: stats.total,
    completed: stats.completed,
    in_progress: stats.in_progress,
    not_started: stats.not_started,
    avg_progress: stats.total > 0 ? Math.round(stats.progress_sum / stats.total) : 0,
  }));

  return res.json(summary);
});

// ─── GET /api/chapters/today ────────────────────────────────────────────────
// Algorithm:
//   1. Fetch all non-completed chapters for exam + class (strict subject whitelist applied)
//   2. Sort: difficulty DESC (Hard→Medium→Easy), then progress ASC (least done first)
//   3. Greedy fill up to daily_hours budget using estimated_hours
router.get("/chapters/today", async (req, res) => {
  const { exam, class: classFilter, daily_hours } = req.query as Record<string, string | undefined>;

  if (!exam || !classFilter) {
    return res.status(400).json({ error: "exam and class query params are required" });
  }

  const budgetHours = parseFloat(daily_hours ?? "") || 4;

  let query = supabase
    .from(TABLE)
    .select("*")
    .eq("exam", exam)
    .eq("class", classFilter)
    .neq("status", "Completed");
  query = applyExamSubjectFilter(query, exam);

  const { data, error } = await query;
  if (error) {
    req.log.error({ error }, "Failed to fetch today's plan");
    return res.status(500).json({ error: error.message });
  }

  const rows = data ?? [];

  // Sort: difficulty DESC, then progress ASC
  rows.sort((a, b) => {
    const da = DIFFICULTY_RANK[a.difficulty as string] ?? 0;
    const db = DIFFICULTY_RANK[b.difficulty as string] ?? 0;
    if (db !== da) return db - da;
    return ((a.progress as number) ?? 0) - ((b.progress as number) ?? 0);
  });

  // Greedy fill
  const selected: typeof rows = [];
  let hoursUsed = 0;

  for (const ch of rows) {
    const est = (ch.estimated_hours as number) ?? 1;
    if (hoursUsed + est <= budgetHours + 0.5) {
      selected.push(ch);
      hoursUsed += est;
    }
    if (hoursUsed >= budgetHours) break;
  }

  // Always show at least 1 chapter even if it exceeds budget
  if (selected.length === 0 && rows.length > 0) {
    selected.push(rows[0]);
  }

  return res.json(selected.map(mapRow));
});

// ─── PATCH /api/chapters/:id/progress ───────────────────────────────────────
router.patch("/chapters/:id/progress", async (req, res) => {
  const { id } = req.params;
  const { progress, status } = req.body;

  if (typeof progress !== "number" || progress < 0 || progress > 100) {
    return res.status(400).json({ error: "progress must be a number 0–100" });
  }

  const dbStatus = mapStatusToDb(status ?? deriveStatus(progress));

  const { data, error } = await supabase
    .from(TABLE)
    .update({ progress, status: dbStatus })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    req.log.error({ error }, "Failed to update chapter progress");
    if (error.code === "PGRST116") return res.status(404).json({ error: "Chapter not found" });
    return res.status(500).json({ error: error.message });
  }

  return res.json(mapRow(data));
});

// ─── Helpers ────────────────────────────────────────────────────────────────

function mapRow(row: Record<string, unknown>) {
  const st = ((row.status as string) ?? "Not Started").toLowerCase().replace(/ /g, "_");
  return {
    id: String(row.id),
    name: row.chapter_name,
    subject: normalizeSubjectDisplay(row.subject as string),
    class: (row.class as string).replace("Class ", ""),
    exam: row.exam,
    progress: (row.progress as number) ?? 0,
    status: st,
    is_today: st === "in_progress" || (row.progress as number) === 0,
    difficulty: (row.difficulty as string) ?? null,
    estimated_hours: (row.estimated_hours as number) ?? null,
  };
}

/** Normalize subject names to consistent Title Case for display */
function normalizeSubjectDisplay(subject: string): string {
  if (!subject) return subject;
  return subject.charAt(0).toUpperCase() + subject.slice(1).toLowerCase();
}

function deriveStatus(progress: number) {
  if (progress === 0) return "not_started";
  if (progress >= 100) return "completed";
  return "in_progress";
}

function mapStatusToDb(status: string) {
  switch (status) {
    case "completed":  return "Completed";
    case "in_progress": return "In Progress";
    default:           return "Not Started";
  }
}

export default router;
