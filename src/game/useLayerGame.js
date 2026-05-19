import { useEffect, useMemo, useState } from "react";
import { PUZZLES, LAYER_SIZE } from "./puzzles";
import {
  cloneBoard,
  createEmptyBoard,
  findFirstMissingFilledCell,
  getCompletedLayerEntries,
  getLayerClues,
  getLayerSolution,
  isSolved,
} from "./nonogram";
import { loadSavedBoards, saveBoards } from "./storage";

function createInitialBoards() {
  const saved = loadSavedBoards(PUZZLES);
  return saved ?? PUZZLES.map(() => createEmptyBoard(LAYER_SIZE));
}

export function useLayerGame() {
  const [layerIndex, setLayerIndex] = useState(0);
  const [boards, setBoards] = useState(createInitialBoards);
  const [tool, setTool] = useState("fill");
  const [history, setHistory] = useState([]);

  const activeLayer = PUZZLES[layerIndex];
  const board = boards[layerIndex];
  const { rows: rowClues, columns: colClues, solution } = useMemo(
    () => getLayerClues(activeLayer),
    [activeLayer],
  );
  const isCurrentLayerSolved = isSolved(board, solution);
  const firstMissingFilledCell = findFirstMissingFilledCell(board, solution);
  const completedLayerEntries = useMemo(
    () => getCompletedLayerEntries(PUZZLES, boards),
    [boards],
  );
  const completedCount = completedLayerEntries.length;

  useEffect(() => {
    saveBoards(boards);
  }, [boards]);

  const goToLayer = (index) => {
    setLayerIndex(Math.max(0, Math.min(PUZZLES.length - 1, index)));
  };

  const nextLayer = () => goToLayer(layerIndex + 1);
  const previousLayer = () => goToLayer(layerIndex - 1);

  const applyCell = (row, col) => {
    if (isCurrentLayerSolved) return;

    setBoards((current) => {
      setHistory((items) => [...items.slice(-9), current]);
      const next = current.map(cloneBoard);
      const value = next[layerIndex][row][col];
      if (tool === "fill") next[layerIndex][row][col] = value === 1 ? 0 : 1;
      if (tool === "mark") next[layerIndex][row][col] = value === 2 ? 0 : 2;
      if (tool === "erase") next[layerIndex][row][col] = 0;
      return next;
    });
  };

  const undo = () => {
    const previous = history.at(-1);
    if (!previous) return;
    setBoards(previous);
    setHistory((items) => items.slice(0, -1));
  };

  const hint = () => {
    const missing = firstMissingFilledCell;
    if (!missing) return;
    const [row, col] = missing;

    setBoards((current) => {
      setHistory((items) => [...items.slice(-9), current]);
      const next = current.map(cloneBoard);
      next[layerIndex][row][col] = 1;
      return next;
    });
  };

  const solveLayer = () => {
    setBoards((current) => {
      setHistory((items) => [...items.slice(-9), current]);
      return current.map((candidate, index) =>
        index === layerIndex ? getLayerSolution(activeLayer) : cloneBoard(candidate),
      );
    });
  };

  return {
    activeLayer,
    board,
    boards,
    canGoNext: layerIndex < PUZZLES.length - 1,
    canGoPrevious: layerIndex > 0,
    canHint: Boolean(firstMissingFilledCell) && !isCurrentLayerSolved,
    canUndo: history.length > 0,
    colClues,
    completedCount,
    completedLayerEntries,
    isCurrentLayerSolved,
    layerIndex,
    puzzles: PUZZLES,
    rowClues,
    size: LAYER_SIZE,
    tool,
    applyCell,
    goToLayer,
    hint,
    nextLayer,
    previousLayer,
    setTool,
    solveLayer,
    undo,
  };
}
