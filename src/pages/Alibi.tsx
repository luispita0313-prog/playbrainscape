import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDailyState } from "../lib/dailyState";
import { FALLBACK_ALIBI, loadAlibiMystery, type AlibiMystery } from "../lib/puzzles";
import { useProgress } from "../lib/progress";
import { shareText } from "../lib/share";

type AlibiState = { cleared: string[]; solved: boolean };
const INITIAL_STATE: AlibiState = { cleared: [], solved: false };

export default function Alibi() {
  const [mystery, setMystery] = useState<AlibiMystery>(FALLBACK_ALIBI);
  const [state, setState] = useDailyState<AlibiState>("alibi-case", INITIAL_STATE);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [accusedId, setAccusedId] = useState("");
  const [message, setMessage] = useState("");
  const { markSolved } = useProgress();

  useEffect(() => {
    let active = true;
    void loadAlibiMystery().then((dailyMystery) => {
      if (active) setMystery(dailyMystery);
    });
    return () => { active = false; };
  }, []);

  const toggleCleared = (id: string) => {
    setState((current) => ({
      ...current,
      cleared: current.cleared.includes(id)
        ? current.cleared.filter((suspectId) => suspectId !== id)
        : [...current.cleared, id],
    }));
    setMessage("");
  };

  const toggleClue = (id: string) => {
    setExpanded((current) => current.includes(id)
      ? current.filter((suspectId) => suspectId !== id)
      : [...current, id]);
  };

  const accuse = () => {
    const suspect = mystery.suspects.find((item) => item.id === accusedId);
    if (!suspect) {
      setMessage("Choose a suspect before making an accusation.");
      return;
    }
    if (state.cleared.includes(suspect.id)) {
      setMessage("That suspect is marked Cleared. Reopen their case before accusing.");
      return;
    }
    if (suspect.id !== mystery.culpritId) {
      setMessage("That accusation does not fit the evidence. Revisit the witness clues.");
      return;
    }
    setState((current) => ({ ...current, solved: true }));
    markSolved("alibi");
    setMessage(`Case cleared. ${suspect.name} took the compass.`);
  };

  const shareCase = async () => {
    try {
      await shareText(`PLAYBRAINSCAPE Alibi: ${state.solved ? "Case cleared" : "Case in progress"} — ${mystery.title}.`);
      setMessage("Case summary copied to clipboard.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not copy the case summary.");
    }
  };

  return (
    <section className="game-page alibi-page">
      <Link className="back-link" to="/">← All games</Link>
      <p className="eyebrow">Daily case file 012</p>
      <h1>{mystery.title}</h1>
      <p className="case-copy">Four suspects. One stolen compass. Study the scene, then make your accusation.</p>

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
          return (
            <article className={`suspect-card${isCleared ? " is-cleared" : ""}`} key={suspect.id}>
              <div className="suspect-main">
                <div>
                  <span className="suspect-role">{suspect.role}</span>
                  <h3>{suspect.name}</h3>
                </div>
                <label className="cleared-toggle">
                  <input type="checkbox" checked={isCleared} onChange={() => toggleCleared(suspect.id)} />
                  <span>Cleared</span>
                </label>
              </div>
              <button className="witness-toggle" type="button" aria-expanded={isExpanded} onClick={() => toggleClue(suspect.id)}>
                {isExpanded ? "Hide witness clue" : "Read witness clue"} <span aria-hidden="true">{isExpanded ? "−" : "+"}</span>
              </button>
              {isExpanded && <p className="witness-clue">{suspect.witnessClue}</p>}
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
        <button className="secondary-button" type="button" onClick={shareCase}>Share summary</button>
      </div>
      {message && <p className={state.solved ? "form-message success-message" : "form-message"} role="status">{message}</p>}
    </section>
  );
}
