import { useEffect, useRef, useState } from "react";
import "./FlappyBirdPage.css";

export default function FlappyBirdPage() {
  const canvasRef = useRef(null);
  const reqRef = useRef(null);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const [locked, setLocked] = useState(false);

  // 난이도 파라미터
  const difficulty = useRef({ gap: 140, speed: 2, gravity: 0.4, spawnRate: 100 }); // frame
  const world = useRef({ W: 400, H: 600, jump: -7 });
  const bird = useRef({ x: 100, y: 200, vy: 0, r: 12, alive: true });
  const pipes = useRef([]);

  // 사운드(선택): 짧은 beep 생성
  const audioRef = useRef(null);
  const playBeep = (freq=660, dur=0.08) => {
    try {
      if (!audioRef.current) audioRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioRef.current;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "square";
      o.frequency.setValueAtTime(freq, ctx.currentTime);
      g.gain.setValueAtTime(0.12, ctx.currentTime);
      o.connect(g); g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + dur);
    } catch {}
  };

  // 모바일 터치 입력: 탭으로 점프
  const onTouch = (e) => {
    e.preventDefault();
    if (!bird.current.alive) return;
    bird.current.vy = -7;
    playBeep(880, 0.05);
  };

  useEffect(() => {
    const { W, H } = world.current;
    const cvs = canvasRef.current;
    const ctx = cvs.getContext("2d");
    cvs.width = W; cvs.height = H;

    const onKey = (e) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        if (!bird.current.alive) return;
        bird.current.vy = -7;
        playBeep(880, 0.05);
      }
    };
    document.addEventListener("keydown", onKey, { passive: false });
    cvs.addEventListener("touchstart", onTouch, { passive: false });

    function spawnPipe() {
      const topH = 50 + Math.random() * 300;
      pipes.current.push({ x: W + 30, top: topH, passed: false });
    }

    function onGameOver() {
      if (locked) return;
      setLocked(true);
      setOver(true);
      playBeep(220, 0.2);
    }

    let frame = 0;
    function loop() {
      if (!bird.current.alive) {
        cancelAnimationFrame(reqRef.current);
        reqRef.current = null;
        onGameOver();
        return;
      }
      frame++;

      // update
      const { speed, gravity, spawnRate, gap } = difficulty.current;
      const b = bird.current;
      b.vy += gravity;
      b.y += b.vy;
      if (frame % spawnRate === 0) spawnPipe();

      pipes.current.forEach(p => p.x -= speed);

      // collision
      for (const p of pipes.current) {
        const gapTop = p.top;
        const gapBottom = p.top + gap;
        const hitX = b.x + b.r > p.x && b.x - b.r < p.x + 50;
        const hitY = b.y - b.r < gapTop || b.y + b.r > gapBottom;
        if (hitX && hitY) b.alive = false;
        if (!p.passed && p.x + 50 < b.x - b.r) {
          p.passed = true; setScore(s => s + 1); playBeep(660, 0.05);
        }
      }
      if (b.y - b.r < 0 || b.y + b.r > H) b.alive = false;

      // draw
      ctx.fillStyle = "#87CEEB"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#2ecc71";
      pipes.current.forEach(p => {
        ctx.fillRect(p.x, 0, 50, p.top);
        ctx.fillRect(p.x, p.top + difficulty.current.gap, 50, H - (p.top + difficulty.current.gap));
      });
      ctx.fillStyle = "#f1c40f";
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI*2); ctx.fill();

      reqRef.current = requestAnimationFrame(loop);
    }

    // init
    bird.current = { x: 100, y: 200, vy: 0, r: 12, alive: true };
    pipes.current = [];
    setScore(0); setOver(false); setLocked(false);
    reqRef.current = requestAnimationFrame(loop);

    return () => {
      document.removeEventListener("keydown", onKey);
      cvs.removeEventListener("touchstart", onTouch);
      reqRef.current && cancelAnimationFrame(reqRef.current);
    };
  }, []);

  // 난이도 버튼들(예: 쉬움/보통/어려움)
  const setEasy = () => difficulty.current = { gap: 170, speed: 1.8, gravity: 0.36, spawnRate: 110 };
  const setNormal = () => difficulty.current = { gap: 140, speed: 2.0, gravity: 0.4, spawnRate: 100 };
  const setHard = () => difficulty.current = { gap: 120, speed: 2.4, gravity: 0.45, spawnRate: 90 };

  return (
    <div className="game-wrapper">
      <div className="hud">
        <div className="title">플래피버드</div>
        <div className="score">점수: {score}</div>
      </div>

      <div style={{ display:"flex", gap:8, marginBottom:10 }}>
        <button className="restart-btn" onClick={setEasy}>쉬움</button>
        <button className="restart-btn" onClick={setNormal}>보통</button>
        <button className="restart-btn" onClick={setHard}>어려움</button>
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
      <div className="help">Space/↑ 또는 화면 탭: 점프</div>
    </div>
  );
}
