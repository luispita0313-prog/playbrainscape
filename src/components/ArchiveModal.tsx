import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useProgress } from "../lib/progress";
import { loadArchiveDates, type ArchiveDateEntry, type ArchiveGameId } from "../lib/puzzles";
import { localDateKey, previousDateKey } from "../lib/storage";
import { getFallbackSeasonAndDrop, getSeasonLabelsForDates } from "../lib/seasons";

interface ArchiveModalProps {
  open: boolean;
  onClose: () => void;
  onSignIn: () => void;
}

const GAME_NAMES: Record<ArchiveGameId, string> = {
  orbit: "Orbit",
  alibi: "Alibi",
  leap: "Leap",
};

function formatArchiveDate(date: string): string {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" })
    .format(new Date(`${date}T12:00:00Z`));
}

export default function ArchiveModal({ open, onClose, onSignIn }: ArchiveModalProps) {
  const { user, isPro } = useAuth();
  const { isSolvedToday } = useProgress();
  const [entries, setEntries] = useState<ArchiveDateEntry[]>([]);
  const [seasonLabels, setSeasonLabels] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const dialogRef = useRef<HTMLElement>(null);
  const today = localDateKey();
  const yesterday = previousDateKey(today);

  useEffect(() => {
    if (!open) return;
    let active = true;
    dialogRef.current?.focus();
    setLoading(true);
    void loadArchiveDates().then(async (result) => {
      const labels = await getSeasonLabelsForDates([
        today,
        yesterday,
        ...result.puzzle.map((entry) => entry.date),
      ]);
      if (!active) return;
      setEntries(result.puzzle);
      setSeasonLabels(labels);
      setNotice(result.fallbackNotice);
      setLoading(false);
    }).catch((error: unknown) => {
      if (!active) return;
      console.error("Could not load the Golden Archive.", error);
      setNotice("Archive dates could not be loaded. Today and yesterday’s free taste are still available.");
      setLoading(false);
    });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      active = false;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, open, today, yesterday]);

  const pastEntries = useMemo(
    () => entries.filter((entry) => entry.date < today && entry.date !== yesterday),
    [entries, today, yesterday]
  );
  const yesterdayGames = entries.find((entry) => entry.date === yesterday)?.games ?? [];
  const seasonGroups = useMemo(() => {
    const groups = new Map<string, ArchiveDateEntry[]>();
    for (const entry of pastEntries) {
      const label = seasonLabels[entry.date] ?? getFallbackSeasonAndDrop(entry.date).seasonLabel;
      const group = groups.get(label) ?? [];
      group.push(entry);
      groups.set(label, group);
    }
    return Array.from(groups, ([label, dates]) => ({ label, dates }));
  }, [pastEntries, seasonLabels]);

  if (!open) return null;

  const renderGameLinks = (date: string, games: ArchiveGameId[], isFree: boolean) => (
    <div className="archive-game-links">
      {(Object.keys(GAME_NAMES) as ArchiveGameId[]).map((game) => {
        const available = isFree || games.includes(game);
        const unlocked = isFree || isPro;
        if (!available) {
          return <span className="archive-game-missing" key={game}>{GAME_NAMES[game]} · Not seeded</span>;
        }
        if (!unlocked) {
          return <span className="archive-game-locked" key={game} aria-label={`${GAME_NAMES[game]} locked in the Golden Archive`}>
            {GAME_NAMES[game]} · Locked
          </span>;
        }
        return (
          <Link
            className="archive-game-link"
            key={game}
            to={date === today ? `/${game}` : `/${game}?date=${date}`}
            onClick={onClose}
          >
            {GAME_NAMES[game]}
            {date === today && <span className="archive-game-status">{isSolvedToday(game) ? "Solved ✓" : "Unsolved"}</span>}
            <span aria-hidden="true">→</span>
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        ref={dialogRef}
        className="modal-card archive-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="archive-modal-title"
        tabIndex={-1}
      >
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close archive">×</button>
        <p className="eyebrow">Daily archive</p>
        <h2 id="archive-modal-title">Golden Archive</h2>
        <p className="archive-intro">Today’s puzzles are always free. Yesterday is a free taste; older dates are saved for the Golden Archive.</p>

        <section className="archive-date-section" aria-labelledby="archive-today-title">
          <h3 id="archive-today-title">
            Today <span className="archive-season-label">{seasonLabels[today] ?? getFallbackSeasonAndDrop(today).seasonLabel}</span>
            <time dateTime={today}>{formatArchiveDate(today)}</time>
          </h3>
          {renderGameLinks(today, ["orbit", "alibi", "leap"], true)}
        </section>

        <section className="archive-date-section" aria-labelledby="archive-yesterday-title">
          <h3 id="archive-yesterday-title">
            Yesterday <span className="archive-season-label">{seasonLabels[yesterday] ?? getFallbackSeasonAndDrop(yesterday).seasonLabel}</span>
            <time dateTime={yesterday}>{formatArchiveDate(yesterday)}</time>
          </h3>
          {renderGameLinks(yesterday, yesterdayGames, true)}
        </section>

        {notice && <p className="archive-notice" role="status">{notice}</p>}
        {loading && <p className="archive-notice" role="status">Finding past daily puzzles…</p>}
        {!loading && pastEntries.length === 0 && (
          <p className="archive-notice">More past dates will appear here as daily puzzles are added.</p>
        )}
        {seasonGroups.map((group) => (
          <section className="archive-season-group" key={group.label}>
            <h3 className="archive-season-heading">{group.label}</h3>
            {group.dates.map((entry) => (
              <div className="archive-date-section archive-older-date" key={entry.date}>
                <h4><time dateTime={entry.date}>{formatArchiveDate(entry.date)}</time></h4>
                {renderGameLinks(entry.date, entry.games, false)}
              </div>
            ))}
          </section>
        ))}

        <aside className="archive-unlock-banner" aria-label="Golden Archive access">
          <div>
            <strong>Keep the good days.</strong>
            <p>{!user
              ? "Sign in to see your Golden Archive access options."
              : isPro
                ? "Your Golden Archive access is unlocked."
                : "Unlock older puzzles with Golden Archive. Membership is coming soon."}</p>
          </div>
          {!user ? (
            <button className="secondary-button" type="button" onClick={onSignIn}>Sign In</button>
          ) : isPro ? (
            <span className="archive-pro-badge">Unlocked</span>
          ) : (
            <button className="secondary-button" type="button" disabled>Upgrade · Coming Soon</button>
          )}
        </aside>
      </section>
    </div>
  );
}
