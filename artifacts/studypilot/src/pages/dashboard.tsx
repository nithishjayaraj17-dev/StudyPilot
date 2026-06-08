import React from "react";
import { useFilters } from "@/lib/filter-context";
import {
  useGetTodayPlan,
  getGetTodayPlanQueryKey,
  useGetChaptersSummary,
  getGetChaptersSummaryQueryKey,
} from "@workspace/api-client-react";
import { ChapterCard } from "@/components/chapter-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { BookOpen, Target, CalendarDays } from "lucide-react";

export default function Dashboard() {
  const { filters } = useFilters();

  const examParam = filters.exam as any;
  const classParam = filters.classLevel as any;

  const { data: todayPlan, isLoading: isLoadingToday } = useGetTodayPlan(
    { exam: examParam, class: classParam },
    { query: { queryKey: getGetTodayPlanQueryKey({ exam: examParam, class: classParam }) } }
  );

  const { data: summary, isLoading: isLoadingSummary } = useGetChaptersSummary(
    { exam: examParam, class: classParam },
    { query: { queryKey: getGetChaptersSummaryQueryKey({ exam: examParam, class: classParam }) } }
  );

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Your progress for {filters.exam} — {filters.classLevel}
        </p>
      </div>

      {/* Subject Progress Cards */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-semibold tracking-tight">Subject Progress</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoadingSummary
            ? Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="overflow-hidden">
                  <CardHeader className="p-4 pb-2">
                    <Skeleton className="h-4 w-24 mb-2" />
                    <Skeleton className="h-8 w-16" />
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <Skeleton className="h-2 w-full mt-4" />
                  </CardContent>
                </Card>
              ))
            : summary?.map((sub) => (
                <Card key={sub.subject} className="overflow-hidden border-border/50" data-testid={`card-subject-${sub.subject}`}>
                  <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-sm font-medium text-muted-foreground capitalize">
                      {sub.subject}
                    </CardTitle>
                    <BookOpen className="h-4 w-4 text-muted-foreground/50" />
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <div className="text-2xl font-bold font-mono">{Math.round(sub.avg_progress)}%</div>
                    <div className="flex items-center gap-2 mt-3 mb-2">
                      <Progress value={sub.avg_progress} className="h-2" />
                    </div>
                    <div className="text-xs text-muted-foreground flex justify-between mt-2">
                      <span>{sub.completed}/{sub.total_chapters} Completed</span>
                      <span>{sub.in_progress} In Progress</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
        </div>
      </div>

      {/* Today's Plan */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-semibold tracking-tight">Today's Plan</h2>
        </div>

        {isLoadingToday ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-32 w-full rounded-xl" />
            ))}
          </div>
        ) : todayPlan && todayPlan.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {todayPlan.map((chapter) => (
              <ChapterCard key={chapter.id} chapter={chapter} />
            ))}
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center p-12 text-center">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Target className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-medium mb-1">All caught up!</h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                No pending chapters for this exam and class. Head to Study Plan to explore all chapters.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
