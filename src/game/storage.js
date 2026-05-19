const STORAGE_KEY = "layer-loom-save-v1";
const VALID_CELL_VALUES = new Set([0, 1, 2]);

export function isValidSavedBoards(boards, puzzles) {
  return (
    Array.isArray(boards) &&
    boards.length === puzzles.length &&
    boards.every(
      (board, index) =>
        Array.isArray(board) &&
        board.length === puzzles[index].grid.length &&
        board.every(
          (row) =>
            Array.isArray(row) &&
            row.length === puzzles[index].grid[0].length &&
            row.every((cell) => VALID_CELL_VALUES.has(cell)),
        ),
    )
  );
}

export function loadSavedBoards(puzzles) {
  if (typeof window === "undefined") return null;

  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    return isValidSavedBoards(parsed?.boards, puzzles) ? parsed.boards : null;
  } catch {
    return null;
  }
}

export function saveBoards(boards) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ boards }));
}
