// src/pages/MainPage/MainPage.tsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import slide1 from "../../images/slide1.PNG";
import slide2 from "../../images/slide2.PNG";
import slide3 from "../../images/slide3.PNG";
import slide4 from "../../images/slide4.PNG";

import "./MainPage.css";

interface CardDef {
  key: string;
  title: string;
  path: string;
  keywords: string[];
}

interface Board {
  id: number | string;
  title?: string;
  description?: string;
  [key: string]: any;
}

interface Post {
  id: number | string;
  title?: string;
  author?: string;
  writer?: string;
  createdAt?: string;
  [key: string]: any;
}

type PostsByKey = Record<string, Post[]>;
type LoadingMap = Record<string, boolean>;
type ErrorMap = Record<string, string>;

const cardDefs: CardDef[] = [
  { key: "notice", title: "공지사항",   path: "/board/notice", keywords: ["공지", "notice"] },
  { key: "qna",    title: "질답게시판", path: "/board/qna",    keywords: ["질문", "질답", "qna"] },
  { key: "free",   title: "자유게시판", path: "/board/free",   keywords: ["자유", "free"] },
];

// 보드 id 찾는 헬퍼: 컴포넌트 밖으로 빼서 TDZ 문제 방지
const findBoardIdForKey = (key: string, list: Board[]): number | string | null => {
  if (!Array.isArray(list)) return null;

  const exact = list.find((b) => String(b.id) === String(key));
  if (exact) return exact.id;

  const def = cardDefs.find((c) => c.key === key);
  if (!def) return null;
  const kws = def.keywords || [def.key];

  const matched = list.find((b) => {
    if (!b) return false;
    const hay = `${b.title || ""} ${b.description || ""}`.toLowerCase();
    return kws.some((k) => hay.includes(String(k).toLowerCase()));
  });

  return matched ? matched.id : null;
};

const MainPage: React.FC = () => {
  const navigate = useNavigate();

  // 슬라이더
  const [slideIndex, setSlideIndex] = useState<number>(0);
  const slideImages: string[] = [slide1, slide2, slide3, slide4];
  const totalSlides = slideImages.length;
  const prevSlide = () =>
    setSlideIndex((idx) => (idx - 1 + totalSlides) % totalSlides);
  const nextSlide = () =>
    setSlideIndex((idx) => (idx + 1) % totalSlides);

  // boards / posts 상태
  const [boards, setBoards] = useState<Board[]>([]);
  const [postsByKey, setPostsByKey] = useState<PostsByKey>({});
  const [loadingBoards, setLoadingBoards] = useState<boolean>(false);
  const [loadingPostsKeys, setLoadingPostsKeys] = useState<LoadingMap>({});
  const [errorBoards, setErrorBoards] = useState<string>("");
  const [errorPostsKeys, setErrorPostsKeys] = useState<ErrorMap>({});

  // boards 가져오기
  useEffect(() => {
    let cancelled = false;

    const fetchBoards = async () => {
      setLoadingBoards(true);
      setErrorBoards("");
      try {
        const res = await fetch("/api/boards", {
          method: "GET",
          headers: { Accept: "application/json" },
        });
        if (!res.ok) {
          throw new Error(`Boards fetch failed (${res.status})`);
        }
        const data: unknown = await res.json();
        if (cancelled) return;
        setBoards(Array.isArray(data) ? (data as Board[]) : []);
      } catch (err: any) {
        if (!cancelled) {
          setErrorBoards(
            err?.message || "게시판 정보를 불러오지 못했습니다."
          );
        }
        console.error("fetchBoards error", err);
      } finally {
        if (!cancelled) setLoadingBoards(false);
      }
    };

    fetchBoards();
    return () => {
      cancelled = true;
    };
  }, []);

  // boards 변경 시 각 카드별 최신 글 가져오기
  useEffect(() => {
    if (!boards || boards.length === 0) return;
    let cancelled = false;

    const fetchPostsForKey = async (key: string, limit = 5) => {
      setLoadingPostsKeys((prev) => ({ ...prev, [key]: true }));
      setErrorPostsKeys((prev) => ({ ...prev, [key]: "" }));
      try {
        const boardId = findBoardIdForKey(key, boards);
        if (!boardId) {
          setPostsByKey((prev) => ({ ...prev, [key]: [] }));
          setErrorPostsKeys((prev) => ({
            ...prev,
            [key]: "해당 보드를 찾을 수 없습니다.",
          }));
          return;
        }
        const res = await fetch(
          `/api/boards/${boardId}/posts?page=1&limit=${limit}`,
          {
            method: "GET",
            headers: { Accept: "application/json" },
          }
        );
        if (!res.ok) {
          throw new Error(`Posts fetch failed (${res.status})`);
        }
        const data: any = await res.json();
        if (cancelled) return;

        const postsArray: Post[] = Array.isArray(data?.posts)
          ? data.posts
          : [];
        setPostsByKey((prev) => ({ ...prev, [key]: postsArray }));
      } catch (err: any) {
        if (!cancelled) {
          setErrorPostsKeys((prev) => ({
            ...prev,
            [key]: err?.message || "게시글을 불러오지 못했습니다.",
          }));
        }
        console.error("fetchPostsForKey error", key, err);
      } finally {
        if (!cancelled) {
          setLoadingPostsKeys((prev) => ({ ...prev, [key]: false }));
        }
      }
    };

    cardDefs.forEach((c) => {
      fetchPostsForKey(c.key, 5);
    });

    return () => {
      cancelled = true;
    };
  }, [boards]);

  // 게시글 클릭
  const goToPost = (cardKey: string, postId: number | string) => {
    navigate(`/board/${cardKey}/${postId}`);
  };

  // 카드 클릭 → 보드 페이지
  const goToBoard = (path: string) => navigate(path);

  const formatDate = (createdAt?: string): string => {
    if (!createdAt) return "";
    const d = new Date(createdAt);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString();
  };

  return (
    <div className="container">
      <main className="main-content">
        {/* 슬라이더 */}
        <section className="slider-container">
          <button className="slider-btn prev" onClick={prevSlide}>
            &lt;
          </button>
          <div className="slider">
            <div
              className="slider-track"
              style={{ transform: `translateX(-${slideIndex * 100}%)` }}
            >
              {slideImages.map((src, i) => (
                <div className="slide" key={i}>
                  <img src={src} alt={`slide-${i}`} className="slide-image" />
                </div>
              ))}
            </div>
          </div>
          <button className="slider-btn next" onClick={nextSlide}>
            &gt;
          </button>
        </section>

        {/* 소개 섹션 */}
        <section className="mid-intro">
          <div className="mid-intro-content">
            <h2>
              <span className="highlight-co">CO</span>ding +{" "}
              <span className="highlight-al">AL</span>gorithm+{" "}
              <span className="highlight-a">A</span>cademic club
            </h2>
            <p>
              COALA는 누구나 쉽고 재미있게 코딩을 배우고,
              <br />
              함께 성장하며 꿈을 실현할 수 있도록 돕습니다.
            </p>
          </div>
        </section>

        {/* 카드 섹션 */}
        <section className="card-section">
          {errorBoards && (
            <div className="card-error global-error">{errorBoards}</div>
          )}

          {cardDefs.map(({ key, title, path }) => (
            <div key={key} className="card">
              <div
                className="card-header clickable"
                onClick={() => goToBoard(path)}
              >
                <h3>{title}</h3>
                <small className="card-link">더보기 →</small>
              </div>

              <div className="card-list">
                {loadingPostsKeys[key] ? (
                  <div className="card-loading">로딩중...</div>
                ) : errorPostsKeys[key] ? (
                  <div className="card-error">{errorPostsKeys[key]}</div>
                ) : Array.isArray(postsByKey[key]) &&
                  postsByKey[key].length > 0 ? (
                  <ul>
                    {postsByKey[key].map((p) => (
                      <li
                        key={p.id}
                        className="card-post"
                        onClick={() => goToPost(key, p.id)}
                      >
                        <span className="post-title">{p.title}</span>
                        <span className="post-meta">
                          {p.author ?? p.writer ?? ""} ·{" "}
                          {formatDate(p.createdAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="card-empty">
                    등록된 게시글이 없습니다.
                  </div>
                )}
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
};

export default MainPage;
