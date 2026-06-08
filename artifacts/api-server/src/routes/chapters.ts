import { Router } from "express";
import { supabase } from "../lib/supabase";

const router = Router();

const BIOLOGY_EXAMS = ["NEET", "MHT-CET PCB"];
const TABLE = "chapters_new";

const DIFFICULTY_RANK: Record<string, number> = {
  Hard: 3,
  Medium: 2,
  Easy: 1,
};

function applyBiologyFilter(query: ReturnType<typeof supabase.from>, exam?: string) {
  if (exam && !BIOLOGY_EXAMS.includes(exam)) {
    return query.neq("subject", "biology");
  }
  return query;
}

// GET /api/chapters
router.get("/chapters", async (req, res) => {
  const { exam, class: classFilter, subject } = req.query as Record<string, string | undefined>;

  let query = supabase.from(TABLE).select("*");

  if (exam) query = query.eq("exam", exam);
  if (classFilter) query = query.eq("class", classFilter);

  if (subject) {
    if (subject.toLowerCase() === "biology" && exam && !BIOLOGY_EXAMS.includes(exam)) {
      return res.json([]);
    }
    query = query.eq("subject", subject.toLowerCase());
  } else {
    query = applyBiologyFilter(query, exam);
  }

  const { data, error } = await query.order("subject").order("chapter_name");

  if (error) {
    req.log.error({ error }, "Failed to fetch chapters");
    return res.status(500).json({ error: error.message });
  }

  return res.json((data ?? []).map(mapRow));
});

// GET /api/chapters/summary
router.get("/chapters/summary", async (req, res) => {
  const { exam, class: classFilter } = req.query as Record<string, string | undefined>;

  let query = supabase.from(TABLE).select("subject, progress, status");

  if (exam) {
    query = query.eq("exam", exam);
    query = applyBiologyFilter(query, exam);
  }
  if (classFilter) query = query.eq("class", classFilter);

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
    const s = capitalize(row.subject as string);
    if (!subjectMap[s]) subjectMap[s] = { total: 0, completed: 0, in_progress: 0, not_started: 0, progress_sum: 0 };
    subjectMap[s].total++;
    subjectMap[s].progress_sum += row.progress ?? 0;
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

// GET /api/chapters/today
// Algorithm:
//   1. Fetch all non-completed chapters for the given exam/class
//   2. Sort by difficulty DESC (Hard→Medium→Easy), then progress ASC (lowest first)
//   3. Greedily select chapters whose estimated_hours fit within the daily_hours budget
//   4. Return selected chapters (grouped by subject on the frontend)
router.get("/chapters/today", async (req, res) => {
  const { exam, class: classFilter, daily_hours } = req.query as Record<string, string | undefined>;
  const budgetHours = parseFloat(daily_hours ?? "") || 4;

  let query = supabase.from(TABLE).select("*");

  if (exam) {
    query = query.eq("exam", exam);
    query = applyBiologyFilter(query, exam);
  }
  if (classFilter) query = query.eq("class", classFilter);

  // Exclude completed chapters
  query = query.neq("status", "Completed");

  const { data, error } = await query;

  if (error) {
    req.log.error({ error }, "Failed to fetch today's plan");
    return res.status(500).json({ error: error.message });
  }

  const rows = data ?? [];

  // Sort: difficulty DESC, then progress ASC (prioritise low-progress hard chapters)
  rows.sort((a, b) => {
    const da = DIFFICULTY_RANK[a.difficulty as string] ?? 0;
    const db = DIFFICULTY_RANK[b.difficulty as string] ?? 0;
    if (db !== da) return db - da;
    return ((a.progress as number) ?? 0) - ((b.progress as number) ?? 0);
  });

  // Greedy fill within budget
  const selected: typeof rows = [];
  let hoursUsed = 0;

  for (const ch of rows) {
    const est = (ch.estimated_hours as number) ?? 1;
    if (hoursUsed + est <= budgetHours + 0.5) {
      // +0.5 tolerance so a single chapter slightly over budget still shows
      selected.push(ch);
      hoursUsed += est;
    }
    if (hoursUsed >= budgetHours) break;
  }

  // If nothing was selected (e.g. every chapter > budget), include the top-priority one anyway
  if (selected.length === 0 && rows.length > 0) {
    selected.push(rows[0]);
  }

  return res.json(selected.map(mapRow));
});

// PATCH /api/chapters/:id/progress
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

function mapRow(row: Record<string, unknown>) {
  const st = ((row.status as string) ?? "Not Started").toLowerCase().replace(/ /g, "_");
  return {
    id: row.id,
    name: row.chapter_name,
    subject: capitalize(row.subject as string),
    class: (row.class as string).replace("Class ", ""),
    exam: row.exam,
    progress: row.progress ?? 0,
    status: st,
    is_today: st === "in_progress" || (row.progress as number) === 0,
    difficulty: row.difficulty ?? null,
    estimated_hours: row.estimated_hours ?? null,
  };
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function deriveStatus(progress: number) {
  if (progress === 0) return "not_started";
  if (progress >= 100) return "completed";
  return "in_progress";
}

function mapStatusToDb(status: string) {
  switch (status) {
    case "completed": return "Completed";
    case "in_progress": return "In Progress";
    default: return "Not Started";
  }
}

export default router;
