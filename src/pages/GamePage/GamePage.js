import React, { useEffect, useRef, useState } from "react";
import "./GamePage.css";

const COIN_RESPAWN_TIME = 300; // 프레임 단위 (≈5초 @60fps)

function GamePage() {
  const canvasRef = useRef(null);
  const requestRef = useRef(null);
  const keysRef = useRef({});
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  // 월드/오브젝트를 참조로 보관
  const worldRef = useRef({
    WIDTH: 800,
    HEIGHT: 450,
    GRAVITY: 0.6,
    MOVE_ACCEL: 0.6,
    FRICTION: 0.85,
    JUMP_VELOCITY: -12,
    MAX_X_SPEED: 6,
  });
  const playerRef = useRef(null);
  const platformsRef = useRef([]);
  const enemiesRef = useRef([]);
  const coinsRef = useRef([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const {
      WIDTH,
      HEIGHT,
      GRAVITY,
      MOVE_ACCEL,
      FRICTION,
      JUMP_VELOCITY,
      MAX_X_SPEED,
    } = worldRef.current;

    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    // 플레이어
    const player = {
      x: 80,
      y: 0,
      w: 32,
      h: 40,
      vx: 0,
      vy: 0,
      onGround: false,
      alive: true,
    };
    playerRef.current = player;

    // 플랫폼들
    const platforms = [
      { x: 0, y: HEIGHT - 40, w: WIDTH, h: 40 }, // 바닥
      { x: 120, y: HEIGHT - 120, w: 120, h: 20 },
      { x: 300, y: HEIGHT - 180, w: 140, h: 20 },
      { x: 520, y: HEIGHT - 240, w: 120, h: 20 },
      { x: 680, y: HEIGHT - 120, w: 80, h: 20 },
    ];
    platformsRef.current = platforms;

    // 적들
    const enemies = [
      { x: 200, y: HEIGHT - 60, w: 30, h: 30, vx: 1.2, patrolMin: 160, patrolMax: 280, alive: true },
      { x: 540, y: HEIGHT - 270, w: 30, h: 30, vx: 1.0, patrolMin: 520, patrolMax: 640, alive: true },
    ];
    enemiesRef.current = enemies;

    // 코인들(HEIGHT를 여기서 사용)
    const coins = [
      { x: 150, y: HEIGHT - 160, r: 8, collected: false, respawnTimer: 0 },
      { x: 330, y: HEIGHT - 220, r: 8, collected: false, respawnTimer: 0 },
      { x: 560, y: HEIGHT - 280, r: 8, collected: false, respawnTimer: 0 },
      { x: 700, y: HEIGHT - 140, r: 8, collected: false, respawnTimer: 0 },
    ];
    coinsRef.current = coins;

    // 키 입력
    const onKeyDown = (e) => {
      keysRef.current[e.code] = true;
      if (e.code === "Space" || e.code === "ArrowUp") e.preventDefault();
    };
    const onKeyUp = (e) => {
      keysRef.current[e.code] = false;
    };
    document.addEventListener("keydown", onKeyDown, { passive: false });
    document.addEventListener("keyup", onKeyUp);

    // 유틸
    const rectIntersect = (a, b) =>
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.h + a.y > b.y;

    const circleRectIntersect = (c, r) => {
      const closestX = Math.max(r.x, Math.min(c.x, r.x + r.w));
      const closestY = Math.max(r.y, Math.min(c.y, r.y + r.h));
      const dx = c.x - closestX;
      const dy = c.y - closestY;
      return dx * dx + dy * dy <= c.r * c.r;
    };

    function updatePlayer() {
      const keys = keysRef.current;
      const p = playerRef.current;

      // 좌우 입력/마찰
      if (keys["ArrowLeft"]) {
        p.vx -= MOVE_ACCEL;
      } else if (keys["ArrowRight"]) {
        p.vx += MOVE_ACCEL;
      } else {
        p.vx *= FRICTION;
      }

      // 속도 제한
      if (p.vx > MAX_X_SPEED) p.vx = MAX_X_SPEED;
      if (p.vx < -MAX_X_SPEED) p.vx = -MAX_X_SPEED;

      // 점프
      const wantJump = keys["Space"] || keys["ArrowUp"];
      if (wantJump && p.onGround) {
        p.vy = JUMP_VELOCITY;
        p.onGround = false;
      }

      // 중력
      p.vy += GRAVITY;

      // 이동
      p.x += p.vx;
      p.y += p.vy;

      // 월드 경계
      if (p.x < 0) p.x = 0;
      if (p.x + p.w > WIDTH) p.x = WIDTH - p.w;
      if (p.y > HEIGHT) {
        // 낙사
        p.alive = false;
      }

      // 플랫폼 충돌
      p.onGround = false;
      for (const pl of platformsRef.current) {
        if (rectIntersect(p, pl)) {
          const prevBottom = p.y - p.vy + p.h;
          const prevTop = p.y - p.vy;
          const prevRight = p.x - p.vx + p.w;
          const prevLeft = p.x - p.vx;

          if (prevBottom <= pl.y && p.vy >= 0) {
            // 위에서 착지
            p.y = pl.y - p.h;
            p.vy = 0;
            p.onGround = true;
          } else if (prevTop >= pl.y + pl.h && p.vy < 0) {
            // 아래에서 머리 부딪힘
            p.y = pl.y + pl.h;
            p.vy = 0.1;
          } else if (prevRight <= pl.x && p.vx > 0) {
            // 좌측 충돌
            p.x = pl.x - p.w;
            p.vx = 0;
          } else if (prevLeft >= pl.x + pl.w && p.vx < 0) {
            // 우측 충돌 (오타 수정: pl.h → pl.w)
            p.x = pl.x + pl.w;
            p.vx = 0;
          }
        }
      }

      // 적과 상호작용
      for (const e of enemiesRef.current) {
        if (!e.alive) continue;
        if (rectIntersect(p, e)) {
          const prevBottom = p.y - p.vy + p.h;
          if (prevBottom <= e.y && p.vy >= 0) {
            e.alive = false;
            p.vy = -8; // 밟고 튕김
            setScore((s) => s + 50);
          } else {
            p.alive = false;
          }
        }
      }

      // 코인 수집 및 리젠
      for (const c of coinsRef.current) {
        if (!c.collected) {
          const circle = { x: c.x, y: c.y, r: c.r };
          const rect = { x: p.x, y: p.y, w: p.w, h: p.h };
          if (circleRectIntersect(circle, rect)) {
            c.collected = true;
            c.respawnTimer = COIN_RESPAWN_TIME;
            setScore((s) => s + 10);
          }
        } else if (c.respawnTimer > 0) {
          c.respawnTimer--;
          if (c.respawnTimer <= 0) c.collected = false;
        }
      }
    }

    function updateEnemies() {
      for (const e of enemiesRef.current) {
        if (!e.alive) continue;
        e.x += e.vx;
        if (e.x < e.patrolMin) {
          e.x = e.patrolMin;
          e.vx *= -1;
        } else if (e.x + e.w > e.patrolMax) {
          e.x = e.patrolMax - e.w;
          e.vx *= -1;
        }

        // 간단 중력 + 플랫폼 위 정지
        e.y += GRAVITY;
        for (const pl of platformsRef.current) {
          if (
            e.x < pl.x + pl.w &&
            e.x + e.w > pl.x &&
            e.y + e.h > pl.y &&
            e.y + e.h <= pl.y + 10
          ) {
            e.y = pl.y - e.h;
            break;
          }
        }
      }
    }

    function draw() {
      ctx.fillStyle = "#87CEEB";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // 구름
      ctx.fillStyle = "#b9ecff";
      ctx.beginPath();
      ctx.arc(120, 80, 30, 0, Math.PI * 2);
      ctx.arc(150, 80, 25, 0, Math.PI * 2);
      ctx.arc(135, 65, 20, 0, Math.PI * 2);
      ctx.fill();

      // 플랫폼
      for (const p of platformsRef.current) {
        ctx.fillStyle = "#8B4513";
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = "#2ecc71";
        ctx.fillRect(p.x, p.y, p.w, 6);
      }

      // 코인
      for (const c of coinsRef.current) {
        if (c.collected) continue;
        ctx.fillStyle = "#FFD700";
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#b58900";
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r - 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 적
      for (const e of enemiesRef.current) {
        if (!e.alive) continue;
        ctx.fillStyle = "#c0392b";
        ctx.fillRect(e.x, e.y, e.w, e.h);
        ctx.fillStyle = "#fff";
        ctx.fillRect(e.x + 6, e.y + 6, 6, 6);
        ctx.fillRect(e.x + e.w - 12, e.y + 6, 6, 6);
      }

      // 플레이어
      const p = playerRef.current;
      ctx.fillStyle = "#e67e22";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = "#e74c3c";
      ctx.fillRect(p.x, p.y - 8, p.w, 10);
    }

    function loop() {
      const p = playerRef.current;
      if (!p.alive) {
        setGameOver(true);
        if (requestRef.current) {
          cancelAnimationFrame(requestRef.current);
          requestRef.current = null;
        }
        return;
      }

      updatePlayer();
      updateEnemies();
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      draw();

      requestRef.current = requestAnimationFrame(loop);
    }

    function resetState() {
      const p = playerRef.current;
      const enemies = enemiesRef.current;
      const coins = coinsRef.current;

      p.x = 80;
      p.y = 0;
      p.vx = 0;
      p.vy = 0;
      p.onGround = false;
      p.alive = true;

      enemies.forEach((e) => (e.alive = true));
      coins.forEach((c) => {
        c.collected = false;
        c.respawnTimer = 0;
      });

      setScore(0);
      setGameOver(false);
    }

    function start() {
      resetState();
      if (!requestRef.current) {
        requestRef.current = requestAnimationFrame(loop);
      }
    }

    start();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  const handleRestart = () => {
    // 상태/객체 리셋 후 루프 재시작
    const canvas = canvasRef.current;
    if (!canvas) return;
    setGameOver(false);
    // 다음 프레임에 루프 재개
    // requestRef는 effect 내부에서만 세팅했으므로 여기선 페이지 리로드를 사용하거나,
    // 간단히 전체 리프레시:
    window.location.reload();
  };

  return (
    <div className="game-wrapper">
      <div className="hud">
        <div className="title">슈퍼마리오 느낌 게임</div>
        <div className="score">점수: {score}</div>
      </div>

      <div className="canvas-container">
        <canvas ref={canvasRef} />
        {gameOver && (
          <div className="overlay">
            <div className="overlay-card">
              <div className="overlay-title">게임 오버</div>
              <div className="overlay-score">최종 점수: {score}</div>
              <button className="restart-btn" onClick={handleRestart}>
                다시 시작
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="help">
        - 이동: ← → / 점프: Space 또는 ↑
      </div>
    </div>
  );
}

export default GamePage;
