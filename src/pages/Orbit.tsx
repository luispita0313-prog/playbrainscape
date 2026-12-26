import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDailyState } from "../lib/dailyState";
import { loadOrbitPuzzle, type OrbitPuzzle } from "../lib/puzzles";
import { useProgress } from "../lib/progress";
import { shareText } from "../lib/share";

type CellState = "empty" | "star" | "cross";
const EMPTY_BOARD = Array<CellState>(64).fill("empty");

function findConflicts(board: CellState[], puzzle: OrbitPuzzle): Set<number> {
  const stars = board.flatMap((state, index) => state === "star" ? [index] : []);
  const conflicts = new Set<number>();
  for (let first = 0; first < stars.length; first += 1) {
    const a = stars[first];
    const rowA = Math.floor(a / 8);
    const colA = a % 8;
    for (let second = first + 1; second < stars.length; second += 1) {
      const b = stars[second];
      const rowB = Math.floor(b / 8);
      const colB = b % 8;
      if (
        rowA === rowB ||
        colA === colB ||
        puzzle.regions[rowA]?.[colA] === puzzle.regions[rowB]?.[colB] ||
        (Math.abs(rowA - rowB) <= 1 && Math.abs(colA - colB) <= 1)
      ) {
        conflicts.add(a);
        conflicts.add(b);
      }
    }
  }
  return conflicts;
}

export default function Orbit() {
  const [puzzle, setPuzzle] = useState<OrbitPuzzle | null>(null);
  const [board, setBoard] = useDailyState("orbit-board", EMPTY_BOARD);
  const [seconds, setSeconds] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [solved, setSolved] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const { markSolved, isSolvedToday } = useProgress();
  const conflicts = useMemo(() => puzzle ? findConflicts(board, puzzle) : new Set<number>(), [board, puzzle]);
  const starCount = board.filter((cell) => cell === "star").length;

  useEffect(() => {
    let active = true;
    void loadOrbitPuzzle().then((dailyPuzzle) => {
      if (active) setPuzzle(dailyPuzzle);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (isSolvedToday("orbit")) setSolved(true);
  }, [isSolvedToday]);

  useEffect(() => {
    if (solved) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [solved]);

  const placeMark = (index: number) => {
    if (solved) return;
    const next = [...board];
    next[index] = next[index] === "empty" ? "star" : next[index] === "star" ? "cross" : "empty";
    setBoard(next);
    if (!puzzle) return;
    const nextConflicts = findConflicts(next, puzzle);
    if (nextConflicts.size) {
      setShaking(true);
      window.setTimeout(() => setShaking(false), 420);
    }
    const stars = next.filter((cell) => cell === "star").length;
    if (stars === 8 && nextConflicts.size === 0) {
      setSolved(true);
      markSolved("orbit");
    }
  };

  const copyResult = async () => {
    try {
      await shareText(`PLAYBRAINSCAPE Orbit: 8 stars placed in ${formatTime(seconds)}. ✦`);
      setShareMessage("Result copied to clipboard.");
    } catch (error) {
      setShareMessage(error instanceof Error ? error.message : "Could not copy the result.");
    }
  };

  return (
    <section className="game-page orbit-page">
      <Link className="back-link" to="/">← All games</Link>
      <div className="game-heading">
        <p>Daily puzzle 012 · Star Battle</p>
        <h1>Orbit</h1>
      </div>
      <div className="game-toolbar">
        <span className="game-instruction">Place 8 stars — one in every row, column, and region. Stars cannot touch.</span>
        <span className="timer" aria-label="Elapsed time">{formatTime(seconds)}</span>
      </div>
      {!puzzle ? <p className="loading-note">Loading today’s star map…</p> : (
        <>
          <div className={`orbit-grid${shaking ? " conflict-shake" : ""}`} role="grid" aria-label="8 by 8 Star Battle board">
            {board.map((state, index) => {
              const row = Math.floor(index / 8);
              const col = index % 8;
              const region = puzzle.regions[row]?.[col];
              return (
                <button
                  type="button"
                  role="gridcell"
                  key={index}
                  aria-label={`Row ${row + 1}, column ${col + 1}, ${state}`}
                  aria-pressed={state === "star"}
                  onClick={() => placeMark(index)}
                  className={[
                    "orbit-cell",
                    state,
                    conflicts.has(index) ? "conflict" : "",
                    col === 0 || puzzle.regions[row]?.[col - 1] !== region ? "region-left" : "",
                    row === 0 || puzzle.regions[row - 1]?.[col] !== region ? "region-top" : "",
                  ].filter(Boolean).join(" ")}
                >
                  {state === "star" ? "★" : state === "cross" ? "×" : ""}
                </button>
              );
            })}
          </div>
          <div className="board-footer">
            <span>{starCount}/8 stars · Cycle each square: empty → star → cross</span>
            {solved && <span className="success-message">Solved ✓</span>}
          </div>
          {solved && (
            <div className="success-panel">
              <span className="confetti" aria-hidden="true">
                {Array.from({ length: 18 }, (_, i) => <i key={i} style={{ "--i": i } as React.CSSProperties} />)}
              </span>
              <strong>Beautifully aligned.</strong>
              <button className="secondary-button" type="button" onClick={copyResult}>Share result</button>
            </div>
          )}
          {shareMessage && <p className="form-message" role="status">{shareMessage}</p>}
        </>
      )}
    </section>
  );
}

function formatTime(seconds: number): string {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
