import React, { useState, useEffect, useRef, useCallback } from "react";
import { useUpdateChapterProgress, getGetChaptersQueryKey, getGetTodayPlanQueryKey, getGetChaptersSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Circle, Clock, Zap } from "lucide-react";
import { Input } from "@/components/ui/input";

interface Chapter {
  id: number | string;
  name: string;
  subject: string;
  class: string;
  exam: string;
  progress: number;
  status: string;
  is_today: boolean;
  difficulty?: string;
  estimated_hours?: number;
}

interface ChapterCardProps {
  chapter: Chapter;
}

export function ChapterCard({ chapter }: ChapterCardProps) {
  const [progress, setProgress] = useState(chapter.progress);
  const queryClient = useQueryClient();
  const updateChapter = useUpdateChapterProgress();
  const lastSavedProgress = useRef(chapter.progress);
  const mutateFnRef = useRef(updateChapter.mutate);
  mutateFnRef.current = updateChapter.mutate;

  useEffect(() => {
    setProgress(chapter.progress);
    lastSavedProgress.current = chapter.progress;
  }, [chapter.progress, chapter.id]);

  const saveProgress = useCallback(
    (newProgress: number) => {
      if (newProgress === lastSavedProgress.current) return;

      let status = "in_progress";
      if (newProgress === 0) status = "not_started";
      if (newProgress >= 100) status = "completed";

      lastSavedProgress.current = newProgress;

      mutateFnRef.current(
        { id: chapter.id as number, data: { progress: newProgress, status: status as any } },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getGetChaptersQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetTodayPlanQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetChaptersSummaryQueryKey() });
          },
        }
      );
    },
    [chapter.id, queryClient]
  );

  useEffect(() => {
    const timer = setTimeout(() => saveProgress(progress), 600);
    return () => clearTimeout(timer);
  }, [progress, saveProgress]);

  const derivedStatus = progress === 0 ? "not_started" : progress >= 100 ? "completed" : "in_progress";

  const statusConfig = {
    completed: {
      color: "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/40 dark:text-green-300",
      icon: <CheckCircle2 className="w-3.5 h-3.5 mr-1" />,
      label: "Completed",
    },
    in_progress: {
      color: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/40 dark:text-blue-300",
      icon: <Clock className="w-3.5 h-3.5 mr-1" />,
      label: "In Progress",
    },
    not_started: {
      color: "bg-muted text-muted-foreground border-border",
      icon: <Circle className="w-3.5 h-3.5 mr-1" />,
      label: "Not Started",
    },
  };

  const st = statusConfig[derivedStatus as keyof typeof statusConfig];

  return (
    <Card
      className="overflow-hidden border-border/50 shadow-sm transition-all hover:shadow-md"
      data-testid={`card-chapter-${chapter.id}`}
    >
      <CardContent className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex-1 space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <Badge variant="outline" className="text-xs font-mono capitalize bg-muted/50">
                {chapter.subject}
              </Badge>
              {chapter.difficulty && (
                <Badge variant="outline" className="text-xs">
                  {chapter.difficulty}
                </Badge>
              )}
              {chapter.estimated_hours && (
                <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                  <Zap className="w-3 h-3" />
                  {chapter.estimated_hours}h
                </span>
              )}
            </div>
            <h3 className="font-semibold text-sm tracking-tight leading-snug">{chapter.name}</h3>
          </div>

          <div className="flex items-center gap-2 sm:flex-col sm:items-end shrink-0">
            <Badge variant="outline" className={`whitespace-nowrap px-2 py-0.5 text-xs flex items-center ${st.color}`}>
              {st.icon}
              {st.label}
            </Badge>
            <div className="text-xl font-bold font-mono tracking-tighter text-primary sm:mt-1">
              {progress}%
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <Slider
            value={[progress]}
            min={0}
            max={100}
            step={1}
            onValueChange={(val) => setProgress(val[0])}
            className="flex-1 cursor-pointer"
            data-testid={`slider-chapter-${chapter.id}`}
          />
          <Input
            type="number"
            min={0}
            max={100}
            value={progress}
            onChange={(e) => {
              const val = Math.min(100, Math.max(0, parseInt(e.target.value) || 0));
              setProgress(val);
            }}
            className="w-16 h-8 text-center font-mono text-sm px-1"
            data-testid={`input-progress-${chapter.id}`}
          />
        </div>
      </CardContent>
    </Card>
  );
}
