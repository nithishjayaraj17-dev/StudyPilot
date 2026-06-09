import React, { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase-client";
import { EXAMS, CLASSES, type Exam, type ClassLevel } from "@/lib/filter-context";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, Clock, LogOut, Moon, Sun, User, CheckCircle2, MessageSquare, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "@/lib/theme-context";
import { cn } from "@/lib/utils";

export default function Settings() {
  const { profile, user, signOut, refreshProfile } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const queryClient = useQueryClient();

  // ── Profile state ────────────────────────────────────────────────────────
  const [exam, setExam] = useState<Exam | null>(null);
  const [classLevel, setClassLevel] = useState<ClassLevel | null>(null);
  const [dailyHours, setDailyHours] = useState("4");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [profileError, setProfileError] = useState("");

  // ── Feedback state ───────────────────────────────────────────────────────
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [rating, setRating] = useState(0);
  const [hoveredStar, setHoveredStar] = useState(0);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");

  useEffect(() => {
    if (profile) {
      setExam(profile.exam as Exam);
      setClassLevel(profile.class as ClassLevel);
      setDailyHours(String(profile.daily_study_hours));
    }
  }, [profile]);

  const handleSave = async () => {
    setProfileError("");
    setSaved(false);
    const hours = parseInt(dailyHours);
    if (!exam) { setProfileError("Please select an exam."); return; }
    if (!classLevel) { setProfileError("Please select a class."); return; }
    if (isNaN(hours) || hours < 1 || hours > 16) { setProfileError("Enter study hours between 1–16."); return; }
    if (!user) return;

    setSaving(true);
    const { error: dbError } = await supabase.from("profiles").upsert({
      id: user.id,
      email: user.email,
      exam,
      class: classLevel,
      daily_study_hours: hours,
    });

    if (dbError) { setProfileError(dbError.message); setSaving(false); return; }

    await refreshProfile();
    queryClient.invalidateQueries();
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleFeedbackSubmit = async () => {
    setFeedbackError("");
    if (!feedbackMessage.trim()) { setFeedbackError("Please write a message before submitting."); return; }
    if (!user || !profile) return;

    setSubmittingFeedback(true);
    const { error } = await supabase.from("feedback").insert({
      user_email: user.email,
      exam: profile.exam,
      class: profile.class,
      message: feedbackMessage.trim(),
      rating: rating > 0 ? rating : null,
    });

    if (error) {
      setFeedbackError(error.message);
      setSubmittingFeedback(false);
      return;
    }

    setSubmittingFeedback(false);
    setFeedbackSent(true);
    setFeedbackMessage("");
    setRating(0);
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
            <Button
              variant="outline"
              size="sm"
              onClick={signOut}
              className="flex items-center gap-2 text-destructive border-destructive/30 hover:bg-destructive/10"
            >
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

          {profileError && (
            <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
              {profileError}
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
        <div className="flex flex-wrap gap-2 justify-center">
          <Badge variant="secondary">{profile.exam}</Badge>
          <Badge variant="outline">{profile.class}</Badge>
          <Badge variant="outline">{profile.daily_study_hours}h / day</Badge>
        </div>
      )}

      {/* Feedback */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <MessageSquare className="w-4 h-4" /> Feedback
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {feedbackSent ? (
            <div className="flex flex-col items-center justify-center py-6 text-center gap-3">
              <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="font-semibold">Thank you for your feedback!</p>
                <p className="text-sm text-muted-foreground mt-1">We really appreciate you taking the time.</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setFeedbackSent(false)}
                className="mt-1"
              >
                Send another
              </Button>
            </div>
          ) : (
            <>
              {/* Star rating */}
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Rate your experience (optional)</Label>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star === rating ? 0 : star)}
                      onMouseEnter={() => setHoveredStar(star)}
                      onMouseLeave={() => setHoveredStar(0)}
                      className="p-1 transition-transform hover:scale-110 focus-visible:outline-none"
                      aria-label={`Rate ${star} star${star !== 1 ? "s" : ""}`}
                    >
                      <Star
                        className={cn(
                          "w-7 h-7 transition-colors",
                          star <= (hoveredStar || rating)
                            ? "fill-amber-400 text-amber-400"
                            : "text-muted-foreground/30"
                        )}
                      />
                    </button>
                  ))}
                  {rating > 0 && (
                    <span className="text-xs text-muted-foreground ml-2">
                      {["", "Poor", "Fair", "Good", "Great", "Excellent"][rating]}
                    </span>
                  )}
                </div>
              </div>

              {/* Message */}
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Your message</Label>
                <Textarea
                  value={feedbackMessage}
                  onChange={(e) => setFeedbackMessage(e.target.value)}
                  placeholder="Tell us what you think, what's missing, or what could be better..."
                  className="min-h-[100px] resize-none rounded-xl"
                />
              </div>

              {feedbackError && (
                <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
                  {feedbackError}
                </div>
              )}

              <Button
                onClick={handleFeedbackSubmit}
                className="w-full h-11 font-semibold"
                disabled={submittingFeedback || !feedbackMessage.trim()}
              >
                {submittingFeedback ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    Submitting…
                  </span>
                ) : "Submit Feedback"}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
