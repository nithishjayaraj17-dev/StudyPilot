import React, { createContext, useContext, useState, ReactNode } from "react";
import { GetChaptersExam, GetChaptersClass } from "@workspace/api-client-react";

interface FilterState {
  exam: typeof GetChaptersExam[keyof typeof GetChaptersExam];
  classLevel: typeof GetChaptersClass[keyof typeof GetChaptersClass];
}

interface FilterContextType {
  filters: FilterState;
  setExam: (exam: FilterState["exam"]) => void;
  setClassLevel: (classLevel: FilterState["classLevel"]) => void;
}

const FilterContext = createContext<FilterContextType | undefined>(undefined);

export function FilterProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<FilterState>({
    exam: "MHT-CET PCM",
    classLevel: "11",
  });

  const setExam = (exam: FilterState["exam"]) => setFilters((prev) => ({ ...prev, exam }));
  const setClassLevel = (classLevel: FilterState["classLevel"]) =>
    setFilters((prev) => ({ ...prev, classLevel }));

  return (
    <FilterContext.Provider value={{ filters, setExam, setClassLevel }}>
      {children}
    </FilterContext.Provider>
  );
}

export function useFilters() {
  const context = useContext(FilterContext);
  if (context === undefined) {
    throw new Error("useFilters must be used within a FilterProvider");
  }
  return context;
}
