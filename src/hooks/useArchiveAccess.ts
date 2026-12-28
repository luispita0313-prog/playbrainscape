import { useSearchParams } from "react-router-dom";
import { useAuth } from "./useAuth";
import { isDateKey, localDateKey, previousDateKey } from "../lib/storage";

export function useArchiveAccess() {
  const [searchParams] = useSearchParams();
  const { user, isPro, loading } = useAuth();
  const today = localDateKey();
  const date = searchParams.get("date") ?? today;
  const validDate = isDateKey(date) && date <= today;
  const yesterday = previousDateKey(today);
  const isToday = date === today;
  const isYesterday = date === yesterday;
  const canAccess = validDate && (isToday || isYesterday || Boolean(user && isPro));

  return {
    date,
    isToday,
    validDate,
    canAccess,
    checkingAccess: validDate && !isToday && !isYesterday && loading,
  };
}
