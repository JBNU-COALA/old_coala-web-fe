import { useEffect, useRef, useState } from "react";
import "./Game2048Page.css";

const SIZE = 4;

export default function Game2048Page() {
  const canvasRef = useRef(null);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const grid = useRef(Array.from({length: SIZE}, () => Array(SIZE).fill(0)));

  // 난이도: 시작 타일 수 / 4가 아닌 5x5 모드 등도 가능
  const difficulty = useRef({ startTiles: 2 });

  // 모바일: 스와이프로 이동
  const touch = useRef({ startX: 0, startY: 0, active: false });

  const addTile = () => {
    const empty = [];
    for (let r=0;r<SIZE;r++) for (let c=0;c<SIZE;c++) if (!grid.current[r][c]) empty.push([r,c]);
    if (!empty.length) return;
    const [r,c] = empty[Math.floor(Math.random()*empty.length)];
    grid.current[r][c] = Math.random() < 0.9 ? 2 : 4;
  };
  const canMove = () => {
    for (let r=0;r<SIZE;r++) for (let c=0;c<SIZE;c++) if (!grid.current[r][c]) return true;
    for (let r=0;r<SIZE;r++) for (let c=0;c<SIZE-1;c++) if (grid.current[r][c] === grid.current[r][c+1]) return true;
    for (let r=0;r<SIZE-1;r++) for (let c=0;c<SIZE;c++) if (grid.current[r][c] === grid.current[r+1][c]) return true;
    return false;
  };

  const moveLeft = () => {
    let moved = false; let gainedAll = 0;
    for (let r=0;r<SIZE;r++) {
      const row = grid.current[r];
      const merged = row.filter(v => v);
      for (let i=0;i<merged.length-1;i++) {
        if (merged[i] === merged[i+1]) { merged[i]*=2; gainedAll += merged[i]; merged[i+1]=0; i++; }
      }
      const newRow = merged.filter(v => v);
      const padded = [...newRow, ...Array(SIZE - newRow.length).fill(0)];
      if (padded.join(",") !== row.join(",")) moved = true;
      grid.current[r] = padded;
    }
    if (gainedAll) setScore(s => s + gainedAll);
    return moved;
  };
  const moveRight = () => {
    for (let r=0;r<SIZE;r++) grid.current[r].reverse();
    const moved = moveLeft();
    for (let r=0;r<SIZE;r++) grid.current[r].reverse();
    return moved;
  };
  const moveUp = () => {
    grid.current = grid.current[0].map((_, c) => grid.current.map(row => row[c]));
    const moved = moveLeft();
    grid.current = grid.current.map((_, c) => grid.current.map(row => row[c]));
    return moved;
  };
  const moveDown = () => {
    grid.current = grid.current.map((_, c) => grid.current.map(row => row[c]).reverse());
    const moved = moveLeft();
    grid.current = grid.current.map((_, c) => grid.current.map(row => row[c]).reverse());
    return moved;
  };

  useEffect(() => {
    const cvs = canvasRef.current;
    const ctx = cvs.getContext("2d");
    const size = 400; cvs.width = size; cvs.height = size;

    const draw = () => {
      ctx.fillStyle = "#bbada0"; ctx.fillRect(0,0,size,size);
      const cell = size / SIZE;
      for (let r=0;r<SIZE;r++) {
        for (let c=0;c<SIZE;c++) {
          const v = grid.current[r][c];
          ctx.fillStyle = v ? "#edc22e" : "#cdc1b4";
          ctx.fillRect(c*cell+5, r*cell+5, cell-10, cell-10);
          if (v) {
            ctx.fillStyle = "#776e65";
            ctx.font = "bold 24px Arial";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(v, c*cell + cell/2, r*cell + cell/2);
          }
        }
      }
    };

    const onKey = (e) => {
      if (over) return;
      let moved = false;
      if (e.code === "ArrowLeft") moved = moveLeft();
      else if (e.code === "ArrowRight") moved = moveRight();
      else if (e.code === "ArrowUp") moved = moveUp();
      else if (e.code === "ArrowDown") moved = moveDown();

      if (moved) {
        addTile();
        draw();
        if (!canMove()) setOver(true);
      }
    };
    document.addEventListener("keydown", onKey);

    // 터치 스와이프
    const onTouchStart = (e) => {
      touch.current.active = true;
      touch.current.startX = e.touches[0].clientX;
      touch.current.startY = e.touches.clientY;
    };
    const onTouchEnd = (e) => {
      if (!touch.current.active) return;
      touch.current.active = false;
      const endX = e.changedTouches.clientX;
      const endY = e.changedTouches.clientY;
      const dx = endX - touch.current.startX;
      const dy = endY - touch.current.startY;
      let moved = false;
      if (Math.abs(dx) > Math.abs(dy)) {
        moved = dx > 0 ? moveRight() : moveLeft();
      } else {
        moved = dy > 0 ? moveDown() : moveUp();
      }
      if (moved) {
        addTile(); draw();
        if (!canMove()) setOver(true);
      }
    };
    cvs.addEventListener("touchstart", onTouchStart, { passive: true });
    cvs.addEventListener("touchend", onTouchEnd, { passive: true });

    // init
    grid.current = Array.from({length: SIZE}, () => Array(SIZE).fill(0));
    setScore(0); setOver(false);
    for (let i=0;i<difficulty.current.startTiles;i++) addTile();
    draw();

    return () => {
      document.removeEventListener("keydown", onKey);
      cvs.removeEventListener("touchstart", onTouchStart);
      cvs.removeEventListener("touchend", onTouchEnd);
    };
  }, [over]);

  // 난이도 버튼
  const easy = () => { difficulty.current.startTiles = 3; };
  const normal = () => { difficulty.current.startTiles = 2; };
  const hard = () => { difficulty.current.startTiles = 1; };

  return (
    <div className="game-wrapper">
      <div className="hud">
        <div className="title">2048</div>
        <div className="score">점수: {score}</div>
      </div>
      <div style={{ display:"flex", gap:8, marginBottom:10 }}>
        <button className="restart-btn" onClick={easy}>쉬움</button>
        <button className="restart-btn" onClick={normal}>보통</button>
        <button className="restart-btn" onClick={hard}>어려움</button>
      </div>
      <div className="canvas-container g2048-canvas">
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
      <div className="help">← → ↑ ↓ 또는 화면 스와이프</div>
    </div>
  );
}
