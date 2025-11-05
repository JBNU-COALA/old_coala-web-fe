// server/services/rankingService.js
const fs = require('fs').promises;
const path = require('path');
const { getSimpleUserInfo } = require('./solvedAcService');

const RANKINGS_FILE = path.join(__dirname, '../data/rankings.json');

/**
 * 랭킹 데이터를 파일에서 읽어옵니다.
 */
async function loadRankings() {
  try {
    const data = await fs.readFile(RANKINGS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // 파일이 없으면 빈 객체 반환
    if (error.code === 'ENOENT') {
      return {
        last_updated: null,
        users: []
      };
    }
    throw error;
  }
}

/**
 * 랭킹 데이터를 파일에 저장합니다.
 */
async function saveRankings(rankings) {
  await fs.writeFile(RANKINGS_FILE, JSON.stringify(rankings, null, 2), 'utf-8');
}

/**
 * 모든 사용자의 백준 랭킹을 갱신합니다.
 * @param {Array} users - 사용자 목록 [{email, baekjoon_id}, ...]
 */
async function updateAllRankings(users) {
  console.log(`[Ranking Update] Starting update for ${users.length} users...`);

  const userInfos = [];

  for (const user of users) {
    if (!user.baekjoon_id) {
      continue; // 백준 아이디가 없는 사용자는 스킵
    }

    const info = await getSimpleUserInfo(user.baekjoon_id);
    if (info) {
      userInfos.push({
        email: user.email,
        ...info
      });
    }

    // Rate limiting: Solved.ac API는 1초에 10개 요청 제한
    await new Promise(resolve => setTimeout(resolve, 150));
  }

  // 레이팅 기준으로 정렬
  userInfos.sort((a, b) => b.rating - a.rating);

  // 순위 부여
  userInfos.forEach((user, index) => {
    user.rank = index + 1;
  });

  const rankings = {
    last_updated: new Date().toISOString(),
    users: userInfos
  };

  await saveRankings(rankings);
  console.log(`[Ranking Update] Successfully updated ${userInfos.length} users`);

  return rankings;
}

/**
 * 특정 사용자의 랭킹 정보를 조회합니다.
 * @param {string} email - 사용자 이메일
 */
async function getUserRanking(email) {
  const rankings = await loadRankings();

  const userRanking = rankings.users.find(u => u.email === email);

  if (!userRanking) {
    return null;
  }

  return {
    baekjoon_id: userRanking.baekjoon_id,
    tier: userRanking.tier,
    rating: userRanking.rating,
    solved: userRanking.solved,
    rank: userRanking.rank,
    total_users: rankings.users.length,
    last_updated: rankings.last_updated
  };
}

/**
 * 전체 랭킹 목록을 조회합니다.
 */
async function getAllRankings() {
  const rankings = await loadRankings();
  return rankings;
}

/**
 * 랭킹이 오늘 갱신되었는지 확인합니다.
 */
function isUpdatedToday(lastUpdated) {
  if (!lastUpdated) return false;

  const today = new Date();
  const updated = new Date(lastUpdated);

  return (
    today.getFullYear() === updated.getFullYear() &&
    today.getMonth() === updated.getMonth() &&
    today.getDate() === updated.getDate()
  );
}

module.exports = {
  loadRankings,
  saveRankings,
  updateAllRankings,
  getUserRanking,
  getAllRankings,
  isUpdatedToday
};
