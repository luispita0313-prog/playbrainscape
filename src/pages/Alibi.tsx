import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDailyState } from "../lib/dailyState";
import { FALLBACK_ALIBI, loadAlibiMystery, type AlibiMystery } from "../lib/puzzles";
import { useProgress } from "../lib/progress";
import { isFeedbackSoundEnabled, playFeedbackSound } from "../lib/sound";
import { triggerEditorialWinConfetti } from "../lib/confetti";
import ShareCardPreviewModal from "../components/ShareCardPreviewModal";
import { useArchiveAccess } from "../hooks/useArchiveAccess";
import ArchiveAccessGate from "../components/ArchiveAccessGate";
import { FallbackNotice } from "../components/FallbackNotice";

type AlibiState = {
  cleared: string[];
  solved: boolean;
  cluesViewed?: string[];
  accusedId?: string;
  wrongAccusations?: number;
};
const INITIAL_STATE: AlibiState = { cleared: [], solved: false, cluesViewed: [] };

export default function Alibi() {
  const archive = useArchiveAccess();
  const puzzleDate = archive.date;
  const [mystery, setMystery] = useState<AlibiMystery>(FALLBACK_ALIBI);
  const [puzzleNotice, setPuzzleNotice] = useState("");
  const [state, setState] = useDailyState<AlibiState>("alibi-case", INITIAL_STATE, puzzleDate);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [accusedId, setAccusedId] = useState("");
  const [message, setMessage] = useState("");
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const { markSolved } = useProgress();
  const cluesUsed = state.cluesViewed?.length ?? 0;
  const alibiStates = mystery.suspects.map((suspect) =>
    state.accusedId === suspect.id ? "accused" as const
      : state.cleared.includes(suspect.id) ? "cleared" as const
        : "neutral" as const);

  useEffect(() => {
    if (!archive.canAccess) return;
    let active = true;
    void loadAlibiMystery(puzzleDate).then((result) => {
      if (active) {
        setMystery(result.puzzle);
        setPuzzleNotice(result.fallbackNotice);
      }
    });
    return () => { active = false; };
  }, [archive.canAccess, puzzleDate]);

  const toggleCleared = (id: string) => {
    playFeedbackSound("click", isFeedbackSoundEnabled());
    setState((current) => ({
      ...current,
      cleared: current.cleared.includes(id)
        ? current.cleared.filter((suspectId) => suspectId !== id)
        : [...current.cleared, id],
    }));
    setMessage("");
  };

  const toggleClue = (id: string) => {
    playFeedbackSound("click", isFeedbackSoundEnabled());
    const opening = !expanded.includes(id);
    setExpanded((current) => current.includes(id)
      ? current.filter((suspectId) => suspectId !== id)
      : [...current, id]);
    if (opening) {
      setState((current) => current.cluesViewed?.includes(id)
        ? current
        : { ...current, cluesViewed: [...(current.cluesViewed ?? []), id] });
    }
  };

  const accuse = () => {
    const suspect = mystery.suspects.find((item) => item.id === accusedId);
    if (!suspect) {
      setMessage("Choose a suspect before making an accusation.");
      playFeedbackSound("error", isFeedbackSoundEnabled());
      return;
    }
    if (state.cleared.includes(suspect.id)) {
      setMessage("That suspect is marked Cleared. Reopen their case before accusing.");
      playFeedbackSound("error", isFeedbackSoundEnabled());
      return;
    }
    if (suspect.id !== mystery.culpritId) {
      setState((current) => ({ ...current, wrongAccusations: (current.wrongAccusations ?? 0) + 1 }));
      setMessage("That accusation does not fit the evidence. Non-spoiler hint: compare every witness clue with the scene facts and time window; look for a detail that cannot fit.");
      playFeedbackSound("error", isFeedbackSoundEnabled());
      return;
    }
    setState((current) => ({ ...current, solved: true, accusedId: suspect.id }));
    playFeedbackSound("win", isFeedbackSoundEnabled());
    triggerEditorialWinConfetti();
    if (archive.isToday) markSolved("alibi");
    setMessage(`Case cleared. ${suspect.name} took the compass.`);
  };

  if (!archive.canAccess) {
    return <ArchiveAccessGate date={puzzleDate} checkingAccess={archive.checkingAccess} />;
  }

  return (
    <section className="game-page alibi-page">
      <Link className="back-link" to="/">← All games</Link>
      <p className="eyebrow">{archive.isToday ? "Daily case file 012" : `Archive case · ${puzzleDate}`}</p>
      <h1>{mystery.title}</h1>
      <p className="case-copy">Four suspects. One stolen compass. Study the scene, then make your accusation.</p>
      <FallbackNotice
        source={puzzleNotice ? "fallback" : "supabase"}
        gameLabel="Alibi"
        puzzleDate={puzzleDate}
        detail={puzzleNotice || undefined}
      />

      <section className="fact-panel" aria-labelledby="facts-heading">
        <h2 id="facts-heading">Crime scene facts</h2>
        <ul>{mystery.sceneFacts.map((fact) => <li key={fact}>{fact}</li>)}</ul>
      </section>

      <div className="suspect-heading">
        <h2>Suspects</h2>
        <p>Open witness statements and mark anyone cleared.</p>
      </div>
      <div className="suspect-list">
        {mystery.suspects.map((suspect) => {
          const isCleared = state.cleared.includes(suspect.id);
          const isExpanded = expanded.includes(suspect.id);
          const clueRead = state.cluesViewed?.includes(suspect.id) ?? false;
          return (
            <article
              className={`suspect-card${isCleared ? " is-cleared" : ""}`}
              key={suspect.id}
              tabIndex={0}
              aria-labelledby={`suspect-name-${suspect.id}`}
            >
              <div className="suspect-main">
                <div>
                  <span className="suspect-role">{suspect.role}</span>
                  <h3 id={`suspect-name-${suspect.id}`}>{suspect.name}</h3>
                </div>
                <label className="cleared-toggle">
                  <input type="checkbox" checked={isCleared} onChange={() => toggleCleared(suspect.id)} />
                  <span>Cleared</span>
                </label>
              </div>
              <div className="witness-controls">
                <button
                  className="witness-toggle"
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={`witness-clue-${suspect.id}`}
                  aria-label={`${isExpanded ? "Hide" : "Read"} witness clue for ${suspect.name}`}
                  onClick={() => toggleClue(suspect.id)}
                >
                  {isExpanded ? "Hide witness clue" : "Read witness clue"} <span aria-hidden="true">{isExpanded ? "−" : "+"}</span>
                </button>
                <span className={`clue-read-state${clueRead ? " is-read" : ""}`} aria-label={`Witness clue ${clueRead ? "read" : "unread"}`}>
                  {clueRead ? "Read" : "Unread"}
                </span>
              </div>
              {isExpanded && <p id={`witness-clue-${suspect.id}`} className="witness-clue">{suspect.witnessClue}</p>}
              <label className="accuse-choice">
                <input
                  type="radio"
                  name="accused-suspect"
                  value={suspect.id}
                  checked={accusedId === suspect.id}
                  onChange={() => { setAccusedId(suspect.id); setMessage(""); }}
                  disabled={state.solved}
                />
                Select to accuse
              </label>
            </article>
          );
        })}
      </div>
      <div className="alibi-actions">
        <button className="primary-button" type="button" onClick={accuse} disabled={state.solved}>
          {state.solved ? "Case solved ✓" : "Accuse"}
        </button>
      </div>
      {state.solved && (
        <div className="success-panel alibi-finish">
          <strong>Case cleared.</strong>
          <p>{cluesUsed} witness clues viewed</p>
          <button className="secondary-button" type="button" onClick={() => setShareCardOpen(true)}>Preview Share Card</button>
        </div>
      )}
      {state.solved && (
        <ShareCardPreviewModal
          open={shareCardOpen}
          onClose={() => setShareCardOpen(false)}
          payload={{
            game: "alibi",
            date: puzzleDate,
            headlineMetric: `${cluesUsed}/${mystery.suspects.length} clues`,
            subMetric: "Daily deduction · case solved",
            alibiStates,
          }}
          shareText={`PLAYBRAINSCAPE Alibi: Case solved · ${cluesUsed} clues used.`}
        />
      )}
      {message && <p className={state.solved ? "form-message success-message" : "form-message"} role="status">{message}</p>}
    </section>
  );
}
