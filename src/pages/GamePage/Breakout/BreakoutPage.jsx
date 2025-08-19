import { useEffect, useRef, useState } from "react";
import "./BreakoutPage.css";

export default function BreakoutPage() {
  const canvasRef = useRef(null);
  const reqRef = useRef(null);
  const keys = useRef({});
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);

  const world = useRef({ W: 600, H: 400 });
  const paddle = useRef({ x: 260, y: 360, w: 80, h: 12, speed: 6 });
  const ball = useRef({ x: 300, y: 200, vx: 4, vy: -4, r: 8, alive: true });
  const bricks = useRef([]);

  useEffect(() => {
    const cvs = canvasRef.current;
    const ctx = cvs.getContext("2d");
    cvs.width = world.current.W; cvs.height = world.current.H;

    const onKeyDown = e => keys.current[e.code] = true;
    const onKeyUp = e => keys.current[e.code] = false;
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);

    function createBricks() {
      const rows = 5, cols = 10, bw = 52, bh = 18, gap = 4, offsetX = 10, offsetY = 40;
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

      // update paddle
      const p = paddle.current;
      const { W, H } = world.current;
      if (keys.current["ArrowLeft"]) p.x -= p.speed;
      if (keys.current["ArrowRight"]) p.x += p.speed;
      p.x = Math.max(0, Math.min(W - p.w, p.x));

      // update ball
      const b = ball.current;
      b.x += b.vx; b.y += b.vy;
      if (b.x - b.r < 0 || b.x + b.r > W) b.vx *= -1;
      if (b.y - b.r < 0) b.vy *= -1;
      if (b.y - b.r > H) b.alive = false;

      // collide paddle
      if (b.x > p.x && b.x < p.x + p.w && b.y + b.r > p.y && b.y - b.r < p.y + p.h) {
        b.vy = -Math.abs(b.vy);
        const hitPos = (b.x - (p.x + p.w/2)) / (p.w/2);
        b.vx = hitPos * 5;
      }

      // collide bricks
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
    createBricks();
    setScore(0); setOver(false);
    ball.current = { x: 300, y: 200, vx: 4, vy: -4, r: 8, alive: true };
    paddle.current = { x: 260, y: 360, w: 80, h: 12, speed: 6 };
    reqRef.current = requestAnimationFrame(loop);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      reqRef.current && cancelAnimationFrame(reqRef.current);
    };
  }, []);

  return (
    <div className="game-wrapper">
      <div className="hud">
        <div className="title">브레이크아웃</div>
        <div className="score">점수: {score}</div>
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
      <div className="help">← → 패들 이동</div>
    </div>
  );
}
