// src/pages/MemberPage/MemberPage.tsx
import React, { useState, useEffect } from "react";
import "./MemberPage.css";

interface RankingUser {
  email: string;
  rank: number;
  baekjoon_id: string;
  tier?: string | null;
  rating?: number | null;
  solved?: number | null;
  class?: string | null;
}

interface RankingApiResponse {
  users?: RankingUser[];
  last_updated?: string;
}

const MemberPage: React.FC = () => {
  const [rankings, setRankings] = useState<RankingUser[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  useEffect(() => {
    fetchRankings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchRankings = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        "http://localhost:3001/api/baekjoon/rankings"
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = (await response.json()) as RankingApiResponse;
      setRankings(data.users || []);
      setLastUpdated(data.last_updated ?? null);
      setError(null);
    } catch (err) {
      console.error("랭킹 조회 실패:", err);
      setError("랭킹 정보를 불러올 수 없습니다.");
    } finally {
      setLoading(false);
    }
  };

  const getTierColor = (tier: string | null | undefined): string => {
    if (!tier) return "#999";
    if (tier.includes("Bronze")) return "#AD5600";
    if (tier.includes("Silver")) return "#435F7A";
    if (tier.includes("Gold")) return "#EC9A00";
    if (tier.includes("Platinum")) return "#27E2A4";
    if (tier.includes("Diamond")) return "#00B4FC";
    if (tier.includes("Ruby")) return "#FF0062";
    if (tier.includes("Master")) return "#B491FF";
    return "#999";
  };

  if (loading) {
    return (
      <div className="ranking-page">
        <div className="ranking-container">
          <div className="loading-message">로딩 중...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="ranking-page">
        <div className="ranking-container">
          <div className="error-message">
            <p>{error}</p>
            <button onClick={fetchRankings} className="retry-button">
              다시 시도
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ranking-page">
      <div className="ranking-container">
        <header className="ranking-header">
          <h1>🏆 COALA 백준 랭킹</h1>
          <p className="ranking-subtitle">
            동아리 회원들의 백준 랭킹을 확인하세요
          </p>
          {lastUpdated && (
            <p className="last-updated">
              마지막 업데이트:{" "}
              {new Date(lastUpdated).toLocaleString("ko-KR")}
            </p>
          )}
        </header>

        {rankings.length === 0 ? (
          <div className="empty-message">등록된 랭킹 정보가 없습니다.</div>
        ) : (
          <div className="ranking-stats-summary">
            <div className="stat-card">
              <div className="stat-label">총 참여자</div>
              <div className="stat-value">{rankings.length}명</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">평균 해결 문제</div>
              <div className="stat-value">
                {Math.round(
                  rankings.reduce(
                    (sum, u) => sum + (u.solved || 0),
                    0
                  ) / rankings.length
                )}
                개
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">평균 레이팅</div>
              <div className="stat-value">
                {Math.round(
                  rankings.reduce(
                    (sum, u) => sum + (u.rating || 0),
                    0
                  ) / rankings.length
                )}
              </div>
            </div>
          </div>
        )}

        <div className="ranking-table-wrapper">
          <table className="ranking-table">
            <thead>
              <tr>
                <th>순위</th>
                <th>백준 아이디</th>
                <th>티어</th>
                <th>레이팅</th>
                <th>해결한 문제</th>
                <th>클래스</th>
              </tr>
            </thead>
            <tbody>
              {rankings.map((user) => (
                <tr key={user.email} className="ranking-row">
                  <td className="rank-cell">
                    <span
                      className={`rank-badge rank-${
                        user.rank <= 3 ? user.rank : "other"
                      }`}
                    >
                      {user.rank}
                    </span>
                  </td>
                  <td className="baekjoon-id-cell">
                    <a
                      href={`https://www.acmicpc.net/user/${user.baekjoon_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="baekjoon-link"
                    >
                      {user.baekjoon_id}
                    </a>
                  </td>
                  <td className="tier-cell">
                    <span
                      className="tier-badge"
                      style={{
                        backgroundColor: getTierColor(user.tier),
                        color: "white",
                      }}
                    >
                      {user.tier || "Unrated"}
                    </span>
                  </td>
                  <td className="rating-cell">
                    {user.rating != null
                      ? user.rating.toLocaleString()
                      : 0}
                  </td>
                  <td className="solved-cell">
                    {user.solved != null
                      ? user.solved.toLocaleString()
                      : 0}
                    개
                  </td>
                  <td className="class-cell">
                    {user.class || "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MemberPage;
