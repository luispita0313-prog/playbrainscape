import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import GeometricHare from "../components/GeometricHare";
import { useDailyState } from "../lib/dailyState";
import { loadLeapRounds, type LeapRound } from "../lib/puzzles";
import { useProgress } from "../lib/progress";
import { calculateLeapScore, normalizeAnswer } from "../lib/leapScoring";
import { shareText } from "../lib/share";
import { localDateKey } from "../lib/storage";
import { submitLeapScore } from "../lib/leapDb";

type LeapRun = { roundIndex: number; score: number; answers: string[]; finished: boolean };
const INITIAL_RUN: LeapRun = { roundIndex: 0, score: 0, answers: [], finished: false };

export default function Leap() {
  const [rounds, setRounds] = useState<LeapRound[] | null>(null);
  const [run, setRun] = useDailyState<LeapRun>("leap-run", INITIAL_RUN);
  const [answer, setAnswer] = useState("");
  const [message, setMessage] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const { markSolved } = useProgress();
  const currentRound = rounds?.[run.roundIndex];
  const harePosition = 7 + (run.roundIndex / 6) * 86;

  useEffect(() => {
    let active = true;
    void loadLeapRounds().then((dailyRounds) => {
      if (active) setRounds(dailyRounds);
    });
    return () => { active = false; };
  }, []);

  const submitAnswer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentRound || run.finished) return;
    if (!normalizeAnswer(answer)) {
      setMessage("Enter an answer before leaping ahead.");
      return;
    }
    if (normalizeAnswer(answer) !== normalizeAnswer(currentRound.answer)) {
      setMessage("Not quite. Check your spelling and try again.");
      return;
    }

    const nextScore = run.score + calculateLeapScore(currentRound.rarity_score);
    const answers = [...run.answers, answer.trim()];
    const isFinalRound = run.roundIndex === 6;
    const nextRun: LeapRun = {
      roundIndex: isFinalRound ? 6 : run.roundIndex + 1,
      score: nextScore,
      answers,
      finished: isFinalRound,
    };
    setRun(nextRun);
    setAnswer("");
    setMessage(`Correct — ${currentRound.rarity_score} rarity points.`);

    const saveResult = await submitLeapScore(localDateKey(), currentRound.round_index, nextScore, answer.trim());
    if (!saveResult.saved && saveResult.error) setSaveMessage(saveResult.error);
    else if (!saveResult.saved) setSaveMessage("Progress is saved on this device. Connect Supabase to sync it.");

    if (isFinalRound) markSolved("leap");
  };

  const shareResult = async () => {
    try {
      await shareText(`PLAYBRAINSCAPE Leap: ${run.finished ? "7/7 rounds" : `${run.answers.length}/7 rounds`} · ${run.score} rarity points. Hare the day!`);
      setMessage("Run summary copied to clipboard.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not copy the run summary.");
    }
  };

  return (
    <section className="game-page leap-page">
      <Link className="back-link" to="/">← All games</Link>
      <p className="eyebrow">Daily course 012 · Seven rounds</p>
      <h1>Leap</h1>
      <p className="leap-intro">Answer each prompt to hop forward. Less common answers earn rarer points.</p>

      <div className="race" aria-label={`Hare progress: round ${run.finished ? 7 : run.roundIndex + 1} of 7`}>
        <GeometricHare position={harePosition} />
        <div className="race-track">{Array.from({ length: 7 }, (_, index) => <span className={index < run.answers.length ? "track-step complete" : "track-step"} key={index} />)}</div>
        <div className="track-labels"><span>START</span><span>FINISH</span></div>
      </div>

      <div className="leap-scorebar">
        <span>ROUND <strong>{run.finished ? 7 : run.roundIndex + 1}</strong> / 7</span>
        <span>RARITY SCORE <strong>{run.score}</strong></span>
      </div>

      {currentRound && !run.finished && (
        <form className="round-card" onSubmit={(event) => void submitAnswer(event)}>
          <p className="round-kicker">Round {currentRound.round_index + 1} · {currentRound.rarity_score} rarity points</p>
          <label htmlFor="leap-answer">{currentRound.prompt}</label>
          <div className="answer-row">
            <input id="leap-answer" value={answer} onChange={(event) => setAnswer(event.target.value)} autoComplete="off" />
            <button className="primary-button" type="submit">Leap</button>
          </div>
        </form>
      )}

      {run.finished && (
        <div className="success-panel leap-finish">
          <span className="eyebrow">Course complete</span>
          <strong>{run.score} rarity points</strong>
          <p>Your hare made it through all seven rounds.</p>
          <button className="secondary-button" type="button" onClick={() => void shareResult()}>Share summary</button>
        </div>
      )}
      {message && <p className="form-message" role="status">{message}</p>}
      {saveMessage && <p className="form-message subtle-message" role="status">{saveMessage}</p>}
    </section>
  );
}
