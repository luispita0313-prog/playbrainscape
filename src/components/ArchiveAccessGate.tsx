import { useState } from "react";
import { Link } from "react-router-dom";
import AuthModal from "./AuthModal";
import { useAuth } from "../hooks/useAuth";
import { isDateKey, localDateKey } from "../lib/storage";

interface ArchiveAccessGateProps {
  date: string;
  checkingAccess?: boolean;
}

export default function ArchiveAccessGate({ date, checkingAccess = false }: ArchiveAccessGateProps) {
  const { user, authAvailable, isPro } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <section className="game-page archive-gate-page">
      <Link className="back-link" to="/">← Daily games</Link>
      <p className="eyebrow">Golden Archive · {date}</p>
      {!isDateKey(date) || date > localDateKey() ? (
        <>
          <h1>That date isn’t available.</h1>
          <p>Choose a past date from the Archive. Today’s puzzles are always free.</p>
        </>
      ) : checkingAccess ? (
        <>
          <h1>Checking your archive access…</h1>
          <p>Today’s puzzles and yesterday’s free taste remain available.</p>
        </>
      ) : (
        <>
          <h1>Older puzzles, kept golden.</h1>
          <p>Yesterday is yours to replay. Older dates are part of the Golden Archive; today’s puzzles are always free.</p>
          {!user ? (
            authAvailable ? (
              <button className="primary-button" type="button" onClick={() => setAuthOpen(true)}>
                Sign in to unlock the archive
              </button>
            ) : (
              <p className="archive-unavailable" role="status">
                Sign-in is unavailable in this build. You can still play today’s puzzles and yesterday’s free taste.
              </p>
            )
          ) : !isPro ? (
            <div className="archive-coming-soon">
              <strong>Golden Archive</strong>
              <span>Upgrade · Coming soon</span>
            </div>
          ) : null}
        </>
      )}
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </section>
  );
}
