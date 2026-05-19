export function createEmptyBoard(size) {
  return Array.from({ length: size }, () => Array(size).fill(0));
}

export function cloneBoard(board) {
  return board.map((row) => [...row]);
}

export function gridToMatrix(grid) {
  return grid.map((row) => row.split("").map(Number));
}

export function getColumns(matrix) {
  const size = matrix[0]?.length ?? 0;
  return Array.from({ length: size }, (_, col) => matrix.map((row) => row[col]));
}

export function getClues(lines) {
  return lines.map((line) => {
    const runs = [];
    let count = 0;

    for (const cell of line) {
      if (cell) count += 1;
      if (!cell && count) {
        runs.push(count);
        count = 0;
      }
    }

    if (count) runs.push(count);
    return runs.length ? runs : [0];
  });
}

export function lineMatchesClue(line, clue) {
  const [actual] = getClues([line]);
  return actual.length === clue.length && actual.every((value, index) => value === clue[index]);
}

export function isSolved(board, solution) {
  return board.every((row, y) =>
    row.every((cell, x) => (solution[y][x] ? cell === 1 : cell !== 1)),
  );
}

export function getLayerSolution(layer) {
  return gridToMatrix(layer.grid);
}

export function getLayerClues(layer) {
  const solution = getLayerSolution(layer);
  return {
    rows: getClues(solution),
    columns: getClues(getColumns(solution)),
    solution,
  };
}

export function getCompletedLayerEntries(puzzles, boards) {
  return puzzles
    .map((layer, index) => ({ layer, index }))
    .filter(({ layer, index }) => isSolved(boards[index], getLayerSolution(layer)));
}

export function findFirstMissingFilledCell(board, solution) {
  for (let y = 0; y < solution.length; y += 1) {
    for (let x = 0; x < solution[y].length; x += 1) {
      if (solution[y][x] && board[y][x] !== 1) return [y, x];
    }
  }
  return null;
}

function generateLineCandidates(length, clue) {
  const candidates = [];
  const total = 2 ** length;

  for (let mask = 0; mask < total; mask += 1) {
    const line = Array.from({ length }, (_, index) => (mask & (1 << index) ? 1 : 0));
    if (lineMatchesClue(line, clue)) candidates.push(line);
  }

  return candidates;
}

export function countSolutionsFromClues(rowClues, columnClues, limit = 2) {
  const size = columnClues.length;
  const rowCandidates = rowClues.map((clue) => generateLineCandidates(size, clue));
  const board = [];
  let count = 0;

  function columnPrefixIsPossible(colIndex, depth) {
    const prefix = board.slice(0, depth).map((row) => row[colIndex]);
    return generateLineCandidates(rowClues.length, columnClues[colIndex]).some((candidate) =>
      prefix.every((cell, index) => candidate[index] === cell),
    );
  }

  function search(rowIndex) {
    if (count >= limit) return;
    if (rowIndex === rowClues.length) {
      const valid = columnClues.every((clue, colIndex) =>
        lineMatchesClue(board.map((row) => row[colIndex]), clue),
      );
      if (valid) count += 1;
      return;
    }

    for (const candidate of rowCandidates[rowIndex]) {
      board[rowIndex] = candidate;
      const possible = columnClues.every((_, colIndex) => columnPrefixIsPossible(colIndex, rowIndex + 1));
      if (possible) search(rowIndex + 1);
      if (count >= limit) return;
    }
  }

  search(0);
  return count;
}

export function countLayerSolutions(layer, limit = 2) {
  const { rows, columns } = getLayerClues(layer);
  return countSolutionsFromClues(rows, columns, limit);
}
