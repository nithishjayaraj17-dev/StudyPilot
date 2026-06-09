import React, { useMemo } from "react";
import { useAuth } from "@/lib/auth-context";
import {
  useGetTodayPlan,
  getGetTodayPlanQueryKey,
  useGetChaptersSummary,
  getGetChaptersSummaryQueryKey,
} from "@workspace/api-client-react";
import { ChapterCard } from "@/components/chapter-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  BookOpen,
  CalendarDays,
  Clock,
  Flame,
  CheckCircle2,
} from "lucide-react";

export default function Dashboard() {
  const { profile } = useAuth();

  const exam = profile?.exam ?? "";
  const classLevel = profile?.class ?? "";
  const dailyHours = profile?.daily_study_hours ?? 4;
  const queryEnabled = !!exam && !!classLevel;

  const { data: todayPlan, isLoading: isLoadingToday } = useGetTodayPlan(
    { exam, class: classLevel, daily_hours: dailyHours } as any,
    {
      query: {
        enabled: queryEnabled,
        queryKey: getGetTodayPlanQueryKey({ exam, class: classLevel, daily_hours: dailyHours } as any),
      },
    }
  );

  const { data: summary, isLoading: isLoadingSummary } = useGetChaptersSummary(
    { exam, class: classLevel } as any,
    {
      query: {
        enabled: queryEnabled,
        queryKey: getGetChaptersSummaryQueryKey({ exam, class: classLevel } as any),
      },
    }
  );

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

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{exam} · {classLevel}</p>
        </div>
        <Badge variant="outline" className="font-mono mt-1">
          <Clock className="w-3 h-3 mr-1" />{dailyHours}h / day
        </Badge>
      </div>

      {/* Subject Progress */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <BookOpen className="w-4 h-4 text-primary" />
          <h2 className="font-semibold text-base">Subject Progress</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {isLoadingSummary
            ? Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="rounded-2xl">
                  <CardContent className="p-4">
                    <Skeleton className="h-3 w-20 mb-3" />
                    <Skeleton className="h-7 w-14 mb-2" />
                    <Skeleton className="h-1.5 w-full" />
                  </CardContent>
                </Card>
              ))
            : summary?.map((sub) => (
                <Card key={sub.subject} className="rounded-2xl border-border/50 shadow-sm">
                  <CardHeader className="p-4 pb-1 flex flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      {sub.subject}
                    </CardTitle>
                    <BookOpen className="h-3.5 w-3.5 text-muted-foreground/30" />
                  </CardHeader>
                  <CardContent className="p-4 pt-1">
                    <div className="text-3xl font-bold font-mono tracking-tight">
                      {Math.round(sub.avg_progress)}%
                    </div>
                    <Progress value={sub.avg_progress} className="h-1.5 mt-2 mb-2" />
                    <div className="text-xs text-muted-foreground flex justify-between">
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        {sub.completed}/{sub.total_chapters}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {sub.in_progress} active
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
        </div>
      </section>

      {/* Today's Plan */}
      <section>
        <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-primary" />
            <h2 className="font-semibold text-base">Today's Plan</h2>
            {!isLoadingToday && todayPlan && (
              <Badge variant="secondary" className="font-mono text-xs h-5 px-1.5">
                {todayPlan.length}
              </Badge>
            )}
          </div>

          {!isLoadingToday && todayPlan && todayPlan.length > 0 && (
            <div className="flex items-center gap-2 text-sm">
              <span className="font-mono text-muted-foreground text-xs">
                {plannedHours.toFixed(1)}/{dailyHours}h
              </span>
              <div className="w-20 h-1.5 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {!isLoadingToday && todayPlan && todayPlan.length > 0 && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground mb-4">
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            Hard first · lowest progress · fits your daily goal
          </p>
        )}

        {isLoadingToday ? (
          <div className="space-y-5">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i}>
                <Skeleton className="h-4 w-24 mb-3" />
                <div className="grid grid-cols-1 gap-3">
                  <Skeleton className="h-28 rounded-2xl" />
                  <Skeleton className="h-28 rounded-2xl" />
                </div>
              </div>
            ))}
          </div>
        ) : todaySubjects.length > 0 ? (
          <div className="space-y-5">
            {todaySubjects.map((subject) => {
              const chapters = todayBySubject[subject]!;
              const hrs = chapters.reduce((s, c) => s + (c.estimated_hours ?? 1), 0);
              return (
                <div key={subject}>
                  <div className="flex items-center gap-2 mb-2.5">
                    <h3 className="font-semibold text-sm">{subject}</h3>
                    <Badge variant="outline" className="text-xs font-mono">{hrs.toFixed(1)}h</Badge>
                    <div className="flex-1 h-px bg-border" />
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    {chapters.map((chapter) => (
                      <ChapterCard key={chapter.id} chapter={chapter} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <Card className="border-dashed rounded-2xl">
            <CardContent className="flex flex-col items-center justify-center p-10 text-center">
              <div className="w-11 h-11 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-3">
                <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="font-semibold mb-1">All caught up!</h3>
              <p className="text-sm text-muted-foreground">No pending chapters for today.</p>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
