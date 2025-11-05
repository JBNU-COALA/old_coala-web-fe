// src/components/BaekjoonRanking.jsx
import React, { useState, useEffect } from 'react';
import { authApi } from '../utils/api';
import './BaekjoonRanking.css';

export default function BaekjoonRanking() {
  const [ranking, setRanking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchBaekjoonRanking();
  }, []);

  const fetchBaekjoonRanking = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      if (!token) {
        setLoading(false);
        return;
      }

      // 임시: localStorage에서 사용자 이메일 가져오기
      // 실제로는 JWT 토큰을 디코딩하거나 /api/users/me 엔드포인트에서 가져와야 함
      const userEmail = localStorage.getItem('user_email') || 'example@jbnu.ac.kr';

      // 백엔드 서버 호출 (localhost:3001)
      const response = await fetch('http://localhost:3001/api/users/baekjoon-ranking', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'X-User-Email': userEmail,
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      setRanking(data);
      setError(null);
    } catch (err) {
      console.error('백준 랭킹 조회 실패:', err);
      setError('랭킹 정보를 불러올 수 없습니다.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="baekjoon-ranking">
        <div className="ranking-loading">로딩 중...</div>
      </div>
    );
  }

  if (error || !ranking) {
    return null; // 에러나 데이터 없을 때는 표시하지 않음
  }

  return (
    <div className="baekjoon-ranking">
      <div className="ranking-card">
        <div className="ranking-header">
          <span className="ranking-icon">🏆</span>
          <span className="ranking-title">백준 랭킹</span>
        </div>
        <div className="ranking-content">
          <div className="ranking-user">
            <span className="user-baekjoon-id">{ranking.baekjoon_id}</span>
          </div>
          <div className="ranking-position">
            <span className="rank-number">{ranking.rank}</span>
            <span className="rank-suffix">등</span>
          </div>
          <div className="ranking-stats">
            <div className="stat-item">
              <span className="stat-label">티어</span>
              <span className="stat-value">{ranking.tier || '-'}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">해결한 문제</span>
              <span className="stat-value">{ranking.solved || 0}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
