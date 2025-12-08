import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./ProblemDetailPage.css";

type Difficulty = "easy" | "medium" | "hard" | "unknown";

interface Problem {
  id: number;
  title: string;
  difficulty: string | number | null;
  tags?: string | null;
  link?: string | null;
  source?: string | null;
  created_at?: string | null;
}

type FetchState = {
  loading: boolean;
  error: string;
  problem: Problem | null;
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

const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: "쉬움",
  medium: "보통",
  hard: "어려움",
  unknown: "기타",
};

const PROBLEM_API_BASE =
  process.env.REACT_APP_API_PROBLEM_BASE ||
  process.env.REACT_APP_API_BASE ||
  "";

const buildProblemApiUrl = (path: string) => {
  if (!PROBLEM_API_BASE) return path;
  return `${PROBLEM_API_BASE.replace(/\/+$/, "")}${path}`;
};

const ProblemDetailPage: React.FC = () => {
  const { problemId } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState<FetchState>({
    loading: true,
    error: "",
    problem: null,
  });

  useEffect(() => {
    if (!problemId) {
      setState({
        loading: false,
        error: "잘못된 문제 ID 입니다.",
        problem: null,
      });
      return;
    }

    let cancelled = false;
    const fetchProblem = async () => {
      setState((prev) => ({ ...prev, loading: true, error: "" }));
      try {
        const res = await fetch(
          buildProblemApiUrl(`/api/problems/${problemId}`)
        );
        if (!res.ok) {
          throw new Error(`문제 정보를 불러오지 못했습니다 (${res.status})`);
        }
        const data: Problem = await res.json();
        if (!cancelled) {
          setState({ loading: false, error: "", problem: data });
        }
      } catch (err: any) {
        if (!cancelled) {
          setState({
            loading: false,
            error:
              err?.message || "문제 정보를 가져오는 중 오류가 발생했습니다.",
            problem: null,
          });
        }
      }
    };

    fetchProblem();
    return () => {
      cancelled = true;
    };
  }, [problemId]);

  return (
    <div className="problem-detail-page">
      <button className="back-button" onClick={() => navigate(-1)}>
        ← 목록으로
      </button>

      {state.loading && (
        <div className="problem-state detail">불러오는 중...</div>
      )}
      {state.error && !state.loading && (
        <div className="problem-state detail error">{state.error}</div>
      )}

      {state.problem && !state.loading && !state.error && (
        <article className="problem-detail-card">
          <header>
            <div
              className={`pill pill-${normalizeDifficulty(
                state.problem.difficulty
              )}`}
            >
              {DIFFICULTY_LABEL[
                normalizeDifficulty(state.problem.difficulty)
              ]}
            </div>
            <h1>{state.problem.title}</h1>
            <div className="problem-detail-meta">
              {state.problem.source && <span>{state.problem.source}</span>}
              {state.problem.created_at && (
                <span>
                  {new Date(state.problem.created_at).toLocaleDateString("ko-KR")}
                </span>
              )}
            </div>
          </header>

          <section className="problem-detail-body">
            {state.problem.tags ? (
              <p>{state.problem.tags}</p>
            ) : (
              <p className="muted">지문이 등록되지 않았습니다.</p>
            )}
          </section>

          {state.problem.link && (
            <a
              className="problem-detail-link"
              href={state.problem.link}
              target="_blank"
              rel="noreferrer"
            >
              문제 바로가기 →
            </a>
          )}
        </article>
      )}
    </div>
  );
};

export default ProblemDetailPage;
