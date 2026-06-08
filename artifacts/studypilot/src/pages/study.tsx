import React, { useMemo } from "react";
import { useAuth } from "@/lib/auth-context";
import { useGetChapters, getGetChaptersQueryKey } from "@workspace/api-client-react";
import { ChapterCard } from "@/components/chapter-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export default function StudyPlan() {
  const { profile } = useAuth();

  // All filtering is derived strictly from the user's profile
  const exam = profile?.exam ?? "";
  const classLevel = profile?.class ?? "";

  const { data: chapters, isLoading } = useGetChapters(
    { exam, class: classLevel } as any,
    {
      query: {
        enabled: !!exam && !!classLevel,
        queryKey: getGetChaptersQueryKey({ exam, class: classLevel } as any),
      },
    }
  );

  const groupedChapters = useMemo(() => {
    if (!chapters) return {} as Record<string, typeof chapters>;
    return chapters.reduce(
      (acc, chapter) => {
        const key = chapter.subject;
        if (!acc[key]) acc[key] = [];
        acc[key].push(chapter);
        return acc;
      },
      {} as Record<string, typeof chapters>
    );
  }, [chapters]);

  const subjects = Object.keys(groupedChapters).sort();

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Study Plan</h1>
        <p className="text-muted-foreground mt-1">
          {exam} · {classLevel}
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      ) : subjects.length > 0 ? (
        <Accordion type="multiple" defaultValue={subjects} className="w-full space-y-4">
          {subjects.map((subject) => {
            const subjectChapters = groupedChapters[subject]!;
            const completed = subjectChapters.filter((c) => c.status === "completed").length;
            const total = subjectChapters.length;
            const avgProgress =
              total > 0
                ? Math.round(subjectChapters.reduce((s, c) => s + c.progress, 0) / total)
                : 0;

            return (
              <AccordionItem
                key={subject}
                value={subject}
                className="border rounded-lg bg-card overflow-hidden"
              >
                <AccordionTrigger className="px-6 py-4 hover:bg-muted/50 hover:no-underline">
                  <div className="flex items-center justify-between w-full pr-4 gap-4">
                    <span className="font-semibold text-lg">{subject}</span>
                    <div className="flex items-center gap-3">
                      <div className="hidden sm:flex items-center gap-2 w-32">
                        <Progress value={avgProgress} className="h-1.5 flex-1" />
                        <span className="text-xs font-mono text-muted-foreground w-8 text-right">
                          {avgProgress}%
                        </span>
                      </div>
                      <Badge variant="secondary" className="font-mono text-xs">
                        {completed}/{total}
                      </Badge>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 py-4 sm:px-6 bg-muted/20">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {subjectChapters.map((chapter) => (
                      <ChapterCard key={chapter.id} chapter={chapter} />
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      ) : (
        <div className="text-center py-16 border rounded-xl border-dashed">
          <p className="text-muted-foreground">No chapters found for {exam} · {classLevel}.</p>
        </div>
      )}
    </div>
  );
}
