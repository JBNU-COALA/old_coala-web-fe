// server/routes/baekjoon.js
const express = require('express');
const router = express.Router();
const { getUserRanking, getAllRankings, updateAllRankings, loadRankings } = require('../services/rankingService');
const fs = require('fs').promises;
const path = require('path');

// Mock: 사용자 데이터 파일 경로
const USERS_FILE = path.join(__dirname, '../data/users.json');

/**
 * 사용자 데이터를 로드합니다.
 */
async function loadUsers() {
  try {
    const data = await fs.readFile(USERS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

/**
 * GET /api/users/baekjoon-ranking
 * 현재 로그인한 사용자의 백준 랭킹 조회
 */
router.get('/users/baekjoon-ranking', async (req, res) => {
  try {
    // JWT 토큰에서 사용자 정보 추출 (실제로는 JWT 미들웨어 사용)
    // 임시로 헤더에서 이메일 받기
    const userEmail = req.headers['x-user-email'];

    if (!userEmail) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: '로그인이 필요합니다.'
      });
    }

    const ranking = await getUserRanking(userEmail);

    if (!ranking) {
      return res.status(404).json({
        error: 'Not Found',
        message: '백준 랭킹 정보를 찾을 수 없습니다.'
      });
    }

    res.json(ranking);
  } catch (error) {
    console.error('Error fetching user ranking:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: '랭킹 조회 중 오류가 발생했습니다.'
    });
  }
});

/**
 * GET /api/baekjoon/rankings
 * 전체 백준 랭킹 조회
 */
router.get('/baekjoon/rankings', async (req, res) => {
  try {
    const rankings = await getAllRankings();
    res.json(rankings);
  } catch (error) {
    console.error('Error fetching all rankings:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: '랭킹 조회 중 오류가 발생했습니다.'
    });
  }
});

/**
 * POST /api/baekjoon/update-rankings
 * 모든 사용자의 랭킹 갱신 (관리자 전용)
 */
router.post('/baekjoon/update-rankings', async (req, res) => {
  try {
    const users = await loadUsers();

    if (users.length === 0) {
      return res.status(400).json({
        error: 'Bad Request',
        message: '사용자 데이터가 없습니다.'
      });
    }

    const rankings = await updateAllRankings(users);

    res.json({
      success: true,
      message: `${rankings.users.length}명의 랭킹이 갱신되었습니다.`,
      last_updated: rankings.last_updated
    });
  } catch (error) {
    console.error('Error updating rankings:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: '랭킹 갱신 중 오류가 발생했습니다.'
    });
  }
});

module.exports = router;
