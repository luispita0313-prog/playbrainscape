import { useState } from "react";
import { Link } from "react-router-dom";
import { useProgress, type GameId } from "../lib/progress";

const gameNames: Record<GameId, string> = { orbit: "Orbit", alibi: "Alibi", leap: "Leap" };

export default function Header() {
  const { streak, isSolvedToday } = useProgress();
  const [panel, setPanel] = useState<"archive" | "signin" | null>(null);

  return (
    <>
      <header className="header">
        <Link className="brand tracking-[0.35em]" to="/" aria-label="PLAYBRAINSCAPE home">
          <span className="brand-mark" aria-hidden="true">PB</span>
          <span>PLAYBRAINSCAPE</span>
        </Link>
        <nav className="header-nav" aria-label="Main navigation">
          <span className="streak" aria-label={`${streak} day streak`}>✦ {streak} day streak</span>
          <button className="header-link" type="button" onClick={() => setPanel("archive")}>Archive</button>
          <button className="sign-in" type="button" onClick={() => setPanel("signin")}>Sign In</button>
        </nav>
      </header>
      {panel && (
        <div className="modal-backdrop" onClick={() => setPanel(null)}>
          <section
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button className="modal-close" type="button" onClick={() => setPanel(null)} aria-label="Close">×</button>
            {panel === "archive" ? (
              <>
                <p className="eyebrow">Daily archive</p>
                <h2 id="modal-title">Today’s games</h2>
                <ul className="archive-list">
                  {(Object.keys(gameNames) as GameId[]).map((game) => (
                    <li key={game}>
                      <Link to={`/${game}`} onClick={() => setPanel(null)}>{gameNames[game]}</Link>
                      <span>{isSolvedToday(game) ? "Solved ✓" : "Unsolved"}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <p className="eyebrow">Play as a guest</p>
                <h2 id="modal-title">Sign in</h2>
                <p>Guest progress is saved on this device. Account sign-in will be available soon.</p>
                <button className="primary-button" type="button" onClick={() => setPanel(null)}>Continue as guest</button>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
