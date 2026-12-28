import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { localDateKey, readLocal, writeLocal } from "./storage";

export type GameId = "orbit" | "alibi" | "leap";

type Progress = {
  solved: Partial<Record<GameId, string>>;
  streak: number;
  lastSolvedDate: string | null;
};

type ProgressContextValue = Progress & {
  isSolvedToday: (game: GameId) => boolean;
  markSolved: (game: GameId) => void;
};

const STORAGE_KEY = "playbrainscape-progress-v1";
const EMPTY_PROGRESS: Progress = { solved: {}, streak: 0, lastSolvedDate: null };
const ProgressContext = createContext<ProgressContextValue | null>(null);

function previousDateKey(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const previous = new Date(year, month - 1, day - 1);
  return localDateKey(previous);
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState(() => readLocal(STORAGE_KEY, EMPTY_PROGRESS));
  const [today, setToday] = useState(localDateKey);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const currentDate = localDateKey();
      setToday((previousDate) => previousDate === currentDate ? previousDate : currentDate);
    }, 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const value = useMemo<ProgressContextValue>(() => ({
    ...progress,
    isSolvedToday: (game) => progress.solved[game] === today,
    markSolved: (game) => {
      setProgress((current) => {
        const alreadySolvedToday = current.solved[game] === today;
        const hasSolvedAnythingToday = Object.values(current.solved).includes(today);
        const streak =
          hasSolvedAnythingToday || alreadySolvedToday
            ? current.streak
            : current.lastSolvedDate === previousDateKey(today)
              ? current.streak + 1
              : 1;
        const next: Progress = {
          ...current,
          solved: { ...current.solved, [game]: today },
          streak,
          lastSolvedDate: today,
        };
        writeLocal(STORAGE_KEY, next);
        return next;
      });
    },
  }), [progress, today]);

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const value = useContext(ProgressContext);
  if (!value) throw new Error("useProgress must be used inside ProgressProvider.");
  return value;
}
