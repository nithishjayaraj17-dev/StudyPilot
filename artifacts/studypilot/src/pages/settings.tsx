import React, { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase-client";
import { EXAMS, CLASSES, type Exam, type ClassLevel } from "@/lib/filter-context";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, Clock, LogOut, Moon, Sun, User, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "@/lib/theme-context";
import { cn } from "@/lib/utils";

export default function Settings() {
  const { profile, user, signOut, refreshProfile } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const queryClient = useQueryClient();

  const [exam, setExam] = useState<Exam | null>(null);
  const [classLevel, setClassLevel] = useState<ClassLevel | null>(null);
  const [dailyHours, setDailyHours] = useState("4");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (profile) {
      setExam(profile.exam as Exam);
      setClassLevel(profile.class as ClassLevel);
      setDailyHours(String(profile.daily_study_hours));
    }
  }, [profile]);

  const handleSave = async () => {
    setError("");
    setSaved(false);
    const hours = parseInt(dailyHours);
    if (!exam) { setError("Please select an exam."); return; }
    if (!classLevel) { setError("Please select a class."); return; }
    if (isNaN(hours) || hours < 1 || hours > 16) { setError("Enter study hours between 1–16."); return; }
    if (!user) return;

    setSaving(true);
    const { error: dbError } = await supabase.from("profiles").upsert({
      id: user.id,
      email: user.email,
      exam,
      class: classLevel,
      daily_study_hours: hours,
    });

    if (dbError) { setError(dbError.message); setSaving(false); return; }

    await refreshProfile();
    queryClient.invalidateQueries();
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const hasChanges =
    exam !== profile?.exam ||
    classLevel !== profile?.class ||
    parseInt(dailyHours) !== profile?.daily_study_hours;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-lg mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your profile and preferences</p>
      </div>

      {/* Account */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <User className="w-4 h-4" /> Account
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">{user?.email}</p>
              <p className="text-xs text-muted-foreground">Signed in with email</p>
            </div>
            <Button variant="outline" size="sm" onClick={signOut} className="flex items-center gap-2 text-destructive border-destructive/30 hover:bg-destructive/10">
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            {theme === "dark" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />} Appearance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">{theme === "dark" ? "Dark mode" : "Light mode"}</p>
              <p className="text-xs text-muted-foreground">Changes across all pages</p>
            </div>
            <button
              onClick={toggleTheme}
              className={cn(
                "relative w-12 h-6 rounded-full transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                theme === "dark" ? "bg-primary" : "bg-muted border border-border"
              )}
              aria-label="Toggle theme"
            >
              <span className={cn(
                "absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-300 flex items-center justify-center",
                theme === "dark" ? "translate-x-6" : "translate-x-0.5"
              )}>
                {theme === "dark"
                  ? <Moon className="w-2.5 h-2.5 text-primary" />
                  : <Sun className="w-2.5 h-2.5 text-amber-500" />}
              </span>
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Study Profile */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <BookOpen className="w-4 h-4" /> Study Profile
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Exam */}
          <div className="space-y-2">
            <Label className="text-sm font-semibold">Target Exam</Label>
            <div className="grid grid-cols-2 gap-2">
              {EXAMS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setExam(e)}
                  className={cn(
                    "rounded-xl border-2 px-3 py-3 text-left transition-all text-sm",
                    exam === e
                      ? "border-primary bg-primary/10 text-primary font-semibold"
                      : "border-border bg-card hover:border-primary/40 hover:bg-muted/40"
                  )}
                >
                  <div className="font-medium">{e}</div>
                  <div className="text-xs text-muted-foreground font-normal mt-0.5">
                    {e === "JEE Main" && "Physics · Chemistry · Maths"}
                    {e === "NEET" && "Physics · Chemistry · Biology"}
                    {e === "MHT-CET PCM" && "Physics · Chemistry · Maths"}
                    {e === "MHT-CET PCB" && "Physics · Chemistry · Biology"}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Class */}
          <div className="space-y-2">
            <Label className="text-sm font-semibold">Class</Label>
            <div className="grid grid-cols-2 gap-2">
              {CLASSES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setClassLevel(c)}
                  className={cn(
                    "rounded-xl border-2 px-4 py-4 text-center transition-all font-semibold text-sm",
                    classLevel === c
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-card hover:border-primary/40 hover:bg-muted/40"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Daily hours */}
          <div className="space-y-2">
            <Label className="text-sm font-semibold flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" /> Daily Study Hours
            </Label>
            <div className="flex items-center gap-4">
              <Input
                type="number"
                min={1}
                max={16}
                value={dailyHours}
                onChange={(e) => setDailyHours(e.target.value)}
                className="w-24 text-center text-lg font-bold font-mono h-12"
              />
              <p className="text-sm text-muted-foreground">hours per day</p>
            </div>
          </div>

          {error && (
            <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <Button
            onClick={handleSave}
            className="w-full h-12 text-base font-semibold"
            disabled={saving || !hasChanges}
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Saving…
              </span>
            ) : saved ? (
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                Saved!
              </span>
            ) : "Save Changes"}
          </Button>

          {!hasChanges && !saved && (
            <p className="text-xs text-center text-muted-foreground">No changes to save</p>
          )}
        </CardContent>
      </Card>

      {/* Current profile summary */}
      {profile && (
        <div className="flex flex-wrap gap-2 justify-center pb-2">
          <Badge variant="secondary">{profile.exam}</Badge>
          <Badge variant="outline">{profile.class}</Badge>
          <Badge variant="outline">{profile.daily_study_hours}h / day</Badge>
        </div>
      )}
    </div>
  );
}
