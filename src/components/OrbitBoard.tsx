import { useEffect, useRef, type KeyboardEvent } from "react";
import { useOrbitBoard, type OrbitGrid } from "../lib/useOrbitBoard";

interface OrbitBoardProps {
  regions: number[][];
  conflicts: Set<string>;
  conflictDescriptions?: Map<string, string[]>;
  storageKey?: string;
  disabled?: boolean;
  onBoardChange?: (grid: OrbitGrid) => void;
  onCellFeedback?: (kind: "cycle" | "clear" | "undo", grid: OrbitGrid) => void;
}

export default function OrbitBoard({
  regions,
  conflicts,
  conflictDescriptions,
  storageKey,
  disabled = false,
  onBoardChange,
  onCellFeedback,
}: OrbitBoardProps) {
  const size = regions.length;
  const { grid, cursor, setCursor, canUndo, cycleCell, setCell, undo, clearBoard, moveCursor } =
    useOrbitBoard(size, storageKey);
  const cellRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const initialCursorRender = useRef(true);
  const pendingFeedback = useRef<"cycle" | "clear" | "undo" | null>(null);
  const starCount = grid.flat().filter((value) => value === 1).length;
  const hasMarks = grid.some((row) => row.some((value) => value !== 0));

  useEffect(() => {
    if (initialCursorRender.current) {
      initialCursorRender.current = false;
      return;
    }
    const index = cursor.r * size + cursor.c;
    cellRefs.current[index]?.focus({ preventScroll: true });
  }, [cursor.r, cursor.c, size]);

  useEffect(() => {
    onBoardChange?.(grid);
    const feedback = pendingFeedback.current;
    if (feedback) {
      pendingFeedback.current = null;
      onCellFeedback?.(feedback, grid);
    }
  }, [grid, onBoardChange, onCellFeedback]);

  useEffect(() => {
    function onGlobalKeyDown(event: globalThis.KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "z" || !canUndo || disabled) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.closest('[role="dialog"]'))
      ) return;
      event.preventDefault();
      pendingFeedback.current = "undo";
      undo();
    }
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, [canUndo, disabled, undo]);

  function handleCellKeyDown(event: KeyboardEvent<HTMLButtonElement>, row: number, col: number) {
    switch (event.key) {
      case "ArrowUp":
        event.preventDefault();
        moveCursor(-1, 0);
        break;
      case "ArrowDown":
        event.preventDefault();
        moveCursor(1, 0);
        break;
      case "ArrowLeft":
        event.preventDefault();
        moveCursor(0, -1);
        break;
      case "ArrowRight":
        event.preventDefault();
        moveCursor(0, 1);
        break;
      case " ":
      case "Enter":
        event.preventDefault();
        if (!disabled) {
          pendingFeedback.current = "cycle";
          cycleCell(row, col);
        }
        break;
      case "Backspace":
      case "Delete":
        event.preventDefault();
        if (!disabled && grid[row][col] !== 0) {
          pendingFeedback.current = "clear";
          setCell(row, col, 0);
        }
        break;
      case "z":
      case "Z":
        if (!(event.ctrlKey || event.metaKey) && canUndo && !disabled) {
          event.preventDefault();
          pendingFeedback.current = "undo";
          undo();
        }
        break;
      default:
        break;
    }
  }

  return (
    <div className="orbit-board">
      <div className="orbit-actions" aria-label="Board controls">
        <span className="orbit-star-count" aria-live="polite" aria-atomic="true">
          {starCount}/{size * 2} stars · 2 per row, column, and region
        </span>
        <div className="orbit-action-buttons">
          <button
            type="button"
            className="secondary-button"
            disabled={!canUndo || disabled}
            onClick={() => {
              pendingFeedback.current = "undo";
              undo();
            }}
          >
            Undo
          </button>
          <button
            type="button"
            className="secondary-button"
            disabled={!hasMarks || disabled}
            onClick={() => {
              pendingFeedback.current = "clear";
              clearBoard();
            }}
          >
            Clear
          </button>
        </div>
      </div>
      <div className="orbit-grid" role="grid" aria-label={`${size} by ${size} Star Battle board`} aria-describedby="orbit-rules orbit-keyboard-help">
        {grid.map((rowValues, row) => (
          <div className="orbit-row" role="row" aria-rowindex={row + 1} key={row}>
            {rowValues.map((value, col) => {
              const regionId = regions[row]?.[col] ?? 0;
              const key = `${row},${col}`;
              const isConflict = conflicts.has(key);
              const descriptions = conflictDescriptions?.get(key) ?? [];
              const stateName = value === 1 ? "star" : value === 2 ? "cross" : "empty";
              const borderClasses = [
                col === 0 || regions[row]?.[col - 1] !== regionId ? "region-left" : "",
                row === 0 || regions[row - 1]?.[col] !== regionId ? "region-top" : "",
              ].filter(Boolean).join(" ");

              return (
                <div className="orbit-gridcell" role="gridcell" aria-colindex={col + 1} aria-selected={value === 1} key={key}>
                  <button
                    ref={(element) => { cellRefs.current[row * size + col] = element; }}
                    type="button"
                    aria-label={`Row ${row + 1}, column ${col + 1}, region ${regionId + 1}, ${stateName}${isConflict ? `, conflict${descriptions.length ? `: ${descriptions.join("; ")}` : ""}` : ""}`}
                    aria-pressed={value === 1}
                    aria-invalid={isConflict}
                    aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Space Enter Backspace Delete Z Control+Z Meta+Z"
                    tabIndex={cursor.r === row && cursor.c === col ? 0 : -1}
                    disabled={disabled}
                    onClick={() => {
                      pendingFeedback.current = "cycle";
                      cycleCell(row, col);
                    }}
                    onFocus={() => setCursor({ r: row, c: col })}
                    onKeyDown={(event) => handleCellKeyDown(event, row, col)}
                    className={[
                      "orbit-cell",
                      stateName,
                      value === 1 ? "animate-pb-pop" : "",
                      isConflict ? "conflict" : "",
                      borderClasses,
                    ].filter(Boolean).join(" ")}
                  >
                    {value === 1 ? "★" : value === 2 ? "×" : ""}
                    {isConflict && <span className="orbit-conflict-indicator" aria-hidden="true">!</span>}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <p id="orbit-keyboard-help" className="orbit-keyboard-help">
        Keyboard: Arrow keys move · Space/Enter cycles · Backspace/Delete clears · Ctrl/Cmd+Z or Z undoes.
      </p>
    </div>
  );
}
