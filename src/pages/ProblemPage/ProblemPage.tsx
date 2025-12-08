import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ProblemPage.css";

interface Problem {
  id: number;
  title: string;
  difficulty: string | number | null;
  tags?: string | null;
  link?: string | null;
  source?: string | null;
  created_at?: string | null;
}

type Difficulty = "easy" | "medium" | "hard" | "unknown";

type FetchState = {
  loading: boolean;
  error: string;
  data: Problem[];
};

const normalizeDifficulty = (value?: string | number | null): Difficulty => {
  if (value === null || value === undefined) return "unknown";
  const strValue = String(value).trim();
  if (!strValue) return "unknown";

  const numeric = Number(strValue);
  if (!Number.isNaN(numeric)) {
    if (numeric >= 1 && numeric <= 7) return "easy";
    if (numeric >= 8 && numeric <= 14) return "medium";
    if (numeric >= 15 && numeric <= 21) return "hard";
  }

  const lowered = strValue.toLowerCase();
  if (lowered.includes("easy") || lowered.includes("쉬움")) return "easy";
  if (lowered.includes("medium") || lowered.includes("보통")) return "medium";
  if (lowered.includes("hard") || lowered.includes("어려")) return "hard";
  return "unknown";
};

const PROBLEM_API_BASE =
  process.env.REACT_APP_API_PROBLEM_BASE ||
  process.env.REACT_APP_API_BASE ||
  "";

const buildProblemApiUrl = (path: string) => {
  if (!PROBLEM_API_BASE) return path;

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  return `${PROBLEM_API_BASE.replace(/\/+$/, "")}${
    path.startsWith("/") ? path : `/${path}`
  }`;
};

const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: "쉬움",
  medium: "보통",
  hard: "어려움",
  unknown: "기타",
};

const ProblemPage: React.FC = () => {
  const navigate = useNavigate();
  const [state, setState] = useState<FetchState>({
    loading: true,
    error: "",
    data: [],
  });
  const [query, setQuery] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | "all">(
    "all"
  );

  useEffect(() => {
    let cancelled = false;
    const fetchProblems = async () => {
      setState((prev) => ({ ...prev, loading: true, error: "" }));
      try {
        const res = await fetch(buildProblemApiUrl("/api/problems?limit=100"));
        if (!res.ok) {
          throw new Error(`Failed to load problems (${res.status})`);
        }
        const data: Problem[] = await res.json();
        if (!cancelled) {
          setState({ loading: false, error: "", data });
        }
      } catch (err: any) {
        if (!cancelled) {
          setState({
            loading: false,
            error:
              err?.message || "문제 목록을 가져오는 중 오류가 발생했습니다.",
            data: [],
          });
        }
      }
    };

    fetchProblems();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.data.filter((problem) => {
      const diff = normalizeDifficulty(problem.difficulty);
      if (difficultyFilter !== "all" && diff !== difficultyFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        problem.title,
        problem.tags,
        problem.source,
        problem.difficulty != null ? String(problem.difficulty) : "",
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [state.data, query, difficultyFilter]);

  return (
    <div className="problem-page">
      <header className="problem-hero">
        <div>
          <p className="eyebrow">코알라 문제 아카이브</p>
          <h1>Problem Library</h1>
          <p className="subtitle">
            동아리에서 다루는 연습 문제를 한 곳에서 확인하세요.
          </p>
        </div>
        <div className="filters">
          <input
            className="search-input"
            placeholder="문제 제목, 태그 검색"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="difficulty-select"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as any)}
          >
            <option value="all">전체 난이도</option>
            <option value="easy">쉬움</option>
            <option value="medium">보통</option>
            <option value="hard">어려움</option>
            <option value="unknown">기타</option>
          </select>
        </div>
      </header>

      {state.loading && <div className="problem-state">불러오는 중...</div>}
      {state.error && !state.loading && (
        <div className="problem-state error">{state.error}</div>
      )}

      {!state.loading && !state.error && (
        <section>
          {filtered.length === 0 ? (
            <div className="problem-state">조건에 맞는 문제가 없습니다.</div>
          ) : (
            <ul className="problem-list">
              {filtered.map((problem) => (
                <li
                  key={problem.id}
                  className="problem-item"
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/problems/${problem.id}`)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate(`/problems/${problem.id}`);
                    }
                  }}
                >
                  <div className="problem-item-header">
                    <div className={`pill pill-${normalizeDifficulty(problem.difficulty)}`}>
                      {DIFFICULTY_LABEL[normalizeDifficulty(problem.difficulty)]}
                    </div>
                    <h3>{problem.title}</h3>
                  </div>
                  <div className="problem-item-meta">
                    {problem.source && <span>{problem.source}</span>}
                    {problem.created_at && (
                      <span>
                        {new Date(problem.created_at).toLocaleDateString("ko-KR")}
                      </span>
                    )}
                  </div>
                  {problem.link && (
                    <a
                      className="link"
                      href={problem.link}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                    >
                      문제 바로가기 →
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
};

export default ProblemPage;
