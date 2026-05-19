import assert from "node:assert/strict";
import { PUZZLES } from "./puzzles.js";
import {
  createEmptyBoard,
  countLayerSolutions,
  findFirstMissingFilledCell,
  getCompletedLayerEntries,
  getLayerClues,
  getLayerSolution,
  isSolved,
} from "./nonogram.js";
import { isValidSavedBoards } from "./storage.js";

for (const puzzle of PUZZLES) {
  const { rows, columns, solution } = getLayerClues(puzzle);
  assert.equal(rows.length, puzzle.grid.length);
  assert.equal(columns.length, puzzle.grid[0].length);
  assert.equal(isSolved(solution, solution), true);
  assert.equal(isSolved(createEmptyBoard(puzzle.grid.length), solution), false);
  assert.equal(countLayerSolutions(puzzle, 2), 1, `${puzzle.name} must have a unique solution`);
}

const boards = PUZZLES.map((puzzle) => createEmptyBoard(puzzle.grid.length));
boards[2] = getLayerSolution(PUZZLES[2]);
const completed = getCompletedLayerEntries(PUZZLES, boards);
assert.deepEqual(completed.map(({ index }) => index), [2]);

const validSavedBoards = PUZZLES.map((puzzle) => createEmptyBoard(puzzle.grid.length));
assert.equal(isValidSavedBoards(validSavedBoards, PUZZLES), true);
validSavedBoards[0][0][0] = 9;
assert.equal(isValidSavedBoards(validSavedBoards, PUZZLES), false);

const firstSolution = getLayerSolution(PUZZLES[0]);
const firstBoard = createEmptyBoard(PUZZLES[0].grid.length);
assert.deepEqual(findFirstMissingFilledCell(firstBoard, firstSolution), [0, 2]);
assert.equal(findFirstMissingFilledCell(firstSolution, firstSolution), null);

console.log("nonogram rules ok");
