import { useEffect, useRef, useState } from "react";
import "./BreakoutPage.css";

export default function BreakoutPage() {
  const canvasRef = useRef(null);
  const reqRef = useRef(null);
  const keys = useRef({});
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);

  // 난이도 파라미터
  const difficulty = useRef({ paddle: 80, ballSpeed: 4, rows: 5, cols: 10 });

  const world = useRef({ W: 600, H: 400 });
  const paddle = useRef({ x: 260, y: 360, w: 80, h: 12, speed: 6 });
  const ball = useRef({ x: 300, y: 200, vx: 4, vy: -4, r: 8, alive: true });
  const bricks = useRef([]);

  // 모바일 터치: 좌우 드래그로 패들 이동
  const touch = useRef({ active: false, startX: 0 });

  useEffect(() => {
    const cvs = canvasRef.current;
    const ctx = cvs.getContext("2d");
    cvs.width = world.current.W; cvs.height = world.current.H;

    const onKeyDown = e => keys.current[e.code] = true;
    const onKeyUp = e => keys.current[e.code] = false;
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);

    // 터치 입력
    const onTouchStart = (e) => {
      touch.current.active = true;
      touch.current.startX = e.touches[0].clientX;
    };
    const onTouchMove = (e) => {
      if (!touch.current.active) return;
      const dx = e.touches.clientX - touch.current.startX;
      paddle.current.x += dx * 0.5; // 감도
      touch.current.startX = e.touches.clientX;
    };
    const onTouchEnd = () => { touch.current.active = false; };
    cvs.addEventListener("touchstart", onTouchStart, { passive: true });
    cvs.addEventListener("touchmove", onTouchMove, { passive: true });
    cvs.addEventListener("touchend", onTouchEnd);

    function createBricks() {
      const { rows, cols } = difficulty.current;
      const bw = 52, bh = 18, gap = 4, offsetX = 10, offsetY = 40;
      bricks.current = [];
      for (let r=0;r<rows;r++){
        for (let c=0;c<cols;c++){
          bricks.current.push({ x: offsetX + c * (bw+gap), y: offsetY + r * (bh+gap), w: bw, h: bh, alive: true });
        }
      }
    }

    function loop() {
      if (!ball.current.alive) {
        setOver(true);
        cancelAnimationFrame(reqRef.current);
        reqRef.current = null;
        return;
      }

      const p = paddle.current;
      const { W, H } = world.current;

      // 난이도에 따른 패들/볼 속도 반영
      p.w = difficulty.current.paddle;
      const baseSpeed = difficulty.current.ballSpeed;

      // input
      if (keys.current["ArrowLeft"]) p.x -= p.speed;
      if (keys.current["ArrowRight"]) p.x += p.speed;
      p.x = Math.max(0, Math.min(W - p.w, p.x));

      // ball
      const b = ball.current;
      const speedScale = Math.max(1, 0.8 + score / 200); // 점수에 따른 난이도 상승
      b.x += Math.sign(b.vx) * baseSpeed * speedScale;
      b.y += Math.sign(b.vy) * baseSpeed * speedScale;

      if (b.x - b.r < 0 || b.x + b.r > W) b.vx *= -1;
      if (b.y - b.r < 0) b.vy *= -1;
      if (b.y - b.r > H) b.alive = false;

      // paddle collision
      if (b.x > p.x && b.x < p.x + p.w && b.y + b.r > p.y && b.y - b.r < p.y + p.h) {
        b.vy = -Math.abs(b.vy);
        const hitPos = (b.x - (p.x + p.w/2)) / (p.w/2);
        b.vx = hitPos >= 0 ? Math.abs(b.vx) : -Math.abs(b.vx);
      }

      // bricks collision
      for (const br of bricks.current) {
        if (!br.alive) continue;
        if (b.x + b.r > br.x && b.x - b.r < br.x + br.w && b.y + b.r > br.y && b.y - b.r < br.y + br.h) {
          br.alive = false;
          setScore(s => s + 10);
          b.vy *= -1;
          break;
        }
      }

      // draw
      ctx.fillStyle = "#111"; ctx.fillRect(0,0,W,H);
      ctx.fillStyle = "#3498db"; ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = "#e67e22"; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI*2); ctx.fill();
      bricks.current.forEach(br => {
        if (!br.alive) return;
        ctx.fillStyle = "#2ecc71";
        ctx.fillRect(br.x, br.y, br.w, br.h);
      });

      reqRef.current = requestAnimationFrame(loop);
    }

    // init
    setScore(0); setOver(false);
    ball.current = { x: 300, y: 200, vx: 4, vy: -4, r: 8, alive: true };
    paddle.current = { x: 260, y: 360, w: difficulty.current.paddle, h: 12, speed: 6 };
    createBricks();
    reqRef.current = requestAnimationFrame(loop);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      cvs.removeEventListener("touchstart", onTouchStart);
      cvs.removeEventListener("touchmove", onTouchMove);
      cvs.removeEventListener("touchend", onTouchEnd);
      reqRef.current && cancelAnimationFrame(reqRef.current);
    };
  }, []);

  // 난이도 버튼
  const easy = () => difficulty.current = { paddle: 110, ballSpeed: 3, rows: 4, cols: 8 };
  const normal = () => difficulty.current = { paddle: 80, ballSpeed: 4, rows: 5, cols: 10 };
  const hard = () => difficulty.current = { paddle: 60, ballSpeed: 5, rows: 6, cols: 12 };

  return (
    <div className="game-wrapper">
      <div className="hud">
        <div className="title">브레이크아웃</div>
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
      <div className="help">← → 패들 이동, 드래그로도 이동 가능</div>
    </div>
  );
}
