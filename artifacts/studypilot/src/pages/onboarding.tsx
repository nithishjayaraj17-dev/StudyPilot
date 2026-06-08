import React, { useState } from "react";
import { useLocation } from "wouter";
import { supabase } from "@/lib/supabase-client";
import { useAuth } from "@/lib/auth-context";
import { EXAMS, CLASSES, type Exam, type ClassLevel } from "@/lib/filter-context";
import { Target, BookOpen, Clock, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const { user, refreshProfile } = useAuth();

  const [exam, setExam] = useState<Exam | null>(null);
  const [classLevel, setClassLevel] = useState<ClassLevel | null>(null);
  const [dailyHours, setDailyHours] = useState<string>("4");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!exam) { setError("Please select an exam."); return; }
    if (!classLevel) { setError("Please select a class."); return; }

    const hours = parseInt(dailyHours);
    if (isNaN(hours) || hours < 1 || hours > 16) {
      setError("Please enter daily study hours between 1 and 16.");
      return;
    }

    if (!user) { setError("Not logged in."); return; }

    setSaving(true);

    const { error: dbError } = await supabase.from("profiles").upsert({
      id: user.id,
      email: user.email,
      exam,
      class: classLevel,
      daily_study_hours: hours,
    });

    if (dbError) {
      setError(dbError.message);
      setSaving(false);
      return;
    }

    await refreshProfile();
    setLocation("/");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 text-primary mb-4">
            <Target className="w-8 h-8" />
            <span className="text-2xl font-bold">StudyPilot</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Set up your study profile</h1>
          <p className="text-muted-foreground mt-2">
            Tell us about your exam goal so we can personalise your study plan.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Exam */}
          <div className="space-y-3">
            <Label className="flex items-center gap-2 text-base font-semibold">
              <BookOpen className="w-4 h-4 text-primary" />
              Select your target exam
            </Label>
            <div className="grid grid-cols-2 gap-3">
              {EXAMS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setExam(e)}
                  className={cn(
                    "rounded-xl border-2 px-4 py-4 text-left transition-all font-medium text-sm",
                    exam === e
                      ? "border-primary bg-primary/10 text-primary shadow-sm"
                      : "border-border bg-card hover:border-primary/40 hover:bg-muted/50"
                  )}
                >
                  <div className="font-semibold">{e}</div>
                  <div className="text-xs text-muted-foreground mt-0.5 font-normal">
                    {e === "JEE Main" && "Engineering entrance"}
                    {e === "NEET" && "Medical entrance"}
                    {e === "MHT-CET PCM" && "Maharashtra CET — PCM"}
                    {e === "MHT-CET PCB" && "Maharashtra CET — PCB"}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Class */}
          <div className="space-y-3">
            <Label className="flex items-center gap-2 text-base font-semibold">
              <BookOpen className="w-4 h-4 text-primary" />
              Select your class
            </Label>
            <div className="grid grid-cols-2 gap-3">
              {CLASSES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setClassLevel(c)}
                  className={cn(
                    "rounded-xl border-2 px-4 py-5 text-center transition-all font-semibold",
                    classLevel === c
                      ? "border-primary bg-primary/10 text-primary shadow-sm"
                      : "border-border bg-card hover:border-primary/40 hover:bg-muted/50"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Daily Study Hours */}
          <div className="space-y-3">
            <Label htmlFor="hours" className="flex items-center gap-2 text-base font-semibold">
              <Clock className="w-4 h-4 text-primary" />
              Daily study hours
            </Label>
            <Card className="border-border/60">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <Input
                    id="hours"
                    type="number"
                    min={1}
                    max={16}
                    value={dailyHours}
                    onChange={(e) => setDailyHours(e.target.value)}
                    className="w-24 text-center text-lg font-bold font-mono h-12"
                  />
                  <div className="text-sm text-muted-foreground">
                    hours per day
                    <div className="text-xs mt-0.5 text-muted-foreground/70">Enter between 1–16 hours</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {error && (
            <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md px-3 py-2">
              {error}
            </div>
          )}

          <Button
            type="submit"
            size="lg"
            className="w-full h-12 text-base font-semibold"
            disabled={saving || !exam || !classLevel}
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Saving…
              </span>
            ) : (
              <span className="flex items-center gap-2">
                Start studying
                <ChevronRight className="w-5 h-5" />
              </span>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
