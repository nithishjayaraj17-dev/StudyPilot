import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase-client";
import { useAuth } from "@/lib/auth-context";

function toDateString(date: Date): string {
  // YYYY-MM-DD in local time
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function yesterdayString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toDateString(d);
}

/**
 * Computes and persists the user's study streak on dashboard load.
 *
 * Rules:
 *   last_active_date == today  → no-op (already counted)
 *   last_active_date == yesterday → streak_count + 1
 *   anything else (gap or first time) → streak_count = 1
 *   always sets last_active_date = today
 *
 * Returns the current streak count after any update.
 */
export function useStreak() {
  const { user, profile, refreshProfile } = useAuth();
  const [streakCount, setStreakCount] = useState<number | null>(null);
  const hasRun = useRef(false);

  useEffect(() => {
    // Wait until we have the profile loaded
    if (!user || !profile || hasRun.current) return;
    // Don't run if the new columns aren't present yet (graceful fallback)
    if (!("streak_count" in profile)) return;

    hasRun.current = true;

    const today = toDateString(new Date());
    const lastActive = profile.last_active_date ?? null;

    // Already recorded today — just reflect the current count locally
    if (lastActive === today) {
      setStreakCount(profile.streak_count ?? 0);
      return;
    }

    // Compute new streak
    const newStreak =
      lastActive === yesterdayString()
        ? (profile.streak_count ?? 0) + 1
        : 1;

    setStreakCount(newStreak);

    // Persist to Supabase (fire-and-forget; non-critical)
    supabase
      .from("profiles")
      .update({ streak_count: newStreak, last_active_date: today })
      .eq("id", user.id)
      .then(({ error }) => {
        if (!error) refreshProfile();
      });
  }, [user, profile, refreshProfile]);

  // Fallback while effect hasn't run: use value from profile
  const displayed =
    streakCount !== null
      ? streakCount
      : (profile?.streak_count ?? 0);

  return { streakCount: displayed };
}
