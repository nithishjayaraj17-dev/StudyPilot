import React from "react";
import { Link, useLocation } from "wouter";
import { useFilters } from "@/lib/filter-context";
import { GetChaptersExam, GetChaptersClass } from "@workspace/api-client-react";
import { BookOpen, LayoutDashboard, Target } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { filters, setExam, setClassLevel } = useFilters();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-30 border-b bg-card shadow-sm px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg text-primary">
            <Target className="w-5 h-5" />
            StudyPilot
          </Link>

          <nav className="hidden md:flex items-center gap-1 ml-4">
            <Link 
              href="/" 
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                location === "/" 
                  ? "bg-primary/10 text-primary" 
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              Dashboard
            </Link>
            <Link 
              href="/study" 
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                location === "/study" 
                  ? "bg-primary/10 text-primary" 
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              Study Plan
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <Select value={filters.exam} onValueChange={(v) => setExam(v as any)}>
            <SelectTrigger className="w-[160px] h-9">
              <SelectValue placeholder="Select Exam" />
            </SelectTrigger>
            <SelectContent>
              {Object.values(GetChaptersExam).map((exam) => (
                <SelectItem key={exam} value={exam}>
                  {exam}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filters.classLevel} onValueChange={(v) => setClassLevel(v as any)}>
            <SelectTrigger className="w-[120px] h-9">
              <SelectValue placeholder="Select Class" />
            </SelectTrigger>
            <SelectContent>
              {Object.values(GetChaptersClass).map((c) => (
                <SelectItem key={c} value={c}>
                  Class {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Mobile Nav */}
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
    </div>
  );
}
