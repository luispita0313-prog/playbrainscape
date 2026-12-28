import { useCallback, useEffect, useReducer } from "react";

export type CellState = 0 | 1 | 2;
export type OrbitGrid = CellState[][];

interface BoardSnapshot {
  grid: OrbitGrid;
}

interface BoardState {
  grid: OrbitGrid;
  history: BoardSnapshot[];
  cursor: { r: number; c: number };
}

type BoardAction =
  | { type: "set-cell"; r: number; c: number; value: CellState }
  | { type: "cycle-cell"; r: number; c: number }
  | { type: "set-cursor"; cursor: { r: number; c: number } }
  | { type: "move-cursor"; dr: number; dc: number; size: number }
  | { type: "undo" }
  | { type: "clear"; size: number };

export function createEmptyGrid(size = 8): OrbitGrid {
  return Array.from({ length: size }, () => Array<CellState>(size).fill(0));
}

function cloneGrid(grid: OrbitGrid): OrbitGrid {
  return grid.map((row) => [...row]);
}

function isCellState(value: unknown): value is CellState {
  return value === 0 || value === 1 || value === 2;
}

function isGrid(value: unknown, size: number): value is OrbitGrid {
  return Array.isArray(value) &&
    value.length === size &&
    value.every((row) => Array.isArray(row) && row.length === size && row.every(isCellState));
}

function restoreGrid(storageKey: string | undefined, size: number): OrbitGrid {
  if (!storageKey || typeof window === "undefined") return createEmptyGrid(size);
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return createEmptyGrid(size);
    const saved: unknown = JSON.parse(raw);
    if (isGrid(saved, size)) return cloneGrid(saved);

    if (Array.isArray(saved) && saved.length === size * size) {
      const legacyCell = (value: unknown): CellState | undefined => {
        if (isCellState(value)) return value;
        if (value === "empty") return 0;
        if (value === "star") return 1;
        if (value === "cross") return 2;
        return undefined;
      };
      const cells = saved.map(legacyCell);
      if (cells.every((cell): cell is CellState => cell !== undefined)) {
        return Array.from({ length: size }, (_, row) => cells.slice(row * size, (row + 1) * size));
      }
    }
  } catch {
    return createEmptyGrid(size);
  }
  return createEmptyGrid(size);
}

function initialState({ size, storageKey }: { size: number; storageKey?: string }): BoardState {
  return { grid: restoreGrid(storageKey, size), history: [], cursor: { r: 0, c: 0 } };
}

function gridsEqual(first: OrbitGrid, second: OrbitGrid): boolean {
  return first.every((row, r) => row.every((cell, c) => cell === second[r]?.[c]));
}

function commitGrid(state: BoardState, nextGrid: OrbitGrid): BoardState {
  if (gridsEqual(state.grid, nextGrid)) return state;
  return {
    ...state,
    grid: nextGrid,
    history: [...state.history.slice(-49), { grid: cloneGrid(state.grid) }],
  };
}

function boardReducer(state: BoardState, action: BoardAction): BoardState {
  switch (action.type) {
    case "set-cell": {
      if (!state.grid[action.r] || state.grid[action.r][action.c] === undefined) return state;
      const next = cloneGrid(state.grid);
      next[action.r][action.c] = action.value;
      return { ...commitGrid(state, next), cursor: { r: action.r, c: action.c } };
    }
    case "cycle-cell": {
      if (!state.grid[action.r] || state.grid[action.r][action.c] === undefined) return state;
      const next = cloneGrid(state.grid);
      next[action.r][action.c] = ((next[action.r][action.c] + 1) % 3) as CellState;
      return { ...commitGrid(state, next), cursor: { r: action.r, c: action.c } };
    }
    case "set-cursor":
      return { ...state, cursor: action.cursor };
    case "move-cursor":
      return {
        ...state,
        cursor: {
          r: Math.max(0, Math.min(action.size - 1, state.cursor.r + action.dr)),
          c: Math.max(0, Math.min(action.size - 1, state.cursor.c + action.dc)),
        },
      };
    case "undo": {
      const last = state.history[state.history.length - 1];
      return last
        ? { ...state, grid: cloneGrid(last.grid), history: state.history.slice(0, -1) }
        : state;
    }
    case "clear":
      return commitGrid(state, createEmptyGrid(action.size));
  }
}

export function useOrbitBoard(size = 8, storageKey?: string) {
  const [state, dispatch] = useReducer(
    boardReducer,
    { size, storageKey },
    initialState
  );

  useEffect(() => {
    if (!storageKey || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state.grid));
    } catch {
      // Storage can be unavailable or full; the board remains playable in memory.
    }
  }, [state.grid, storageKey]);

  const cycleCell = useCallback((r: number, c: number) => dispatch({ type: "cycle-cell", r, c }), []);
  const setCell = useCallback((r: number, c: number, value: CellState) => dispatch({ type: "set-cell", r, c, value }), []);
  const setCursor = useCallback((cursor: { r: number; c: number }) => dispatch({ type: "set-cursor", cursor }), []);
  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const clearBoard = useCallback(() => dispatch({ type: "clear", size }), [size]);
  const moveCursor = useCallback((dr: number, dc: number) => dispatch({ type: "move-cursor", dr, dc, size }), [size]);

  return {
    grid: state.grid,
    cursor: state.cursor,
    setCursor,
    canUndo: state.history.length > 0,
    cycleCell,
    setCell,
    undo,
    clearBoard,
    moveCursor,
  };
}
