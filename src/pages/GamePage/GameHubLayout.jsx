import { Outlet, useNavigate } from "react-router-dom";
import { useMemo } from "react";
import "./GameHubLayout.css";

export const GAME_LIST = [
  { slug: "flappy-bird", name: "플래피버드", desc: "파이프 회피, 점프 컨트롤" },
  { slug: "breakout", name: "브레이크아웃", desc: "벽돌을 깨고 점수 획득" },
  { slug: "snake", name: "스네이크", desc: "먹이를 먹고 길어지기" },
  { slug: "tetris", name: "테트리스", desc: "블록 맞추기, 라인 제거" },
  { slug: "2048", name: "2048", desc: "타일 합치기 퍼즐" },
];

function TopBar() {
  const navigate = useNavigate();
  return (
    <div className="gamehub-topbar">
      {/* 좌측은 비움 */}
      <div className="spacer" />
      {/* 우측 상단 동그란 리더보드 버튼 */}
      <button
        className="leader-fab"
        aria-label="리더보드"
        title="리더보드"
        onClick={() => navigate("/leaderboard")}
      >
        ★
      </button>
    </div>
  );
}

// 허브 메인(= 미니게임 메인 화면)
export function GameHubHome() {
  const navigate = useNavigate();
  const games = useMemo(() => GAME_LIST, []);
  return (
    <div className="gamehub-home">
      <div className="gamehub-home-inner">
        <h2 className="gamehub-home-title">미니게임 허브</h2>
        <p className="gamehub-home-desc">원하는 게임을 선택해 플레이하세요.</p>

        <div className="gamehub-grid">
          {games.map((g) => (
            <button
              key={g.slug}
              className="gamehub-card pill"
              onClick={() => navigate(`/games/${g.slug}`)}
            >
              <div className="gamehub-card-title">{g.name}</div>
              <div className="gamehub-card-desc">{g.desc}</div>
              <div className="gamehub-card-cta">플레이 ›</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function GameHubLayout() {
  return (
    <div className="gamehub-root">
      <TopBar />
      <Outlet />
    </div>
  );
}
