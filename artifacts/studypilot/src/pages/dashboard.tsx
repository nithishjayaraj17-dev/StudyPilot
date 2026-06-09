import React, { useMemo } from "react";
import { useAuth } from "@/lib/auth-context";
import {
  useGetTodayPlan,
  getGetTodayPlanQueryKey,
  useGetChaptersSummary,
  getGetChaptersSummaryQueryKey,
  useGetChapters,
  getGetChaptersQueryKey,
} from "@workspace/api-client-react";
import { ChapterCard } from "@/components/chapter-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { BookOpen, CalendarDays, Clock, Flame, CheckCircle2, AlertTriangle } from "lucide-react";

const DIFFICULTY_RANK: Record<string, number> = { Hard: 3, Medium: 2, Easy: 1 };

export default function Dashboard() {
  const { profile } = useAuth();

  const exam = profile?.exam ?? "";
  const classLevel = profile?.class ?? "";
  const dailyHours = profile?.daily_study_hours ?? 4;

  const queryEnabled = !!exam && !!classLevel;

  // ── Today's Plan ──────────────────────────────────────────────────────────
  const { data: todayPlan, isLoading: isLoadingToday } = useGetTodayPlan(
    { exam, class: classLevel, daily_hours: dailyHours } as any,
    { query: { enabled: queryEnabled, queryKey: getGetTodayPlanQueryKey({ exam, class: classLevel, daily_hours: dailyHours } as any) } }
  );

  // ── Subject Summary ───────────────────────────────────────────────────────
  const { data: summary, isLoading: isLoadingSummary } = useGetChaptersSummary(
    { exam, class: classLevel } as any,
    { query: { enabled: queryEnabled, queryKey: getGetChaptersSummaryQueryKey({ exam, class: classLevel } as any) } }
  );

  // ── All chapters (for Important tab) ─────────────────────────────────────
  const { data: allChapters, isLoading: isLoadingAll } = useGetChapters(
    { exam, class: classLevel } as any,
    { query: { enabled: queryEnabled, queryKey: getGetChaptersQueryKey({ exam, class: classLevel } as any) } }
  );

  // ── Today grouped by subject ──────────────────────────────────────────────
  const todayBySubject = useMemo(() => {
    if (!todayPlan) return {} as Record<string, typeof todayPlan>;
    return todayPlan.reduce((acc, ch) => {
      if (!acc[ch.subject]) acc[ch.subject] = [];
      acc[ch.subject].push(ch);
      return acc;
    }, {} as Record<string, typeof todayPlan>);
  }, [todayPlan]);

  const todaySubjects = Object.keys(todayBySubject).sort();

  const plannedHours = useMemo(
    () => todayPlan?.reduce((s, c) => s + (c.estimated_hours ?? 1), 0) ?? 0,
    [todayPlan]
  );
  const budgetPct = Math.min(100, Math.round((plannedHours / dailyHours) * 100));

  // ── Important chapters ────────────────────────────────────────────────────
  // Filter: progress < 100 (all incomplete — exam/class/subject already filtered by backend)
  // Sort:   1) difficulty Hard→Medium→Easy  2) lowest progress first  3) highest estimated_hours first
  const importantBySubject = useMemo(() => {
    if (!allChapters) return {} as Record<string, typeof allChapters>;
    const filtered = allChapters
      .filter((c) => c.progress < 100)
      .sort((a, b) => {
        const dd = (DIFFICULTY_RANK[b.difficulty ?? ""] ?? 0) - (DIFFICULTY_RANK[a.difficulty ?? ""] ?? 0);
        if (dd !== 0) return dd;
        const dp = a.progress - b.progress;
        if (dp !== 0) return dp;
        return (b.estimated_hours ?? 0) - (a.estimated_hours ?? 0);
      });
    return filtered.reduce((acc, ch) => {
      if (!acc[ch.subject]) acc[ch.subject] = [];
      acc[ch.subject].push(ch);
      return acc;
    }, {} as Record<string, typeof allChapters>);
  }, [allChapters]);

  const importantSubjects = Object.keys(importantBySubject).sort();
  const importantTotal = allChapters?.filter((c) => c.progress < 100).length ?? 0;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Page header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">{exam} · {classLevel}</p>
      </div>

      {/* Subject Progress cards */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-semibold">Subject Progress</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoadingSummary
            ? Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}>
                  <CardHeader className="p-4 pb-2"><Skeleton className="h-4 w-24 mb-2" /><Skeleton className="h-8 w-16" /></CardHeader>
                  <CardContent className="p-4 pt-0"><Skeleton className="h-2 w-full mt-2" /><Skeleton className="h-3 w-full mt-3" /></CardContent>
                </Card>
              ))
            : summary?.map((sub) => (
                <Card key={sub.subject} className="border-border/50">
                  <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-sm font-medium text-muted-foreground">{sub.subject}</CardTitle>
                    <BookOpen className="h-4 w-4 text-muted-foreground/40" />
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <div className="text-2xl font-bold font-mono">{Math.round(sub.avg_progress)}%</div>
                    <Progress value={sub.avg_progress} className="h-1.5 mt-3 mb-2" />
                    <div className="text-xs text-muted-foreground flex justify-between">
                      <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />{sub.completed}/{sub.total_chapters} done</span>
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{sub.in_progress} active</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
        </div>
      </section>

      {/* Tabs: Today's Plan + Important Chapters */}
      <Tabs defaultValue="today" className="w-full">
        <TabsList className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex h-10 mb-2">
          <TabsTrigger value="today" className="flex items-center gap-1.5 text-sm">
            <CalendarDays className="w-4 h-4" />
            Today's Plan
            {!isLoadingToday && todayPlan && (
              <Badge variant="secondary" className="ml-1 font-mono text-xs h-5 px-1.5">
                {todayPlan.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="important" className="flex items-center gap-1.5 text-sm">
            <AlertTriangle className="w-4 h-4" />
            Important
            {!isLoadingAll && importantTotal > 0 && (
              <Badge variant="destructive" className="ml-1 font-mono text-xs h-5 px-1.5">
                {importantTotal}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* ── TODAY'S PLAN TAB ─────────────────────────────────────────────── */}
        <TabsContent value="today" className="mt-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              Ordered by difficulty (Hard first), then lowest progress
            </p>
            {!isLoadingToday && todayPlan && todayPlan.length > 0 && (
              <div className="flex items-center gap-3 text-sm shrink-0">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  <span className="font-mono font-medium">
                    {plannedHours.toFixed(1)}<span className="text-muted-foreground/60">/{dailyHours}h</span>
                  </span>
                </div>
                <div className="w-24 h-1.5 rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${budgetPct}%` }} />
                </div>
              </div>
            )}
          </div>

          {isLoadingToday ? (
            <LoadingGrid />
          ) : todaySubjects.length > 0 ? (
            <div className="space-y-6">
              {todaySubjects.map((subject) => {
                const chapters = todayBySubject[subject]!;
                const hrs = chapters.reduce((s, c) => s + (c.estimated_hours ?? 1), 0);
                return (
                  <SubjectGroup key={subject} subject={subject} hours={hrs} chapters={chapters} />
                );
              })}
            </div>
          ) : (
            <EmptyState icon={<CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400" />} bg="bg-green-100 dark:bg-green-900/30" title="All caught up!" body={`No pending chapters for ${exam} · ${classLevel}.`} />
          )}
        </TabsContent>

        {/* ── IMPORTANT CHAPTERS TAB ───────────────────────────────────────── */}
        <TabsContent value="important" className="mt-4 space-y-4">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            Hard chapters with incomplete progress — tackle these first
          </p>

          {isLoadingAll ? (
            <LoadingGrid />
          ) : importantSubjects.length > 0 ? (
            <div className="space-y-6">
              {importantSubjects.map((subject) => {
                const chapters = importantBySubject[subject]!;
                const hrs = chapters.reduce((s, c) => s + (c.estimated_hours ?? 1), 0);
                return (
                  <SubjectGroup key={subject} subject={subject} hours={hrs} chapters={chapters} />
                );
              })}
            </div>
          ) : (
            <EmptyState icon={<CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400" />} bg="bg-green-100 dark:bg-green-900/30" title="All Hard chapters done!" body="You've completed all hard chapters. Great work!" />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ── Shared sub-components ────────────────────────────────────────────────────

interface ChapterLike {
  id: string | number;
  subject: string;
  name: string;
  progress: number;
  status: string;
  is_today: boolean;
  difficulty?: string;
  estimated_hours?: number;
  class: string;
  exam: string;
}

function SubjectGroup({
  subject,
  hours,
  chapters,
}: {
  subject: string;
  hours: number;
  chapters: ChapterLike[];
}) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <h3 className="font-semibold text-base">{subject}</h3>
        <Badge variant="outline" className="text-xs font-mono">{hours.toFixed(1)}h</Badge>
        <div className="flex-1 h-px bg-border" />
        <span className="text-xs text-muted-foreground shrink-0">
          {chapters.length} chapter{chapters.length !== 1 ? "s" : ""}
        </span>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {chapters.map((chapter) => (
          <ChapterCard key={chapter.id} chapter={chapter as any} />
        ))}
      </div>
    </div>
  );
}

function LoadingGrid() {
  return (
    <div className="space-y-6">
      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i}>
          <Skeleton className="h-5 w-28 mb-3" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ icon, bg, title, body }: { icon: React.ReactNode; bg: string; title: string; body: string }) {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center p-12 text-center">
        <div className={`w-12 h-12 rounded-full ${bg} flex items-center justify-center mb-4`}>{icon}</div>
        <h3 className="text-lg font-medium mb-1">{title}</h3>
        <p className="text-sm text-muted-foreground max-w-sm">{body}</p>
      </CardContent>
    </Card>
  );
}
