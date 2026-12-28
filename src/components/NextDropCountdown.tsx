import { useEffect, useState } from "react";

const TIME_ZONE = "Europe/Lisbon";
const LISBON_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function getLisbonDateParts(date: Date) {
  const parts = LISBON_DATE_FORMATTER.formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute),
    second: Number(values.second),
  };
}

function getLisbonTimestamp(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number
): number {
  const targetAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  let timestamp = targetAsUtc;

  // Resolve the Lisbon offset at midnight, including seasonal DST changes.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const parts = getLisbonDateParts(new Date(timestamp));
    const representedAsUtc = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second
    );
    const correction = targetAsUtc - representedAsUtc;
    timestamp += correction;
    if (correction === 0) break;
  }

  return timestamp;
}

function getSecondsUntilNextLisbonDrop(): number {
  const now = new Date();
  const today = getLisbonDateParts(now);
  let nextDrop = getLisbonTimestamp(today.year, today.month, today.day, 0, 5);

  if (nextDrop <= now.getTime()) {
    const nextDate = new Date(Date.UTC(today.year, today.month - 1, today.day + 1));
    nextDrop = getLisbonTimestamp(
      nextDate.getUTCFullYear(),
      nextDate.getUTCMonth() + 1,
      nextDate.getUTCDate(),
      0,
      5
    );
  }

  return Math.max(0, Math.floor((nextDrop - now.getTime()) / 1000));
}

function formatHms(totalSec: number): string {
  const hours = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const seconds = String(totalSec % 60).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

export default function NextDropCountdown() {
  const [remaining, setRemaining] = useState(getSecondsUntilNextLisbonDrop);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setRemaining(getSecondsUntilNextLisbonDrop());
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <span className="next-drop-countdown" title="Resets at 00:05 Europe/Lisbon time">
      Next drop: {formatHms(remaining)} Lisbon
    </span>
  );
}
