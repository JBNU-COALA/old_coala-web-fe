// server/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const baekjoonRouter = require('./routes/baekjoon');
const { updateAllRankings, isUpdatedToday, loadRankings } = require('./services/rankingService');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// 미들웨어
app.use(cors());
app.use(express.json());

// API 라우트
app.use('/api', baekjoonRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * 사용자 데이터 로드
 */
async function loadUsers() {
  try {
    const USERS_FILE = path.join(__dirname, 'data/users.json');
    const data = await fs.readFile(USERS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.warn('[Warning] users.json not found. Creating empty file.');
      return [];
    }
    throw error;
  }
}

/**
 * 랭킹 자동 갱신 태스크
 */
async function autoUpdateRankings() {
  try {
    console.log('[Scheduler] Checking if rankings need update...');

    const rankings = await loadRankings();

    // 오늘 이미 갱신되었으면 스킵
    if (isUpdatedToday(rankings.last_updated)) {
      console.log('[Scheduler] Rankings already updated today. Skipping...');
      return;
    }

    console.log('[Scheduler] Starting rankings update...');
    const users = await loadUsers();

    if (users.length === 0) {
      console.warn('[Scheduler] No users found. Skipping update.');
      return;
    }

    await updateAllRankings(users);
    console.log('[Scheduler] Rankings update completed!');
  } catch (error) {
    console.error('[Scheduler] Error updating rankings:', error);
  }
}

/**
 * 스케줄러 설정
 * 매일 자정(00:00)에 랭킹 갱신
 */
cron.schedule('0 0 * * *', () => {
  console.log('[Scheduler] Running daily ranking update task...');
  autoUpdateRankings();
});

// 서버 시작 시 초기 갱신 (오늘 갱신 안 되었으면)
async function initializeServer() {
  try {
    await autoUpdateRankings();
  } catch (error) {
    console.error('[Init] Error during initial ranking update:', error);
  }

  app.listen(PORT, () => {
    console.log(`\n========================================`);
    console.log(`  Baekjoon Ranking Server`);
    console.log(`  Running on http://localhost:${PORT}`);
    console.log(`  Daily update: Every day at 00:00`);
    console.log(`========================================\n`);
  });
}

// 서버 시작
initializeServer();
