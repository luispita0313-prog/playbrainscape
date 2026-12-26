import { useEffect, useState } from "react";
import { localDateKey, readLocal, writeLocal } from "./storage";

export function useDailyState<T>(game: string, initialValue: T) {
  const key = `playbrainscape-${game}-${localDateKey()}`;
  const [value, setValue] = useState<T>(() => readLocal(key, initialValue));

  useEffect(() => {
    writeLocal(key, value);
  }, [key, value]);

  return [value, setValue] as const;
}
