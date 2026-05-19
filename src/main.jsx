import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Cuboid,
  Eraser,
  HelpCircle,
  Settings,
  Sparkles,
  Undo2,
  X,
} from "lucide-react";
import { VoxelPreview } from "./components/VoxelPreview";
import { useLayerGame } from "./game/useLayerGame";
import { countLayerSolutions, getLayerSolution, isSolved } from "./game/nonogram";
import "./styles.css";

function App() {
  const game = useLayerGame();
  const [activePanel, setActivePanel] = useState(null);
  const [viewMode, setViewMode] = useState("3d");
  const layerSolutionCount = useMemo(() => countLayerSolutions(game.activeLayer, 2), [game.activeLayer]);
  const filledCells = game.board.flat().filter((cell) => cell === 1).length;

  const togglePanel = (panel) => {
    setActivePanel((current) => (current === panel ? null : panel));
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-cubes">
            <span />
            <span />
            <span />
          </div>
          <div>
            <h1>Layer Loom</h1>
            <p>Puzzle · Build · Reveal</p>
          </div>
        </div>
        <div className="layer-nav">
          <button onClick={game.previousLayer} disabled={!game.canGoPrevious} aria-label="Previous layer">
            <ChevronLeft size={24} />
          </button>
          <strong>
            Layer {game.layerIndex + 1} of {game.puzzles.length}
          </strong>
          <button onClick={game.nextLayer} disabled={!game.canGoNext} aria-label="Next layer">
            <ChevronRight size={24} />
          </button>
        </div>
        <div className="top-actions">
          <button className={activePanel === "settings" ? "selected" : ""} onClick={() => togglePanel("settings")}>
            <Settings size={20} />
            Settings
          </button>
          <button className={activePanel === "stats" ? "selected" : ""} onClick={() => togglePanel("stats")}>
            <Sparkles size={20} />
            Stats
          </button>
          <button className={activePanel === "help" ? "selected" : ""} onClick={() => togglePanel("help")}>
            <HelpCircle size={20} />
            Help
          </button>
        </div>
      </header>

      {activePanel && (
        <section className="info-panel">
          <div>
            <h2>{activePanel}</h2>
            {activePanel === "settings" && (
              <p>Auto-save is on. Current mode uses exact-answer checking and keeps the demo solve button visible.</p>
            )}
            {activePanel === "stats" && (
              <p>
                Filled cells: {filledCells}. Layer status: {game.isCurrentLayerSolved ? "complete" : "in progress"}.
                Clue solutions: {layerSolutionCount}.
              </p>
            )}
            {activePanel === "help" && (
              <p>Paint fills a square, Mark places an X, Erase clears it. Each layer has one clue-defined solution.</p>
            )}
          </div>
          <button onClick={() => setActivePanel(null)} aria-label="Close panel">
            <X size={18} />
          </button>
        </section>
      )}

      <section className="workspace">
        <aside className="layers-panel">
          <h2>Layers</h2>
          <div className="layer-list">
            {game.puzzles.map((layer, index) => {
              const done = isSolved(game.boards[index], getLayerSolution(layer));
              return (
                <button
                  className={`layer-row ${index === game.layerIndex ? "active" : ""}`}
                  key={layer.name}
                  onClick={() => game.goToLayer(index)}
                >
                  <span>{index + 1}</span>
                  <i style={{ background: layer.color }} />
                  <small>{layer.name}</small>
                  {done ? <Check size={17} /> : <Cuboid size={16} />}
                </button>
              );
            })}
          </div>
          <div className="progress-block">
            <h2>Progress</h2>
            <div className="progress-track">
              <span style={{ width: `${(game.completedCount / game.puzzles.length) * 100}%` }} />
            </div>
            <b>
              {game.completedCount} / {game.puzzles.length}
            </b>
          </div>
        </aside>

        <section className="puzzle-panel">
          <div className="column-clues">
            <div />
            {game.colClues.map((clue, index) => (
              <div className="clue column" key={index}>
                {clue.map((value, clueIndex) => (
                  <span key={clueIndex}>{value}</span>
                ))}
              </div>
            ))}
          </div>
          <div className="grid-row">
            <div className="row-clues">
              {game.rowClues.map((clue, index) => (
                <div className="clue row" key={index}>
                  {clue.map((value, clueIndex) => (
                    <span key={clueIndex}>{value}</span>
                  ))}
                </div>
              ))}
            </div>
            <div className="nonogram-grid" style={{ "--size": game.size }}>
              {game.board.map((row, y) =>
                row.map((cell, x) => (
                  <button
                    className={`cell ${cell === 1 ? "filled" : ""} ${cell === 2 ? "marked" : ""}`}
                    key={`${y}-${x}`}
                    onClick={() => game.applyCell(y, x)}
                    disabled={game.isCurrentLayerSolved}
                    aria-label={`Row ${y + 1}, column ${x + 1}`}
                  >
                    {cell === 2 && <X size={18} />}
                  </button>
                )),
              )}
            </div>
          </div>
          <div className={`solve-banner ${game.isCurrentLayerSolved ? "show" : ""}`}>
            Layer locked. The model gained one new brick slice.
          </div>
        </section>

        <aside className="model-panel">
          <div className="panel-heading">
            <h2>Model Preview</h2>
            <div className="segmented">
              <button className={viewMode === "3d" ? "selected" : ""} onClick={() => setViewMode("3d")}>
                3D
              </button>
              <button className={viewMode === "slice" ? "selected" : ""} onClick={() => setViewMode("slice")}>
                Slice
              </button>
            </div>
          </div>
          {viewMode === "3d" ? (
            <VoxelPreview
              activeLayer={game.activeLayer}
              activeLayerIndex={game.layerIndex}
              board={game.board}
              completedLayerEntries={game.completedLayerEntries}
            />
          ) : (
            <div className="slice-preview" style={{ "--slice-color": game.activeLayer.color }}>
              {game.board.map((row, y) =>
                row.map((cell, x) => (
                  <span className={`${cell === 1 ? "solid" : ""} ${cell === 2 ? "marked" : ""}`} key={`${y}-${x}`}>
                    {cell === 2 ? "×" : ""}
                  </span>
                )),
              )}
            </div>
          )}
        </aside>
      </section>

      <footer className="toolbar">
        <div className="tool-group">
          <button className={game.tool === "fill" ? "selected" : ""} onClick={() => game.setTool("fill")}>
            <Box size={20} />
            Paint
          </button>
          <button className={game.tool === "mark" ? "selected" : ""} onClick={() => game.setTool("mark")}>
            <X size={20} />
            Mark
          </button>
          <button className={game.tool === "erase" ? "selected" : ""} onClick={() => game.setTool("erase")}>
            <Eraser size={20} />
            Erase
          </button>
        </div>
        <div className="tool-group">
          <button onClick={game.undo} disabled={!game.canUndo}>
            <Undo2 size={20} />
            Undo
          </button>
          <button onClick={game.hint} disabled={!game.canHint}>
            <Sparkles size={20} />
            Hint
          </button>
          <button onClick={game.solveLayer} disabled={game.isCurrentLayerSolved}>
            Solve layer
          </button>
        </div>
        <button className="next-button" onClick={game.nextLayer} disabled={!game.canGoNext}>
          Next Layer <ChevronRight size={22} />
        </button>
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
