import React from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { BookOpen, LayoutDashboard, Target, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { profile, signOut } = useAuth();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-30 border-b bg-card shadow-sm px-4 md:px-6 h-16 flex items-center justify-between gap-3">
        {/* Left: logo + nav */}
        <div className="flex items-center gap-4 min-w-0">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg text-primary shrink-0">
            <Target className="w-5 h-5" />
            <span className="hidden sm:inline">StudyPilot</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <Link
              href="/"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                location === "/" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              Dashboard
            </Link>
            <Link
              href="/study"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                location === "/study" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              Study Plan
            </Link>
          </nav>
        </div>

        {/* Right: profile context + logout */}
        <div className="flex items-center gap-2">
          {profile && (
            <div className="hidden sm:flex items-center gap-2">
              <Badge variant="secondary" className="font-medium text-xs">
                {profile.exam}
              </Badge>
              <Badge variant="outline" className="font-medium text-xs">
                Class {profile.class.replace("Class ", "")}
              </Badge>
            </div>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0 text-muted-foreground hover:text-foreground"
            onClick={signOut}
            title={`Sign out${profile?.email ? ` (${profile.email})` : ""}`}
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      {/* Mobile bottom nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 border-t bg-card z-30 flex items-center justify-around h-14">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center w-full h-full text-xs font-medium ${
            location === "/" ? "text-primary" : "text-muted-foreground"
          }`}
        >
          <LayoutDashboard className="w-5 h-5 mb-1" />
          Dashboard
        </Link>
        <Link
          href="/study"
          className={`flex flex-col items-center justify-center w-full h-full text-xs font-medium ${
            location === "/study" ? "text-primary" : "text-muted-foreground"
          }`}
        >
          <BookOpen className="w-5 h-5 mb-1" />
          Study
        </Link>
      </div>

      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6 lg:p-8 pb-20 md:pb-8">
        {children}
      </main>
    </div>
  );
}
