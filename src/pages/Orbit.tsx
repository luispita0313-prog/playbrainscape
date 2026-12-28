import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import OrbitBoard from "../components/OrbitBoard";
import { useDailyState } from "../lib/dailyState";
import { loadOrbitPuzzle, type OrbitPuzzle } from "../lib/puzzles";
import { createEmptyGrid, type CellState, type OrbitGrid } from "../lib/useOrbitBoard";
import { useProgress } from "../lib/progress";
import { isFeedbackSoundEnabled, playFeedbackSound } from "../lib/sound";
import { triggerEditorialWinConfetti } from "../lib/confetti";
import ShareCardPreviewModal from "../components/ShareCardPreviewModal";
import { useArchiveAccess } from "../hooks/useArchiveAccess";
import ArchiveAccessGate from "../components/ArchiveAccessGate";
import { FallbackNotice } from "../components/FallbackNotice";

function findConflictReasons(board: CellState[], puzzle: OrbitPuzzle): Map<number, string[]> {
  const stars = board.flatMap((state, index) => state === 1 ? [index] : []);
  const conflicts = new Map<number, string[]>();
  const rows = new Map<number, number[]>();
  const columns = new Map<number, number[]>();
  const regions = new Map<number, number[]>();

  const addConflict = (cells: number[], reason: string) => {
    cells.forEach((index) => conflicts.set(index, [...(conflicts.get(index) ?? []), reason]));
  };

  for (const index of stars) {
    const row = Math.floor(index / 8);
    const col = index % 8;
    rows.set(row, [...(rows.get(row) ?? []), index]);
    columns.set(col, [...(columns.get(col) ?? []), index]);
    const region = puzzle.regions[row]?.[col];
    if (region !== undefined) regions.set(region, [...(regions.get(region) ?? []), index]);
  }

  for (const [row, cells] of rows) {
    if (cells.length > 2) addConflict(cells, `More than two stars in row ${row + 1}`);
  }
  for (const [col, cells] of columns) {
    if (cells.length > 2) addConflict(cells, `More than two stars in column ${col + 1}`);
  }
  for (const [region, cells] of regions) {
    if (cells.length > 2) addConflict(cells, `More than two stars in region ${region + 1}`);
  }

  for (let first = 0; first < stars.length; first += 1) {
    const a = stars[first];
    const rowA = Math.floor(a / 8);
    const colA = a % 8;
    for (let second = first + 1; second < stars.length; second += 1) {
      const b = stars[second];
      const rowB = Math.floor(b / 8);
      const colB = b % 8;
      if (Math.abs(rowA - rowB) <= 1 && Math.abs(colA - colB) <= 1) {
        addConflict([a, b], "Stars cannot touch, including diagonally");
      }
    }
  }

  return conflicts;
}

export default function Orbit() {
  const archive = useArchiveAccess();
  const puzzleDate = archive.date;
  const [puzzle, setPuzzle] = useState<OrbitPuzzle | null>(null);
  const [puzzleNotice, setPuzzleNotice] = useState("");
  const [boardGrid, setBoardGrid] = useState<OrbitGrid>(() => createEmptyGrid(8));
  const [seconds, setSeconds] = useDailyState("orbit-seconds", 0, puzzleDate);
  const [, setUndos] = useDailyState("orbit-undos", 0, puzzleDate);
  const [boardMessage, setBoardMessage] = useState("");
  const [shaking, setShaking] = useState(false);
  const [solved, setSolved] = useState(false);
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const { markSolved, isSolvedToday } = useProgress();
  const board = boardGrid.flat();
  const conflictReasons = useMemo(() => puzzle ? findConflictReasons(board, puzzle) : new Map<number, string[]>(), [boardGrid, puzzle]);
  const conflicts = useMemo(
    () => new Set(Array.from(conflictReasons.keys(), (index) => `${Math.floor(index / 8)},${index % 8}`)),
    [conflictReasons]
  );
  const conflictDescriptions = useMemo(
    () => new Map(Array.from(conflictReasons, ([index, reasons]) => [`${Math.floor(index / 8)},${index % 8}`, reasons])),
    [conflictReasons]
  );
  const starCount = board.filter((cell) => cell === 1).length;

  useEffect(() => {
    if (!archive.canAccess) return;
    let active = true;
    void loadOrbitPuzzle(puzzleDate).then((result) => {
      if (active) {
        setPuzzle(result.puzzle);
        setPuzzleNotice(result.fallbackNotice);
      }
    });
    return () => { active = false; };
  }, [archive.canAccess, puzzleDate]);

  useEffect(() => {
    if (archive.isToday && isSolvedToday("orbit")) setSolved(true);
  }, [archive.isToday, isSolvedToday]);

  const handleBoardChange = useCallback((nextGrid: OrbitGrid) => setBoardGrid(nextGrid), []);
  const handleCellFeedback = useCallback((kind: "cycle" | "clear" | "undo", nextGrid: OrbitGrid) => {
    const nextBoard = nextGrid.flat();
    const nextConflicts = puzzle ? findConflictReasons(nextBoard, puzzle) : new Map<number, string[]>();
    const nextStarCount = nextBoard.filter((cell) => cell === 1).length;
    const completed = nextStarCount === 16 && nextConflicts.size === 0;

    if (kind === "clear") setBoardMessage("Board cleared. Choose Undo to restore the previous board.");
    else if (kind === "undo") {
      setUndos((count) => count + 1);
      setBoardMessage("Last board change undone.");
    }
    else setBoardMessage("");

    if (completed) return;
    if (nextConflicts.size) {
      playFeedbackSound("error", isFeedbackSoundEnabled());
      setShaking(true);
      window.setTimeout(() => setShaking(false), 420);
    } else {
      playFeedbackSound("click", isFeedbackSoundEnabled());
    }
  }, [puzzle, setUndos]);

  useEffect(() => {
    if (!puzzle || solved || starCount !== 16 || conflictReasons.size !== 0) return;
    setSolved(true);
    setBoardMessage("Solved: 16 stars placed with no conflicts.");
    if (archive.isToday && !isSolvedToday("orbit")) {
      playFeedbackSound("win", isFeedbackSoundEnabled());
      triggerEditorialWinConfetti();
      markSolved("orbit");
    }
  }, [archive.isToday, conflictReasons.size, isSolvedToday, markSolved, puzzle, solved, starCount]);

  useEffect(() => {
    if (!archive.canAccess || solved) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [archive.canAccess, setSeconds, solved]);

  if (!archive.canAccess) {
    return <ArchiveAccessGate date={puzzleDate} checkingAccess={archive.checkingAccess} />;
  }

  return (
    <section className="game-page orbit-page">
      <Link className="back-link" to="/">← All games</Link>
      <div className="game-heading">
        <p>{archive.isToday ? "Daily puzzle 012 · Star Battle" : `Archive puzzle · ${puzzleDate}`}</p>
        <h1>Orbit</h1>
      </div>
      <div className="game-toolbar">
        <span className="game-instruction">Place 2 stars in every row, column, and region. Stars cannot touch, even diagonally.</span>
        <span className="timer" aria-label="Elapsed time">{formatTime(seconds)}</span>
      </div>
      <FallbackNotice
        source={puzzleNotice ? "fallback" : "supabase"}
        gameLabel="Orbit"
        puzzleDate={puzzleDate}
        detail={puzzleNotice || undefined}
      />
      {!puzzle ? <p className="loading-note">Loading today’s star map…</p> : (
        <>
          <div className={`orbit-board-shell${shaking ? " animate-pb-shake" : ""}`}>
            <OrbitBoard
              regions={puzzle.regions}
              conflicts={conflicts}
              conflictDescriptions={conflictDescriptions}
              storageKey={`playbrainscape-orbit-board-${puzzleDate}`}
              disabled={solved}
              onBoardChange={handleBoardChange}
              onCellFeedback={handleCellFeedback}
            />
          </div>
          <p id="orbit-rules" className="orbit-rule-copy">Place exactly 2 stars in every row, column, and irregular region. Stars cannot touch orthogonally or diagonally.</p>
          {solved && <div className="board-footer"><span className="success-message">Solved ✓</span></div>}
          <p className={`orbit-conflict-status${conflictReasons.size ? " has-conflicts" : ""}`} role="status" aria-live="polite">
            {conflictReasons.size
              ? `! ${conflictReasons.size} conflicting star${conflictReasons.size === 1 ? "" : "s"} marked. Each cell's accessible label explains its conflict.`
              : boardMessage || "No conflicts. Empty → star → cross."}
          </p>
          {solved && (
            <div className="success-panel">
              <strong>Beautifully aligned.</strong>
              <button className="secondary-button" type="button" onClick={() => setShareCardOpen(true)}>Preview Share Card</button>
            </div>
          )}
          {solved && (
            <ShareCardPreviewModal
              open={shareCardOpen}
              onClose={() => setShareCardOpen(false)}
              payload={{
                game: "orbit",
                date: puzzleDate,
                headlineMetric: formatTime(seconds),
                subMetric: "2-star rule · 8 regions",
                orbitRegions: puzzle.regions,
              }}
              shareText={`PLAYBRAINSCAPE Orbit: 16 stars placed in ${formatTime(seconds)}. ✦`}
            />
          )}
        </>
      )}
    </section>
  );
}

function formatTime(seconds: number): string {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
