import React, { useMemo } from "react";
import { useAuth } from "@/lib/auth-context";
import { useGetChapters, getGetChaptersQueryKey } from "@workspace/api-client-react";
import { ChapterCard } from "@/components/chapter-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

const DIFFICULTY_RANK: Record<string, number> = { Hard: 3, Medium: 2, Easy: 1 };

export default function ImportantChapters() {
  const { profile } = useAuth();

  const exam = profile?.exam ?? "";
  const classLevel = profile?.class ?? "";

  const { data: allChapters, isLoading } = useGetChapters(
    { exam, class: classLevel } as any,
    {
      query: {
        enabled: !!exam && !!classLevel,
        queryKey: getGetChaptersQueryKey({ exam, class: classLevel } as any),
      },
    }
  );

  // Filter: progress < 100 (exam/class/subject already enforced by backend)
  // Sort:   1) difficulty Hard→Medium→Easy  2) lowest progress  3) highest estimated_hours
  const bySubject = useMemo(() => {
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

  const subjects = Object.keys(bySubject).sort();
  const total = allChapters?.filter((c) => c.progress < 100).length ?? 0;
  const hardCount = allChapters?.filter((c) => c.difficulty === "Hard" && c.progress < 100).length ?? 0;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Important Chapters</h1>
        <p className="text-muted-foreground mt-1">{exam} · {classLevel}</p>
      </div>

      {/* Summary row */}
      {!isLoading && total > 0 && (
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary" className="gap-1.5">
            <AlertTriangle className="w-3 h-3" />
            {total} pending
          </Badge>
          {hardCount > 0 && (
            <Badge variant="destructive" className="gap-1.5">
              {hardCount} Hard
            </Badge>
          )}
          <p className="w-full text-xs text-muted-foreground mt-0 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            Hard first · lowest progress · most hours — tackle in this order
          </p>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i}>
              <Skeleton className="h-5 w-28 mb-3" />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Skeleton className="h-32 rounded-xl" />
                <Skeleton className="h-32 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : subjects.length > 0 ? (
        <div className="space-y-6">
          {subjects.map((subject) => {
            const chapters = bySubject[subject]!;
            const hardInSubject = chapters.filter((c) => c.difficulty === "Hard").length;
            const hrs = chapters.reduce((s, c) => s + (c.estimated_hours ?? 1), 0);

            return (
              <div key={subject}>
                <div className="flex items-center gap-2 mb-3">
                  <h2 className="font-semibold text-base">{subject}</h2>
                  {hardInSubject > 0 && (
                    <Badge variant="destructive" className="text-xs px-1.5 py-0.5">{hardInSubject} Hard</Badge>
                  )}
                  <Badge variant="outline" className="text-xs font-mono">{hrs.toFixed(1)}h</Badge>
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-xs text-muted-foreground shrink-0">
                    {chapters.length} chapter{chapters.length !== 1 ? "s" : ""}
                  </span>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {chapters.map((chapter) => (
                    <ChapterCard key={chapter.id} chapter={chapter} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4">
              <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <h3 className="text-lg font-medium mb-1">All clear!</h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              No pending chapters for {exam} · {classLevel}.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
