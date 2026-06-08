import React, { createContext, useContext, useState, ReactNode } from "react";

export const EXAMS = ["MHT-CET PCM", "MHT-CET PCB", "JEE Main", "NEET"] as const;
export const CLASSES = ["Class 11", "Class 12"] as const;

export type Exam = typeof EXAMS[number];
export type ClassLevel = typeof CLASSES[number];

interface FilterState {
  exam: Exam;
  classLevel: ClassLevel;
}

interface FilterContextType {
  filters: FilterState;
  setExam: (exam: Exam) => void;
  setClassLevel: (classLevel: ClassLevel) => void;
}

const FilterContext = createContext<FilterContextType | undefined>(undefined);

export function FilterProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<FilterState>({
    exam: "MHT-CET PCM",
    classLevel: "Class 11",
  });

  const setExam = (exam: Exam) => setFilters((prev) => ({ ...prev, exam }));
  const setClassLevel = (classLevel: ClassLevel) => setFilters((prev) => ({ ...prev, classLevel }));

  return (
    <FilterContext.Provider value={{ filters, setExam, setClassLevel }}>
      {children}
    </FilterContext.Provider>
  );
}

export function useFilters() {
  const context = useContext(FilterContext);
  if (context === undefined) throw new Error("useFilters must be used within a FilterProvider");
  return context;
}
