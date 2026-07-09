import React from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import {
  LayoutDashboard,
  BookOpen,
  AlertTriangle,
  Settings,
  Sun,
  Moon,

} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/",          label: "Dashboard",  icon: LayoutDashboard },
  { href: "/study",     label: "Study Plan", icon: BookOpen        },
  { href: "/important", label: "Important",  icon: AlertTriangle   },
  { href: "/settings",  label: "Settings",   icon: Settings        },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { profile } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top bar */}
      <header className="sticky top-0 z-30 bg-card/80 backdrop-blur-md border-b border-border/60 px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2 font-bold text-primary">
         <img
  src="/studypilot-logo.png"
  alt="StudyPilot logo"
  className="w-8 h-8 rounded-xl object-contain"
/>
          <span className="text-base font-bold tracking-tight">StudyPilot</span>
        </div>

        <div className="flex items-center gap-2">
          {profile && (
            <span className="hidden sm:inline text-xs text-muted-foreground font-medium bg-muted rounded-full px-3 py-1">
              {profile.exam} · {profile.class.replace("Class ", "Class ")}
            </span>
          )}
          <button
            onClick={toggleTheme}
            className={cn(
              "relative w-11 h-6 rounded-full transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              theme === "dark" ? "bg-primary" : "bg-muted border border-border"
            )}
            aria-label="Toggle dark mode"
          >
            <span className={cn(
              "absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-300 flex items-center justify-center",
              theme === "dark" ? "translate-x-5" : "translate-x-0.5"
            )}>
              {theme === "dark"
                ? <Moon className="w-2.5 h-2.5 text-primary" />
                : <Sun className="w-2.5 h-2.5 text-amber-500" />}
            </span>
          </button>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-5 pb-24">
        {children}
      </main>

      {/* Bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 bg-card/90 backdrop-blur-md border-t border-border/60">
        <div className="max-w-2xl mx-auto grid grid-cols-4 h-16">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? location === "/" : location.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 transition-colors",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <div className={cn(
                  "w-10 h-6 flex items-center justify-center rounded-full transition-colors",
                  active ? "bg-primary/15" : ""
                )}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className={cn(
                  "text-[10px] font-medium leading-none",
                  active ? "text-primary" : ""
                )}>
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
