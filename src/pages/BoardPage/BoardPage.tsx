// src/pages/BoardPage/BoardPage.tsx
import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import "./BoardPage.css";

import slide1 from "../../images/banner1.png";
import slide2 from "../../images/banner2.png";
import slide3 from "../../images/banner3.png";
import slide4 from "../../images/banner4.png";

import { boardApi } from "../../utils/api";

interface Board {
  id: number | string;
  title?: string;
  description?: string;
  [key: string]: any;
}

interface Post {
  id: number | string;
  category?: string;
  title?: string;
  author?: string;
  writer?: string;
  viewCount?: number;
  views?: number;
  commentCount?: number;
  comments?: number;
  [key: string]: any;
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface UserState {
  loggedIn: boolean;
  role: string;
}

const BoardPage: React.FC = () => {
  const { board } = useParams<{ board: string }>(); // route param
  const navigate = useNavigate();

  const slideImages = [slide1, slide2, slide3, slide4];
  const [slideIndex, setSlideIndex] = useState<number>(0);

  // slider auto
  useEffect(() => {
    const interval = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % slideImages.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [slideImages.length]);

  // boards & boardInfo
  const [boards, setBoards] = useState<Board[]>([]);
  const [boardInfo, setBoardInfo] = useState<Board | null>(null);
  const [boardsLoading, setBoardsLoading] = useState<boolean>(false);
  const [boardsError, setBoardsError] = useState<string>("");

  // posts / pagination / loading / errors
  const [posts, setPosts] = useState<Post[]>([]);
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(20);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  });
  const [postsLoading, setPostsLoading] = useState<boolean>(false);
  const [postsError, setPostsError] = useState<string>("");

  // auth / selection
  const [user, setUser] = useState<UserState>({
    loggedIn: false,
    role: "user",
  });
  const [selectedIds, setSelectedIds] = useState<Array<number | string>>([]);

  // search
  const [query, setQuery] = useState<string>("");
  const [isSearchMode, setIsSearchMode] = useState<boolean>(false);

  // load user info once
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token)
      setUser({
        loggedIn: true,
        role: localStorage.getItem("role") || "user",
      });
  }, []);

  // Helper: determine boardId to use in posts APIs
  const resolveBoardId = (): number | string | undefined => {
    if (boardInfo && boardInfo.id) return boardInfo.id;
    const foundById = boards.find((b) => String(b.id) === String(board));
    if (foundById) return foundById.id;
    const foundByTitle = boards.find(
      (b) =>
        b.title &&
        String(b.title)
          .toLowerCase()
          .includes(String(board || "").toLowerCase())
    );
    if (foundByTitle) return foundByTitle.id;
    return board;
  };

  // Fetch boards list (uses boardApi)
  useEffect(() => {
    let cancelled = false;
    const fetchBoards = async () => {
      setBoardsLoading(true);
      setBoardsError("");
      try {
        const { data } = await boardApi("/api/boards", { method: "GET" });
        if (cancelled) return;
        const arr: Board[] = Array.isArray(data) ? data : [];
        setBoards(arr);
        // try to set boardInfo automatically from route param
        const match =
          arr.find((b) => {
            if (!b) return false;
            if (String(b.id) === String(board)) return true;
            if (
              b.title &&
              String(b.title)
                .toLowerCase()
                .includes(String(board || "").toLowerCase())
            )
              return true;
            return false;
          }) || null;
        setBoardInfo(match);
      } catch (err) {
        const e = err as Error;
        console.error("fetchBoards error", err);
        if (!cancelled)
          setBoardsError(e.message || "Failed to load boards");
      } finally {
        if (!cancelled) setBoardsLoading(false);
      }
    };
    fetchBoards();
    return () => {
      cancelled = true;
    };
  }, [board]);

  // Fetch posts (or search) when boardInfo/page/query changes
  useEffect(() => {
    let cancelled = false;
    const boardId = resolveBoardId();
    if (!boardId) {
      setPosts([]);
      setPagination({
        total: 0,
        page,
        limit,
        totalPages: 1,
      });
      return;
    }

    const fetchPosts = async () => {
      setPostsLoading(true);
      setPostsError("");
      try {
        if (isSearchMode && query.trim() !== "") {
          const q = query.trim();
          const { data } = await boardApi(`/api/boards/${boardId}/search`, {
            method: "GET",
            query: { query: q },
          });
          if (cancelled) return;
          const arr: Post[] = Array.isArray(data)
            ? data
            : (data?.posts as Post[]) || [];
          setPosts(arr);
          setPagination({
            total: arr.length,
            page: 1,
            limit,
            totalPages: 1,
          });
        } else {
          const { data } = await boardApi(`/api/boards/${boardId}/posts`, {
            method: "GET",
            query: { page, limit },
          });
          if (cancelled) return;
          const postsArray: Post[] = Array.isArray(data)
            ? data
            : (data?.posts as Post[]) || [];
          const pg: Pagination =
            data?.pagination || {
              total: postsArray.length,
              page,
              limit,
              totalPages:
                data?.pagination?.totalPages ||
                Math.max(
                  1,
                  Math.ceil(
                    (data?.pagination?.total || postsArray.length) / limit
                  )
                ),
            };
          setPosts(postsArray);
          setPagination(pg);
        }
        setSelectedIds([]);
      } catch (err) {
        const e = err as Error;
        console.error("fetchPosts error", err);
        if (!cancelled)
          setPostsError(e.message || "Failed to load posts");
      } finally {
        if (!cancelled) setPostsLoading(false);
      }
    };

    fetchPosts();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boards, boardInfo, board, page, limit, isSearchMode, query]);

  // toggle select
  const toggleSelect = (id: number | string) => {
    setSelectedIds((s) =>
      s.includes(id) ? s.filter((x) => x !== id) : [...s, id]
    );
  };

  // delete post
  const handleDeletePost = async (postId: number | string) => {
    const ok = window.confirm("정말 이 게시글을 삭제하시겠습니까?");
    if (!ok) return;
    const boardId = resolveBoardId();
    if (!boardId) return;
    try {
      await boardApi(`/api/boards/${boardId}/posts/${postId}`, {
        method: "DELETE",
      });
      alert("게시글이 삭제되었습니다.");
      setPage(1);
    } catch (err) {
      const e = err as { status?: number; data?: any };
      console.error("delete post error", err);
      if (e.status === 401) alert("인증이 필요합니다.");
      else if (e.status === 403) alert("삭제 권한이 없습니다.");
      else alert(e.data?.message || "서버에 연결할 수 없습니다.");
    }
  };

  // search handlers
  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!query.trim()) {
      setIsSearchMode(false);
      setPage(1);
    } else {
      setIsSearchMode(true);
      setPage(1);
    }
  };
  const handleClearSearch = () => {
    setQuery("");
    setIsSearchMode(false);
    setPage(1);
  };

  // write/edit handlers reuse existing logic
  const handleWrite = () => {
    if (board === "notice" && user.role !== "admin") {
      alert("권한이 없습니다.");
      return;
    }
    if (board !== "notice" && !user.loggedIn) {
      alert("로그인이 필요합니다.");
      return;
    }
    navigate(`/board/${board}/write`);
  };

  const handleEdit = () => {
    if (selectedIds.length !== 1) {
      alert("수정할 글을 하나만 선택하세요.");
      return;
    }
    const id = selectedIds[0];
    if (board === "notice" && user.role !== "admin") {
      alert("권한이 없습니다.");
      return;
    }
    if (board !== "notice" && !user.loggedIn) {
      alert("로그인이 필요합니다.");
      return;
    }
    navigate(`/board/${board}/edit/${id}`);
  };

  // UI helpers
  const pageTitle =
    boardInfo?.title ||
    (board === "notice"
      ? "공지게시판"
      : board === "qna"
      ? "질답게시판"
      : "자유게시판");

  // slider transforms
  const trackTransform = `translateX(-${slideIndex * 100}%)`;
  const trackWidthPercent = `${slideImages.length * 100}%`;

  return (
    <div className="board-page">
      {/* slider */}
      <section className="board-slider">
        <div
          className="slider-track"
          style={{ width: trackWidthPercent, transform: trackTransform }}
        >
          {slideImages.map((src, i) => (
            <div className="slide" key={i} style={{ flex: "0 0 100%" }}>
              <img src={src} alt={`banner-${i}`} className="banner-img cover" />
            </div>
          ))}
        </div>
      </section>

      <h2 className="page-title">
        {pageTitle}
        {boardsLoading ? (
          <span style={{ marginLeft: 12, fontSize: 14 }}>로딩...</span>
        ) : null}
      </h2>

      {/* controls: search only */}
      <div
        className="controls"
        style={{
          display: "flex",
          justifyContent: "flex-start",
          alignItems: "center",
          padding: "0 300px",
          gap: 12,
        }}
      >
        <form
          className="search-box"
          onSubmit={handleSearchSubmit}
          style={{ display: "flex", gap: 8 }}
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="게시글 검색"
          />
          <button type="submit">검색</button>
          <button type="button" onClick={handleClearSearch}>
            초기화
          </button>
        </form>
      </div>

      <div className="table-wrapper">
        {postsLoading && <div style={{ padding: 24 }}>로딩중...</div>}
        {postsError && (
          <div style={{ color: "crimson", padding: 12 }}>{postsError}</div>
        )}
        <table className="board-table">
          <thead>
            <tr>
              <th>
                <input type="checkbox" disabled />
              </th>
              <th>번호</th>
              <th>분류</th>
              <th>제목</th>
              <th>작성자</th>
              <th>조회수</th>
              <th>댓글수</th>
              <th>액션</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((p, idx) => (
              <tr key={p.id || idx}>
                <td>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(p.id)}
                    onChange={() => toggleSelect(p.id)}
                  />
                </td>
                <td>{p.id}</td>
                <td>{p.category || ""}</td>
                <td
                  className="title-cell"
                  onClick={() => navigate(`/board/${board}/${p.id}`)}
                >
                  {p.title}
                </td>
                <td>{p.author || p.writer || ""}</td>
                <td>{p.viewCount ?? p.views ?? 0}</td>
                <td>{p.commentCount ?? p.comments ?? 0}</td>
                <td>
                  <button
                    onClick={() => navigate(`/board/${board}/${p.id}`)}
                  >
                    열기
                  </button>
                  <button
                    onClick={() => handleDeletePost(p.id)}
                    style={{ marginLeft: 8 }}
                  >
                    삭제
                  </button>
                </td>
              </tr>
            ))}
            {posts.length === 0 && !postsLoading && (
              <tr>
                <td colSpan={8}>게시글이 없습니다.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* pagination */}
      <div className="pagination-container">
        <div className="pagination">
          <button
            className="page-btn"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            &lt;
          </button>
          {Array.from({
            length: Math.max(1, pagination.totalPages || 1),
          }).map((_, i) => (
            <button
              key={i}
              className={`page-btn${page === i + 1 ? " active" : ""}`}
              onClick={() => setPage(i + 1)}
            >
              {i + 1}
            </button>
          ))}
          <button
            className="page-btn"
            disabled={page === (pagination.totalPages || 1)}
            onClick={() =>
              setPage((p) =>
                Math.min(pagination.totalPages || 1, p + 1)
              )
            }
          >
            &gt;
          </button>
        </div>

        <div
          className="action-buttons"
          style={{ position: "absolute", right: 300 }}
        >
          <button className="btn write" onClick={handleWrite}>
            글쓰기
          </button>
          <button className="btn edit" onClick={handleEdit}>
            수정
          </button>
        </div>
      </div>
    </div>
  );
};

export default BoardPage;
