import React, { useEffect, useRef, useState } from "react";
import "./GamePage.css";

const COIN_RESPAWN_TIME = 300; // 프레임 단위 (대략 5초 @ 60fps)
const coins = [
  { x: 150, y: HEIGHT - 160, r: 8, collected: false, respawnTimer: 0 },
  { x: 330, y: HEIGHT - 220, r: 8, collected: false, respawnTimer: 0 },
  { x: 560, y: HEIGHT - 280, r: 8, collected: false, respawnTimer: 0 },
  { x: 700, y: HEIGHT - 140, r: 8, collected: false, respawnTimer: 0 },
];

function GamePage() {
  const canvasRef = useRef(null);
  const requestRef = useRef(null);
  const keysRef = useRef({});
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    // 월드 설정
    const WIDTH = 800;
    const HEIGHT = 450;
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    // 물리 상수
    const GRAVITY = 0.6;
    const MOVE_ACCEL = 0.6;
    const FRICTION = 0.85;
    const JUMP_VELOCITY = -12;
    const MAX_X_SPEED = 6;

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

    // 간단한 타일형 플랫폼들(바닥 포함)
    // x, y, w, h
    const platforms = [
      { x: 0, y: HEIGHT - 40, w: WIDTH, h: 40 },            // 바닥
      { x: 120, y: HEIGHT - 120, w: 120, h: 20 },
      { x: 300, y: HEIGHT - 180, w: 140, h: 20 },
      { x: 520, y: HEIGHT - 240, w: 120, h: 20 },
      { x: 680, y: HEIGHT - 120, w: 80, h: 20 },
    ];

    // 적(좌우 이동하는 굼바 느낌)
    // x, y, w, h, vx, patrolMin, patrolMax, alive
    const enemies = [
      { x: 200, y: HEIGHT - 60, w: 30, h: 30, vx: 1.2, patrolMin: 160, patrolMax: 280, alive: true },
      { x: 540, y: HEIGHT - 270, w: 30, h: 30, vx: 1.0, patrolMin: 520, patrolMax: 640, alive: true },
    ];

    // 코인(수집 시 점수 10)
    const coins = [
      { x: 150, y: HEIGHT - 160, r: 8, collected: false },
      { x: 330, y: HEIGHT - 220, r: 8, collected: false },
      { x: 560, y: HEIGHT - 280, r: 8, collected: false },
      { x: 700, y: HEIGHT - 140, r: 8, collected: false },
    ];

    // 키 입력
    const onKeyDown = (e) => {
      keysRef.current[e.code] = true;
      // 스페이스 스크롤 방지
      if (e.code === "Space" || e.code === "ArrowUp") e.preventDefault();
    };
    const onKeyUp = (e) => {
      keysRef.current[e.code] = false;
    };

    document.addEventListener("keydown", onKeyDown, { passive: false });
    document.addEventListener("keyup", onKeyUp);

    // AABB 충돌 체크
    const rectIntersect = (a, b) =>
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.h + a.y > b.y;

    // 원-사각형 충돌(코인 수집용)
    const circleRectIntersect = (c, r) => {
      const closestX = Math.max(r.x, Math.min(c.x, r.x + r.w));
      const closestY = Math.max(r.y, Math.min(c.y, r.y + r.h));
      const dx = c.x - closestX;
      const dy = c.y - closestY;
      return dx * dx + dy * dy <= c.r * c.r;
    };

    // 플레이어 이동/물리 업데이트
    function updatePlayer() {
      const keys = keysRef.current;

      // 좌우 입력
      if (keys["ArrowLeft"]) {
        player.vx -= MOVE_ACCEL;
      } else if (keys["ArrowRight"]) {
        player.vx += MOVE_ACCEL;
      } else {
        // 마찰
        player.vx *= FRICTION;
      }

      // 속도 제한
      if (player.vx > MAX_X_SPEED) player.vx = MAX_X_SPEED;
      if (player.vx < -MAX_X_SPEED) player.vx = -MAX_X_SPEED;

      // 점프
      const wantJump = keys["Space"] || keys["ArrowUp"];
      if (wantJump && player.onGround) {
        player.vy = JUMP_VELOCITY;
        player.onGround = false;
      }

      // 중력
      player.vy += GRAVITY;

      // 이동
      player.x += player.vx;
      player.y += player.vy;

      // 월드 경계
      if (player.x < 0) player.x = 0;
      if (player.x + player.w > WIDTH) player.x = WIDTH - player.w;
      if (player.y > HEIGHT) {
        // 낙사
        player.alive = false;
      }

      // 플랫폼 충돌 처리
      player.onGround = false;
      for (const p of platforms) {
        if (rectIntersect(player, p)) {
          // 이전 프레임 위치로부터 축별로 해결
          const prevBottom = player.y - player.vy + player.h;
          const prevTop = player.y - player.vy;
          const prevRight = player.x - player.vx + player.w;
          const prevLeft = player.x - player.vx;

          // 상단에서 착지
          if (prevBottom <= p.y && player.vy >= 0) {
            player.y = p.y - player.h;
            player.vy = 0;
            player.onGround = true;
          }
          // 하단에 머리 부딪힘
          else if (prevTop >= p.y + p.h && player.vy < 0) {
            player.y = p.y + p.h;
            player.vy = 0.1; // 약간 튕김
          }
          // 좌측 충돌
          else if (prevRight <= p.x && player.vx > 0) {
            player.x = p.x - player.w;
            player.vx = 0;
          }
          // 우측 충돌
          else if (prevLeft >= p.x + p.h && player.vx < 0) {
            player.x = p.x + p.w;
            player.vx = 0;
          }
        }
      }

      // 적과 상호작용
      for (const e of enemies) {
        if (!e.alive) continue;
        if (rectIntersect(player, e)) {
          // 위에서 밟으면 적 처치
          const prevBottom = player.y - player.vy + player.h;
          if (prevBottom <= e.y && player.vy >= 0) {
            e.alive = false;
            player.vy = -8; // 밟고 튕김
            setScore((s) => s + 50);
          } else {
            // 옆/아래 충돌 -> 플레이어 사망
            player.alive = false;
          }
        }
      }

      // 코인 수집
      for (const c of coins) {
            if (!c.collected) {
                const circle = { x: c.x, y: c.y, r: c.r };
                const rect = { x: player.x, y: player.y, w: player.w, h: player.h };
                if (circleRectIntersect(circle, rect)) {
                c.collected = true;
                c.respawnTimer = COIN_RESPAWN_TIME;
                setScore((s) => s + 10);
                }
            }
        }

        // 코인 갱신 (리젠 처리)
     for (const c of coins) {
            if (c.collected && c.respawnTimer > 0) {
                c.respawnTimer--;
                if (c.respawnTimer <= 0) {
                c.collected = false;
                }
            }
        }
    }

    // 적 AI(좌우 패트롤)
    function updateEnemies() {
      for (const e of enemies) {
        if (!e.alive) continue;
        e.x += e.vx;
        if (e.x < e.patrolMin) {
          e.x = e.patrolMin;
          e.vx *= -1;
        } else if (e.x + e.w > e.patrolMax) {
          e.x = e.patrolMax - e.w;
          e.vx *= -1;
        }

        // 간단한 중력 & 바닥 붙이기(바닥/플랫폼 위에 놓기)
        // 적은 플랫폼 위 정지 형태로 간단 처리
        e.y += GRAVITY;
        for (const p of platforms) {
          if (
            e.x < p.x + p.w &&
            e.x + e.w > p.x &&
            e.y + e.h > p.y &&
            e.y + e.h <= p.y + 10 // 아래에서만 맞닿도록 간이 처리
          ) {
            e.y = p.y - e.h;
            break;
          }
        }
      }
    }

    // 그리기
    function draw() {
      // 배경
      ctx.fillStyle = "#87CEEB";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // 구름/언덕 느낌(장식)
      ctx.fillStyle = "#b9ecff";
      ctx.beginPath();
      ctx.arc(120, 80, 30, 0, Math.PI * 2);
      ctx.arc(150, 80, 25, 0, Math.PI * 2);
      ctx.arc(135, 65, 20, 0, Math.PI * 2);
      ctx.fill();

      // 플랫폼
      for (const p of platforms) {
        ctx.fillStyle = "#8B4513";
        ctx.fillRect(p.x, p.y, p.w, p.h);
        // 윗면 잔디
        ctx.fillStyle = "#2ecc71";
        ctx.fillRect(p.x, p.y, p.w, 6);
      }

      // 코인
      for (const c of coins) {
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
      for (const e of enemies) {
        if (!e.alive) continue;
        ctx.fillStyle = "#c0392b";
        ctx.fillRect(e.x, e.y, e.w, e.h);
        // 눈
        ctx.fillStyle = "#fff";
        ctx.fillRect(e.x + 6, e.y + 6, 6, 6);
        ctx.fillRect(e.x + e.w - 12, e.y + 6, 6, 6);
      }

      // 플레이어(마리오 느낌 색)
      ctx.fillStyle = "#e67e22";
      ctx.fillRect(player.x, player.y, player.w, player.h);
      // 모자
      ctx.fillStyle = "#e74c3c";
      ctx.fillRect(player.x, player.y - 8, player.w, 10);
    }

    // 게임 루프
    function loop() {
      if (!player.alive) {
        setGameOver(true);
        cancelAnimationFrame(requestRef.current);
        requestRef.current = null;
        return;
      }

      updatePlayer();
      updateEnemies();

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      draw();

      requestRef.current = requestAnimationFrame(loop);
    }

    // 초기화
    function start() {
      setGameOver(false);
      // 플레이어 리셋
      player.x = 80;
      player.y = 0;
      player.vx = 0;
      player.vy = 0;
      player.onGround = false;
      player.alive = true;

      // 적/코인 리셋
      enemies.forEach((e) => (e.alive = true));
      coins.forEach((c) => (c.collected = false));

      // 점수 리셋
      setScore(0);

      // 루프 시작
      if (!requestRef.current) {
        requestRef.current = requestAnimationFrame(loop);
      }
    }

    // 첫 시작
    start();

    // 정리
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  // 재시작 버튼
  const handleRestart = () => {
    // 간단하게 페이지 리렌더 없이 리셋하려면, 상태/루프를 다시 돌려야 합니다.
    // 여기서는 캔버스 이펙트 useEffect가 한 번만 돌도록 설계했기 때문에
    // 가장 간단한 방법은 페이지를 새로고침하거나, 아래와 같이 강제 리로드를 사용합니다.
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
        - 이동: ← →  /  점프: Space 또는 ↑
      </div>
    </div>
  );
}

export default GamePage;
