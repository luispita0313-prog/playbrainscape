import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import GeometricHare from "../components/GeometricHare";
import LeapAnswerInput from "../components/LeapAnswerInput";
import { useDailyState } from "../lib/dailyState";
import { loadLeapRounds, type LeapRound } from "../lib/puzzles";
import { useProgress } from "../lib/progress";
import {
  calculateLeapScore,
  getLeapCandidates,
  getLeapAnswerMatch,
  normalizeAnswer,
} from "../lib/leapScoring";
import { countLeapAnswerSubmissions, submitLeapAnswerRpc, submitLeapScore } from "../lib/leapDb";
import { isFeedbackSoundEnabled, playFeedbackSound } from "../lib/sound";
import { triggerEditorialWinConfetti } from "../lib/confetti";
import ShareCardPreviewModal from "../components/ShareCardPreviewModal";
import { useArchiveAccess } from "../hooks/useArchiveAccess";
import ArchiveAccessGate from "../components/ArchiveAccessGate";
import { FallbackNotice } from "../components/FallbackNotice";

type LeapRun = { roundIndex: number; score: number; answers: string[]; finished: boolean; rarities?: number[] };
type LeapAnswerPool = Record<string, Record<string, number>>;
const INITIAL_RUN: LeapRun = { roundIndex: 0, score: 0, answers: [], finished: false };

export default function Leap() {
  const archive = useArchiveAccess();
  const puzzleDate = archive.date;
  const [rounds, setRounds] = useState<LeapRound[] | null>(null);
  const [puzzleNotice, setPuzzleNotice] = useState("");
  const [run, setRun] = useDailyState<LeapRun>("leap-run", INITIAL_RUN, puzzleDate);
  const [answerPool, setAnswerPool] = useDailyState<LeapAnswerPool>("leap-answer-pool", {}, puzzleDate);
  const [message, setMessage] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [hareHop, setHareHop] = useState({ key: 0, rarity: 0 });
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const submitLock = useRef(false);
  const { markSolved } = useProgress();
  const currentRound = rounds?.[run.roundIndex];
  const writingCandidates = useMemo(
    () => currentRound ? getLeapCandidates(currentRound.round_index) : [],
    [currentRound]
  );
  const harePosition = 7 + (run.roundIndex / 6) * 86;

  useEffect(() => {
    if (!archive.canAccess) return;
    let active = true;
    void loadLeapRounds(puzzleDate).then((result) => {
      if (active) {
        setRounds(result.puzzle);
        setPuzzleNotice(result.fallbackNotice);
      }
    });
    return () => { active = false; };
  }, [archive.canAccess, puzzleDate]);

  const submitAnswer = async (rawAnswer: string, normalizedPreview: string) => {
    if (!currentRound || run.finished || submitting || submitLock.current) return;
    if (!rawAnswer.trim() || !normalizedPreview) {
      setMessage("Enter an answer before leaping ahead.");
      playFeedbackSound("error", isFeedbackSoundEnabled());
      return;
    }

    submitLock.current = true;
    setSubmitting(true);
    try {
      const { normalizedAnswer, suggestion } = getLeapAnswerMatch(currentRound.round_index, rawAnswer);
      const roundKey = String(currentRound.round_index);
      const normalizedRoundPool = Object.entries(answerPool[roundKey] ?? {}).reduce<Record<string, number>>(
        (pool, [storedAnswer, count]) => {
          const canonical = normalizeAnswer(storedAnswer);
          if (canonical && Number.isFinite(count) && count > 0) {
            pool[canonical] = (pool[canonical] ?? 0) + count;
          }
          return pool;
        },
        {}
      );
      const localCount = normalizedRoundPool[normalizedAnswer] ?? 0;
      let serverCount: number | null = null;
      try {
        const rpcCounts = await submitLeapAnswerRpc({
          puzzleDate,
          roundIndex: currentRound.round_index,
          normalizedAnswer,
        });
        serverCount = rpcCounts?.submissionCount ?? null;
      } catch (error) {
        console.error("Could not read Leap answer counts from the RPC; using the table fallback.", error);
        setSaveMessage("Live rarity counts are unavailable. Using the local answer pool where needed.");
      }
      if (serverCount === null) {
        serverCount = await countLeapAnswerSubmissions(puzzleDate, currentRound.round_index, normalizedAnswer);
      }
      const rarityPoints = calculateLeapScore(Math.max(localCount, serverCount ?? 0), currentRound.rarity_score);
      setHareHop((current) => ({
        key: current.key + 1,
        rarity: rarityPoints / currentRound.rarity_score,
      }));
      const nextScore = run.score + rarityPoints;
      const answers = [...run.answers, normalizedAnswer];
      const isFinalRound = currentRound.round_index === 6;
      const nextRun: LeapRun = {
        roundIndex: isFinalRound ? 6 : currentRound.round_index + 1,
        score: nextScore,
        answers,
        finished: isFinalRound,
        rarities: [...(run.rarities ?? []), rarityPoints / Math.max(currentRound.rarity_score, 1)],
      };
      setRun(nextRun);
      setMessage(suggestion
        ? `Matched to “${suggestion}” — ${rarityPoints} rarity points.`
        : `Accepted — ${rarityPoints} rarity points.`);
      setAnswerPool({
        ...answerPool,
        [roundKey]: {
          ...normalizedRoundPool,
          [normalizedAnswer]: localCount + 1,
        },
      });
      playFeedbackSound(isFinalRound ? "win" : "click", isFeedbackSoundEnabled());
      if (isFinalRound) triggerEditorialWinConfetti();

      const saveResult = await submitLeapScore(puzzleDate, currentRound.round_index, nextScore, normalizedAnswer);
      if (!saveResult.saved && saveResult.error) setSaveMessage(saveResult.error);
      else if (!saveResult.saved) setSaveMessage("Progress is saved on this device. Connect Supabase to sync it.");

      if (isFinalRound && archive.isToday) markSolved("leap");
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  if (!archive.canAccess) {
    return <ArchiveAccessGate date={puzzleDate} checkingAccess={archive.checkingAccess} />;
  }

  return (
    <section className="game-page leap-page">
      <Link className="back-link" to="/">← All games</Link>
      <p className="eyebrow">{archive.isToday ? "Daily course 012 · Seven rounds" : `Archive course · ${puzzleDate}`}</p>
      <h1>Leap</h1>
      <p className="leap-intro">Write any answer that fits each prompt. Common answers earn fewer points; spelling help never blocks a response.</p>
      <FallbackNotice
        source={puzzleNotice ? "fallback" : "supabase"}
        gameLabel="Leap"
        puzzleDate={puzzleDate}
        detail={puzzleNotice || undefined}
      />

      <div className="race" aria-label={`Hare progress: round ${run.finished ? 7 : run.roundIndex + 1} of 7`}>
        <GeometricHare position={harePosition} rarity={hareHop.rarity} hopKey={hareHop.key} />
        <div className="race-track">{Array.from({ length: 7 }, (_, index) => <span className={index < run.answers.length ? "track-step complete" : "track-step"} key={index} />)}</div>
        <div className="track-labels"><span>START</span><span>FINISH</span></div>
      </div>

      <div className="leap-scorebar">
        <span>ROUND <strong>{run.finished ? 7 : run.roundIndex + 1}</strong> / 7</span>
        <span>RARITY SCORE <strong>{run.score}</strong></span>
      </div>

      {currentRound && !run.finished && (
        <div className="round-card">
          <p className="round-kicker">Round {currentRound.round_index + 1} · Up to {currentRound.rarity_score} rarity points</p>
          <LeapAnswerInput
            roundIndex={currentRound.round_index}
            prompt={currentRound.prompt}
            candidates={writingCandidates}
            disabled={submitting}
            onSubmitAnswer={(raw, normalized) => { void submitAnswer(raw, normalized); }}
            onInputChange={() => setMessage("")}
          />
        </div>
      )}

      {run.finished && (
        <div className="success-panel leap-finish">
          <span className="eyebrow">Course complete</span>
          <strong>{run.score} rarity points</strong>
          <p>Your hare made it through all seven rounds.</p>
          <button className="secondary-button" type="button" onClick={() => setShareCardOpen(true)}>Preview Share Card</button>
        </div>
      )}
      {run.finished && (
        <ShareCardPreviewModal
          open={shareCardOpen}
          onClose={() => setShareCardOpen(false)}
          payload={{
            game: "leap",
            date: puzzleDate,
            headlineMetric: `${run.score} pts`,
            subMetric: "7-hop rarity run",
            leapRarities: run.rarities,
          }}
          shareText={`PLAYBRAINSCAPE Leap: 7/7 rounds · ${run.score} rarity points. Hare the day!`}
        />
      )}
      {message && <p className="form-message" role="status">{message}</p>}
      {saveMessage && <p className="form-message subtle-message" role="status">{saveMessage}</p>}
    </section>
  );
}
