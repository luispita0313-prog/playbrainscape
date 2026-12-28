import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { useProgress } from "../lib/progress";
import { useAuth } from "../hooks/useAuth";
import ArchiveModal from "./ArchiveModal";
import AuthModal from "./AuthModal";
import {
  isFeedbackSoundEnabled,
  playFeedbackSound,
  setFeedbackSoundsEnabled,
} from "../lib/sound";

export default function Header() {
  const { streak } = useProgress();
  const [panel, setPanel] = useState<"archive" | "signin" | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(isFeedbackSoundEnabled);
  const [signingOut, setSigningOut] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const { user, isPro, loading: authLoading, signOut } = useAuth();
  const closePanel = useCallback(() => setPanel(null), []);

  const toggleSound = () => {
    const enabled = !soundEnabled;
    setSoundEnabled(enabled);
    setFeedbackSoundsEnabled(enabled);
    playFeedbackSound("click", enabled);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    setAuthMessage("");
    const result = await signOut();
    if (result.error) setAuthMessage(result.error);
    setSigningOut(false);
  };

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
          <button
            className="header-link sound-toggle"
            type="button"
            role="switch"
            aria-checked={soundEnabled}
            aria-label={`Sound effects ${soundEnabled ? "on" : "off"}`}
            onClick={toggleSound}
          >
            <span className="sound-toggle-text">Sound {soundEnabled ? "on" : "off"}</span>
            <span className="sound-toggle-icon" aria-hidden="true">{soundEnabled ? "🔊" : "🔇"}</span>
          </button>
          {user && isPro && <span className="header-pro-badge">Golden</span>}
          {authLoading && !user ? (
            <span className="header-auth-loading" role="status">Checking account…</span>
          ) : user ? (
            <button className="sign-in" type="button" onClick={() => { void handleSignOut(); }} disabled={signingOut}>
              {signingOut ? "Signing Out…" : "Sign Out"}
            </button>
          ) : (
            <button className="sign-in" type="button" onClick={() => setPanel("signin")}>Sign In</button>
          )}
        </nav>
      </header>
      {authMessage && <p className="header-auth-message" role="status">{authMessage}</p>}
      <ArchiveModal
        open={panel === "archive"}
        onClose={closePanel}
        onSignIn={() => setPanel("signin")}
      />
      <AuthModal open={panel === "signin"} onClose={closePanel} />
    </>
  );
}
