import React, { useMemo } from "react";
import { useFilters } from "@/lib/filter-context";
import { useGetChapters, getGetChaptersQueryKey } from "@workspace/api-client-react";
import { ChapterCard } from "@/components/chapter-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";

export default function StudyPlan() {
  const { filters } = useFilters();

  const { data: chapters, isLoading } = useGetChapters(
    { exam: filters.exam as any, class: filters.classLevel as any },
    { query: { queryKey: getGetChaptersQueryKey({ exam: filters.exam as any, class: filters.classLevel as any }) } }
  );

  const groupedChapters = useMemo(() => {
    if (!chapters) return {};
    return chapters.reduce((acc, chapter) => {
      if (!acc[chapter.subject]) acc[chapter.subject] = [];
      acc[chapter.subject].push(chapter);
      return acc;
    }, {} as Record<string, typeof chapters>);
  }, [chapters]);

  const subjects = Object.keys(groupedChapters).sort();

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Study Plan</h1>
        <p className="text-muted-foreground mt-1">
          Complete syllabus for {filters.exam} — Class {filters.classLevel}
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
            const subjectChapters = groupedChapters[subject];
            const completed = subjectChapters.filter(c => c.progress === 100).length;
            const total = subjectChapters.length;
            
            return (
              <AccordionItem 
                key={subject} 
                value={subject} 
                className="border rounded-lg bg-card overflow-hidden"
              >
                <AccordionTrigger className="px-6 py-4 hover:bg-muted/50 hover:no-underline">
                  <div className="flex items-center justify-between w-full pr-4">
                    <span className="font-semibold text-lg">{subject}</span>
                    <Badge variant="secondary" className="font-mono">
                      {completed} / {total}
                    </Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 py-4 sm:px-6 bg-slate-50/50 dark:bg-slate-900/20">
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
        <div className="text-center py-12 border rounded-xl border-dashed">
          <p className="text-muted-foreground">No chapters found for the selected filters.</p>
        </div>
      )}
    </div>
  );
}
