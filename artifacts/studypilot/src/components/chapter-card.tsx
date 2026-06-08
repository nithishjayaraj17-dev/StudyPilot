import React, { useState, useEffect, useRef, useCallback } from "react";
import { Chapter, ProgressInputStatus, useUpdateChapterProgress, getGetChaptersQueryKey, getGetTodayPlanQueryKey, getGetChaptersSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Circle, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";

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

  // Sync state if server data changes (and we aren't actively editing)
  useEffect(() => {
    setProgress(chapter.progress);
    lastSavedProgress.current = chapter.progress;
  }, [chapter.progress, chapter.id]);

  const saveProgress = useCallback((newProgress: number) => {
    if (newProgress === lastSavedProgress.current) return;
    
    let status: ProgressInputStatus = "in_progress";
    if (newProgress === 0) status = "not_started";
    if (newProgress === 100) status = "completed";

    lastSavedProgress.current = newProgress;
    
    mutateFnRef.current(
      { 
        id: chapter.id, 
        data: { progress: newProgress, status } 
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetChaptersQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetTodayPlanQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetChaptersSummaryQueryKey() });
        }
      }
    );
  }, [chapter.id, queryClient]);

  // Debounce for slider
  useEffect(() => {
    const timer = setTimeout(() => {
      saveProgress(progress);
    }, 500);
    return () => clearTimeout(timer);
  }, [progress, saveProgress]);

  const getStatusColor = (status: string) => {
    switch(status) {
      case "completed": return "bg-green-100 text-green-800 border-green-200 dark:bg-green-900 dark:text-green-100";
      case "in_progress": return "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900 dark:text-blue-100";
      default: return "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-300";
    }
  };

  const getStatusIcon = (status: string) => {
    switch(status) {
      case "completed": return <CheckCircle2 className="w-3.5 h-3.5 mr-1" />;
      case "in_progress": return <Clock className="w-3.5 h-3.5 mr-1" />;
      default: return <Circle className="w-3.5 h-3.5 mr-1" />;
    }
  };

  const formatStatus = (status: string) => {
    return status.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };

  const derivedStatus = progress === 0 ? "not_started" : progress === 100 ? "completed" : "in_progress";

  return (
    <Card className="overflow-hidden border-border/50 shadow-sm transition-all hover:shadow-md">
      <CardContent className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="outline" className="text-xs font-mono bg-muted">
                {chapter.subject}
              </Badge>
              {chapter.is_today && (
                <Badge variant="secondary" className="text-xs bg-primary/10 text-primary hover:bg-primary/20">
                  Today's Plan
                </Badge>
              )}
            </div>
            <h3 className="font-semibold text-base tracking-tight line-clamp-2">{chapter.name}</h3>
          </div>
          
          <div className="flex items-center gap-2 sm:flex-col sm:items-end">
            <Badge variant="outline" className={`whitespace-nowrap px-2 py-0.5 ${getStatusColor(derivedStatus)}`}>
              {getStatusIcon(derivedStatus)}
              {formatStatus(derivedStatus)}
            </Badge>
            <div className="text-2xl font-bold font-mono tracking-tighter text-primary sm:mt-1">
              {progress}%
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-4">
          <Slider 
            value={[progress]} 
            min={0} 
            max={100} 
            step={1}
            onValueChange={(val) => setProgress(val[0])}
            className="flex-1 cursor-pointer"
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
          />
        </div>
      </CardContent>
    </Card>
  );
}
