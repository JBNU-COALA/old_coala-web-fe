import React, { useEffect, useRef } from "react";
import "./GamePage.css";

function GamePage() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    let player = {
      x: canvas.width / 2 - 20,
      y: canvas.height - 60,
      w: 40,
      h: 40,
      speed: 5
    };

    let bullets = [];
    let enemies = [];
    let keys = {};

    const keyDownHandler = (e) => { keys[e.code] = true; };
    const keyUpHandler = (e) => { keys[e.code] = false; };

    document.addEventListener("keydown", keyDownHandler);
    document.addEventListener("keyup", keyUpHandler);

    function drawPlayer() {
      ctx.fillStyle = "lime";
      ctx.fillRect(player.x, player.y, player.w, player.h);
    }

    function drawBullets() {
      ctx.fillStyle = "yellow";
      bullets.forEach(b => ctx.fillRect(b.x, b.y, b.w, b.h));
    }

    function drawEnemies() {
      ctx.fillStyle = "red";
      enemies.forEach(en => ctx.fillRect(en.x, en.y, en.w, en.h));
    }

    function movePlayer() {
      if (keys["ArrowLeft"] && player.x > 0) player.x -= player.speed;
      if (keys["ArrowRight"] && player.x < canvas.width - player.w) player.x += player.speed;
      if (keys["Space"]) shoot();
    }

    function shoot() {
      if (bullets.length === 0 || bullets[bullets.length - 1].y < player.y - 100) {
        bullets.push({
          x: player.x + player.w/2 - 3,
          y: player.y,
          w: 6,
          h: 12,
          speed: 7
        });
      }
    }

    function updateBullets() {
      bullets.forEach(b => b.y -= b.speed);
      bullets = bullets.filter(b => b.y + b.h > 0);
    }

    function updateEnemies() {
      enemies.forEach(en => en.y += en.speed);
      enemies = enemies.filter(en => en.y < canvas.height);

      // 충돌 체크
      bullets.forEach((b, bi) => {
        enemies.forEach((en, ei) => {
          if (b.x < en.x + en.w && b.x + b.w > en.x &&
              b.y < en.y + en.h && b.y + b.h > en.y) {
            enemies.splice(ei, 1);
            bullets.splice(bi, 1);
          }
        });
      });
    }

    function spawnEnemy() {
      if (Math.random() < 0.02) {
        enemies.push({
          x: Math.random() * (canvas.width - 30),
          y: -30,
          w: 30,
          h: 30,
          speed: 2
        });
      }
    }

    function gameLoop() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      movePlayer();
      updateBullets();
      updateEnemies();
      spawnEnemy();

      drawPlayer();
      drawBullets();
      drawEnemies();

      requestAnimationFrame(gameLoop);
    }

    gameLoop();

    // cleanup
    return () => {
      document.removeEventListener("keydown", keyDownHandler);
      document.removeEventListener("keyup", keyUpHandler);
    };
  }, []);

  return (
    <div className="game-container">
      <h1>슈팅 게임</h1>
      <canvas ref={canvasRef} width="480" height="640" />
    </div>
  );
}

export default GamePage;
