// src/pages/MainPage/MainPage.js
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import slide1 from "../../images/slide1.PNG";
import slide2 from "../../images/slide2.PNG";
import slide3 from "../../images/slide3.PNG";
import slide4 from "../../images/slide4.PNG";

import "./MainPage.css";

export default function MainPage() {
  const navigate = useNavigate();

  // 슬라이더
  const [slideIndex, setSlideIndex] = useState(0);
  const slideImages = [slide1, slide2, slide3, slide4];
  const totalSlides = slideImages.length;
  const prevSlide = () => setSlideIndex(idx => (idx - 1 + totalSlides) % totalSlides);
  const nextSlide = () => setSlideIndex(idx => (idx + 1) % totalSlides);

  // 카드 정의: path에 사용되는 board 슬러그(key)와 표시 제목
  // key는 라우팅에 쓰일 slug (예: /board/:board 에 들어가는 값)
  const cardDefs = [
    { key: "notice", title: "공지사항", path: "/board/notice", keywords: ["공지", "notice"] },
    { key: "qna",    title: "질답게시판", path: "/board/qna", keywords: ["질문", "질답", "qna"] },
    { key: "free",   title: "자유게시판", path: "/board/free", keywords: ["자유", "free"] },
    { key: "ranking", title: "백준 랭킹", path: "/ranking", keywords: ["랭킹", "ranking"], isCustom: true }
  ];

  // 서버에서 받아온 boards, 그리고 각 카드별 posts
  const [boards, setBoards] = useState([]); // raw boards from /api/boards
  const [postsByKey, setPostsByKey] = useState({}); // { notice: [...], qna: [...], free: [...] }
  const [loadingBoards, setLoadingBoards] = useState(false);
  const [loadingPostsKeys, setLoadingPostsKeys] = useState({}); // per-key loading
  const [errorBoards, setErrorBoards] = useState("");
  const [errorPostsKeys, setErrorPostsKeys] = useState({}); // per-key error

  // 유틸: 보드 id 찾기 (board list에서 key 또는 title 포함 매칭)
  const findBoardIdForKey = (key, list) => {
    if (!Array.isArray(list)) return null;
    // 1) id가 key인 경우
    const exact = list.find(b => String(b.id) === String(key));
    if (exact) return exact.id;
    // 2) title 또는 description에 키워드 포함으로 찾기 (cardDefs 키워드 사용)
    const def = cardDefs.find(c => c.key === key);
    if (!def) return null;
    const kws = def.keywords || [def.key];
    const matched = list.find(b => {
      if (!b) return false;
      const hay = `${b.title || ""} ${b.description || ""}`.toLowerCase();
      return kws.some(k => hay.includes(String(k).toLowerCase()));
    });
    return matched ? matched.id : null;
  };

  // 1) 페이지 로드 시 boards 가져오기
  useEffect(() => {
    let cancelled = false;
    const fetchBoards = async () => {
      setLoadingBoards(true);
      setErrorBoards("");
      try {
        const res = await fetch("/api/boards", { method: "GET", headers: { Accept: "application/json" }});
        if (!res.ok) throw new Error(`Boards fetch failed (${res.status})`);
        const data = await res.json();
        if (cancelled) return;
        setBoards(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!cancelled) setErrorBoards(err.message || "게시판 정보를 불러오지 못했습니다.");
        console.error("fetchBoards error", err);
      } finally {
        if (!cancelled) setLoadingBoards(false);
      }
    };
    fetchBoards();
    return () => { cancelled = true; };
  }, []);

  // 2) boards가 변경되면 각 카드별로 최신 글(특정 limit) 가져오기
  useEffect(() => {
    if (!boards || boards.length === 0) return;
    let cancelled = false;

    const fetchPostsForKey = async (key, limit = 5) => {
      setLoadingPostsKeys(prev => ({ ...prev, [key]: true }));
      setErrorPostsKeys(prev => ({ ...prev, [key]: "" }));
      try {
        const boardId = findBoardIdForKey(key, boards);
        if (!boardId) {
          setPostsByKey(prev => ({ ...prev, [key]: [] }));
          setErrorPostsKeys(prev => ({ ...prev, [key]: "해당 보드를 찾을 수 없습니다." }));
          return;
        }
        const res = await fetch(`/api/boards/${boardId}/posts?page=1&limit=${limit}`, {
          method: "GET",
          headers: { Accept: "application/json" }
        });
        if (!res.ok) throw new Error(`Posts fetch failed (${res.status})`);
        const data = await res.json();
        if (cancelled) return;
        // spec: data.posts = [...]
        const postsArray = data?.posts || [];
        setPostsByKey(prev => ({ ...prev, [key]: postsArray }));
      } catch (err) {
        if (!cancelled) setErrorPostsKeys(prev => ({ ...prev, [key]: err.message || "게시글을 불러오지 못했습니다." }));
        console.error("fetchPostsForKey error", key, err);
      } finally {
        if (!cancelled) setLoadingPostsKeys(prev => ({ ...prev, [key]: false }));
      }
    };

    // 병렬로 각 카드에 대해 fetch (isCustom 카드는 제외)
    cardDefs.forEach(c => {
      if (!c.isCustom) {
        fetchPostsForKey(c.key, 5);
      }
    });

    return () => { cancelled = true; };
  }, [boards]);

  // 카드 내부의 게시글 클릭: 상세로 이동 (/board/:board/:id)
  const goToPost = (cardKey, postId) => {
    navigate(`/board/${cardKey}/${postId}`);
  };

  // 카드 클릭: 보드 페이지로 이동 (이미 존재)
  const goToBoard = (path) => navigate(path);

  return (
    <div className="container">
      <main className="main-content">

        {/* 슬라이더 */}
        <section className="slider-container">
          <button className="slider-btn prev" onClick={prevSlide}>&lt;</button>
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
          <button className="slider-btn next" onClick={nextSlide}>&gt;</button>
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

        {/* 카드 섹션: 각 카드에 대해 서버에서 받은 최신 글 렌더 */}
        <section className="card-section">
          {cardDefs.map(({ key, title, path, isCustom }) => (
            <div key={key} className="card">
              <div className="card-header clickable" onClick={() => goToBoard(path)}>
                <h3>{title}</h3>
                <small className="card-link">더보기 →</small>
              </div>

              <div className="card-list">
                {/* 랭킹 카드는 특별 처리 */}
                {isCustom && key === "ranking" ? (
                  <div className="ranking-preview">
                    <div className="ranking-info">
                      🏆 동아리 회원들의 백준 랭킹을 확인하세요!
                    </div>
                    <div className="ranking-stats">
                      <div className="stat-box">
                        <div className="stat-label">총 참여자</div>
                        <div className="stat-value">-</div>
                      </div>
                      <div className="stat-box">
                        <div className="stat-label">평균 티어</div>
                        <div className="stat-value">-</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* loading / error / posts */}
                    {loadingPostsKeys[key] ? (
                      <div className="card-loading">로딩중...</div>
                    ) : errorPostsKeys[key] ? (
                      <div className="card-error">{errorPostsKeys[key]}</div>
                    ) : (Array.isArray(postsByKey[key]) && postsByKey[key].length > 0) ? (
                      <ul>
                        {postsByKey[key].map(p => (
                          <li key={p.id} className="card-post" onClick={() => goToPost(key, p.id)}>
                            <span className="post-title">{p.title}</span>
                            <span className="post-meta">{p.author ?? p.writer ?? ""} · {new Date(p.createdAt ?? p.createdAt ?? Date.now()).toLocaleDateString()}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="card-empty">등록된 게시글이 없습니다.</div>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
