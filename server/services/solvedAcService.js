// server/services/solvedAcService.js
const axios = require('axios');

const SOLVED_AC_API_BASE = 'https://solved.ac/api/v3';

/**
 * Solved.ac API에서 사용자 정보를 조회합니다.
 * @param {string} handle - 백준 아이디
 * @returns {Promise<Object>} 사용자 정보
 */
async function getUserInfo(handle) {
  try {
    const response = await axios.get(`${SOLVED_AC_API_BASE}/user/show`, {
      params: { handle }
    });

    return {
      handle: response.data.handle,
      bio: response.data.bio,
      tier: response.data.tier,
      rating: response.data.rating,
      ratingByProblemsSum: response.data.ratingByProblemsSum,
      ratingByClass: response.data.ratingByClass,
      ratingBySolvedCount: response.data.ratingBySolvedCount,
      ratingByVoteCount: response.data.ratingByVoteCount,
      solvedCount: response.data.solvedCount,
      voteCount: response.data.voteCount,
      class: response.data.class,
      classDecoration: response.data.classDecoration,
      rivalCount: response.data.rivalCount,
      reverseRivalCount: response.data.reverseRivalCount,
      maxStreak: response.data.maxStreak,
      coins: response.data.coins,
      stardusts: response.data.stardusts,
      joinedAt: response.data.joinedAt,
      bannedUntil: response.data.bannedUntil,
      proUntil: response.data.proUntil
    };
  } catch (error) {
    if (error.response && error.response.status === 404) {
      throw new Error(`백준 사용자를 찾을 수 없습니다: ${handle}`);
    }
    throw new Error(`Solved.ac API 오류: ${error.message}`);
  }
}

/**
 * 티어 숫자를 문자열로 변환합니다.
 */
function getTierString(tier) {
  const tiers = [
    'Unrated',
    'Bronze V', 'Bronze IV', 'Bronze III', 'Bronze II', 'Bronze I',
    'Silver V', 'Silver IV', 'Silver III', 'Silver II', 'Silver I',
    'Gold V', 'Gold IV', 'Gold III', 'Gold II', 'Gold I',
    'Platinum V', 'Platinum IV', 'Platinum III', 'Platinum II', 'Platinum I',
    'Diamond V', 'Diamond IV', 'Diamond III', 'Diamond II', 'Diamond I',
    'Ruby V', 'Ruby IV', 'Ruby III', 'Ruby II', 'Ruby I',
    'Master'
  ];

  return tiers[tier] || 'Unrated';
}

/**
 * 사용자의 백준 정보를 간단한 형태로 반환합니다.
 */
async function getSimpleUserInfo(handle) {
  try {
    const userInfo = await getUserInfo(handle);

    return {
      baekjoon_id: userInfo.handle,
      tier: getTierString(userInfo.tier),
      tier_number: userInfo.tier,
      rating: userInfo.rating,
      solved: userInfo.solvedCount,
      class: userInfo.class,
      updated_at: new Date().toISOString()
    };
  } catch (error) {
    console.error(`Failed to fetch user info for ${handle}:`, error.message);
    return null;
  }
}

module.exports = {
  getUserInfo,
  getTierString,
  getSimpleUserInfo
};
