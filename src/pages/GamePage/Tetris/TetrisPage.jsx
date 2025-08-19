import { useEffect, useRef, useState } from "react";
import "./TetrisPage.css";

const SHAPES = {
  I: [[1,1,1,1]],
  O: [[1,1],[1,1]],
  T: [[0,1,0],[1,1,1]],
  S: [[0,1,1],[1,1,0]],
  Z: [[1,1,0],[0,1,1]],
  J: [[1,0,0],[1,1,1]],
  L: [[0,0,1],[1,1,1]],
};
const COLORS = ["#e74c3c", "#f1c40f", "#2ecc71", "#3498db", "#9b59b6", "#e67e22", "#1abc9c"];

function randPiece() {
  const keys = Object.keys(SHAPES);
  const k = keys[Math.floor(Math.random()*keys.length)];
  const m = SHAPES[k];
  return { m, x: 3, y: 0, c: COLORS[keys.indexOf(k)] };
}
function rotate(m) {
  const R = m[0].length, C = m.length;
  const out = Array.from({length:R}, () => Array(C).fill(0));
  for (let y=0;y<C;y++) for (let x=0;x<R;x++) out[x][C-1-y] = m[y][x];
  return out;
}

export default function TetrisPage() {
  const canvasRef = useRef(null);
  const reqRef = useRef(null);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);

  // 난이도: 드롭 간격
  const difficulty = useRef({ dropInterval: 550 });

  const w = useRef({ cols: 10, rows: 20, size: 24 });
  const board = useRef(Array.from({length:20}, () => Array(10).fill(null)));
  const cur = useRef(randPiece());

  // 모바일: 좌/우/회전/하강 버튼 간단 제공(캔버스 아래)
  const moveLeft = () => tryMove({ x: cur.current.x - 1 });
  const moveRight = () => tryMove({ x: cur.current.x + 1 });
  const rotateCW = () => tryRotate();
  const softDrop = () => tryMove({ y: cur.current.y + 1 });
  const hardDrop = () => {
    let next = { ...cur.current, y: cur.current.y + 1 };
    while (!collide(next)) {
      cur.current = next;
      next = { ...cur.current, y: cur.current.y + 1 };
    }
  };

  const collide = (piece) => {
    const { cols, rows } = w.current;
    const { m, x, y } = piece;
    for (let py=0; py<m.length; py++) {
      for (let px=0; px<m.length; px++) {
        if (!m[py][px]) continue;
        const nx = x + px, ny = y + py;
        if (nx < 0 || nx >= cols || ny >= rows) return true;
        if (ny >=0 && board.current[ny][nx]) return true;
      }
    }
    return false;
  };
  const tryMove = (delta) => {
    const next = { ...cur.current, ...delta };
    if (!collide(next)) cur.current = next;
  };
  const tryRotate = () => {
    const next = { ...cur.current, m: rotate(cur.current.m) };
    if (!collide(next)) cur.current = next;
  };

  useEffect(() => {
    const cvs = canvasRef.current;
    const ctx = cvs.getContext("2d");
    const { cols, rows, size } = w.current;
    cvs.width = cols * size; cvs.height = rows * size;

    const merge = (piece) => {
      const { m, x, y, c } = piece;
      for (let py=0; py<m.length; py++) {
        for (let px=0; px<m.length; px++) {
          if (!m[py][px]) continue;
          const nx = x + px, ny = y + py;
          if (ny >= 0) board.current[ny][nx] = c;
        }
      }
    };
    const clearLines = () => {
      const before = board.current.length;
      board.current = board.current.filter(row => row.some(v => !v));
      const removed = before - board.current.length;
      while (board.current.length < 20) board.current.unshift(Array(10).fill(null));
      if (removed) setScore(s => s + removed * 100);
    };

    const onKey = (e) => {
      if (over) return;
      if (e.code === "ArrowLeft") moveLeft();
      else if (e.code === "ArrowRight") moveRight();
      else if (e.code === "ArrowUp") rotateCW();
      else if (e.code === "ArrowDown") softDrop();
      else if (e.code === "Space") hardDrop();
    };
    document.addEventListener("keydown", onKey);

    let last=0, drop=0;
    function loop(ts) {
      if (over) return;
      const delta = ts - last; last = ts; drop += delta;
      if (drop > difficulty.current.dropInterval) {
        drop = 0;
        const next = { ...cur.current, y: cur.current.y + 1 };
        if (collide(next)) {
          merge(cur.current);
          clearLines();
          cur.current = randPiece();
          if (collide(cur.current)) setOver(true);
        } else {
          cur.current = next;
        }
      }
      // draw
      ctx.fillStyle = "#111"; ctx.fillRect(0,0,cvs.width,cvs.height);
      // board
      for (let y=0;y<20;y++){
        for (let x=0;x<10;x++){
          const c = board.current[y][x];
          if (!c) continue;
          ctx.fillStyle = c; ctx.fillRect(x*size, y*size, size-1, size-1);
        }
      }
      // piece
      const p = cur.current;
      ctx.fillStyle = p.c;
      for (let py=0; py<p.m.length; py++) {
        for (let px=0; px<p.m[0].length; px++) {
          if (!p.m[py][px]) continue;
          ctx.fillRect((p.x+px)*size, (p.y+py)*size, size-1, size-1);
        }
      }

      reqRef.current = requestAnimationFrame(loop);
    }

    // init
    board.current = Array.from({length:20}, () => Array(10).fill(null));
    cur.current = randPiece();
    setScore(0); setOver(false);
    reqRef.current = requestAnimationFrame(loop);

    return () => {
      document.removeEventListener("keydown", onKey);
      reqRef.current && cancelAnimationFrame(reqRef.current);
    };
  }, [over]);

  // 난이도 버튼
  const easy = () => difficulty.current = { dropInterval: 650 };
  const normal = () => difficulty.current = { dropInterval: 550 };
  const hard = () => difficulty.current = { dropInterval: 420 };

  return (
    <div className="game-wrapper">
      <div className="hud">
        <div className="title">테트리스</div>
        <div className="score">점수: {score}</div>
      </div>
      <div style={{ display:"flex", gap:8, marginBottom:10 }}>
        <button className="restart-btn" onClick={easy}>쉬움</button>
        <button className="restart-btn" onClick={normal}>보통</button>
        <button className="restart-btn" onClick={hard}>어려움</button>
      </div>
      <div className="canvas-container">
        <canvas ref={canvasRef} />
        {over && (
          <div className="overlay">
            <div className="overlay-card">
              <div className="overlay-title">게임 오버</div>
              <div className="overlay-score">최종 점수: {score}</div>
              <button className="restart-btn" onClick={() => window.location.reload()}>다시 시작</button>
            </div>
          </div>
        )}
      </div>

      {/* 모바일 조작 버튼 */}
      <div style={{ display:"flex", gap:8, marginTop:10 }}>
        <button className="restart-btn" onClick={moveLeft}>←</button>
        <button className="restart-btn" onClick={rotateCW}>⟳</button>
        <button className="restart-btn" onClick={moveRight}>→</button>
        <button className="restart-btn" onClick={softDrop}>↓</button>
        <button className="restart-btn" onClick={hardDrop}>⤓</button>
      </div>

      <div className="help">← → 이동, ↑ 회전, ↓ 소프트드랍, Space 하드드랍</div>
    </div>
  );
}
