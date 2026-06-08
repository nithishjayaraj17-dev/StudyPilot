import { Router } from "express";
import { supabase } from "../lib/supabase";
import {
  GetChaptersQueryParams,
  GetChaptersSummaryQueryParams,
  GetTodayPlanQueryParams,
  UpdateChapterProgressParams,
  UpdateChapterProgressBody,
} from "@workspace/api-zod";

const router = Router();

// Biology is only available for NEET
const BIOLOGY_EXAMS = ["NEET"];

// GET /api/chapters
router.get("/chapters", async (req, res) => {
  const parsed = GetChaptersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.message });
  }

  const { exam, class: classFilter, subject } = parsed.data;

  let query = supabase.from("chapters").select("*");

  if (exam) {
    query = query.eq("exam", exam);
  }

  if (classFilter) {
    query = query.eq("class", classFilter);
  }

  if (subject) {
    // Enforce Biology restriction
    if (subject === "Biology" && exam && !BIOLOGY_EXAMS.includes(exam)) {
      return res.json([]);
    }
    query = query.eq("subject", subject);
  } else if (exam && !BIOLOGY_EXAMS.includes(exam)) {
    // If no subject filter but exam excludes biology, filter it out
    query = query.neq("subject", "Biology");
  }

  const { data, error } = await query.order("subject").order("name");

  if (error) {
    req.log.error({ error }, "Failed to fetch chapters");
    return res.status(500).json({ error: error.message });
  }

  return res.json(data ?? []);
});

// GET /api/chapters/summary
router.get("/chapters/summary", async (req, res) => {
  const parsed = GetChaptersSummaryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.message });
  }

  const { exam, class: classFilter } = parsed.data;

  let query = supabase.from("chapters").select("subject, progress, status");

  if (exam) {
    query = query.eq("exam", exam);
    if (!BIOLOGY_EXAMS.includes(exam)) {
      query = query.neq("subject", "Biology");
    }
  }

  if (classFilter) {
    query = query.eq("class", classFilter);
  }

  const { data, error } = await query;

  if (error) {
    req.log.error({ error }, "Failed to fetch chapter summary");
    return res.status(500).json({ error: error.message });
  }

  const rows = data ?? [];

  // Group by subject
  const subjectMap: Record<
    string,
    { total: number; completed: number; in_progress: number; not_started: number; progress_sum: number }
  > = {};

  for (const row of rows) {
    const s = row.subject as string;
    if (!subjectMap[s]) {
      subjectMap[s] = { total: 0, completed: 0, in_progress: 0, not_started: 0, progress_sum: 0 };
    }
    subjectMap[s].total++;
    subjectMap[s].progress_sum += row.progress ?? 0;
    if (row.status === "completed") subjectMap[s].completed++;
    else if (row.status === "in_progress") subjectMap[s].in_progress++;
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
router.get("/chapters/today", async (req, res) => {
  const parsed = GetTodayPlanQueryParams.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.message });
  }

  const { exam, class: classFilter } = parsed.data;

  let query = supabase.from("chapters").select("*").eq("is_today", true);

  if (exam) {
    query = query.eq("exam", exam);
    if (!BIOLOGY_EXAMS.includes(exam)) {
      query = query.neq("subject", "Biology");
    }
  }

  if (classFilter) {
    query = query.eq("class", classFilter);
  }

  const { data, error } = await query.order("subject").order("name");

  if (error) {
    req.log.error({ error }, "Failed to fetch today's plan");
    return res.status(500).json({ error: error.message });
  }

  return res.json(data ?? []);
});

// PATCH /api/chapters/:id/progress
router.patch("/chapters/:id/progress", async (req, res) => {
  const paramsParsed = UpdateChapterProgressParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) {
    return res.status(400).json({ error: "Invalid chapter ID" });
  }

  const bodyParsed = UpdateChapterProgressBody.safeParse(req.body);
  if (!bodyParsed.success) {
    return res.status(400).json({ error: bodyParsed.error.message });
  }

  const { id } = paramsParsed.data;
  const updateData = bodyParsed.data;

  const { data, error } = await supabase
    .from("chapters")
    .update(updateData)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    req.log.error({ error }, "Failed to update chapter progress");
    if (error.code === "PGRST116") {
      return res.status(404).json({ error: "Chapter not found" });
    }
    return res.status(500).json({ error: error.message });
  }

  return res.json(data);
});

export default router;
