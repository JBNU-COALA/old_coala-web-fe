// src/pages/BoardPage/ArticleDetail.tsx
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import "./ArticleDetail.css";

const API_BASE = process.env.REACT_APP_API_BASE ?? "";

type Role = string | null;

interface UserState {
  loggedIn: boolean;
  role: Role;
}

interface CommentItem {
  id: number | string;
  author?: string;
  content?: string;
  createdAt?: string;
  parentId?: number | string | null;
  replies?: CommentItem[];
}

interface Article {
  id: number | string;
  title?: string;
  author?: string;
  writer?: string;
  viewCount?: number;
  views?: number;
  commentCount?: number;
  category?: string;
  content?: string;
}

const ArticleDetail: React.FC = () => {
  const { board, id } = useParams<{ board: string; id: string }>(); // id = postId
  const navigate = useNavigate();

  const [article, setArticle] = useState<Article | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loadingArticle, setLoadingArticle] = useState<boolean>(true);
  const [loadingComments, setLoadingComments] = useState<boolean>(true);
  const [errorArticle, setErrorArticle] = useState<string>("");
  const [errorComments, setErrorComments] = useState<string>("");

  // comment form state
  const [newComment, setNewComment] = useState<string>("");
  const [replyingTo, setReplyingTo] = useState<number | string | null>(null);
  const [submittingComment, setSubmittingComment] = useState<boolean>(false);

  // auth info
  const [user, setUser] = useState<UserState>({ loggedIn: false, role: null });

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      const storedRole = localStorage.getItem("role");
      setUser({ loggedIn: true, role: storedRole ?? null });
    } else {
      setUser({ loggedIn: false, role: null });
    }
  }, []);

  // helper headers
  const getAuthHeaders = (withContentType = false): Record<string, string> => {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (withContentType) headers["Content-Type"] = "application/json";
    const token = localStorage.getItem("token");
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return headers;
  };

  // fetch single article by id
  useEffect(() => {
    if (!id) return;

    let cancelled = false;
    const fetchArticle = async () => {
      setLoadingArticle(true);
      setErrorArticle("");
      try {
        const url = `${API_BASE}/api/boards/posts/${encodeURIComponent(
          String(id)
        )}`;
        const res = await fetch(url, {
          method: "GET",
          headers: getAuthHeaders(),
        });

        if (!res.ok) {
          if (res.status === 404) throw new Error("게시글을 찾을 수 없습니다 (404).");
          if (res.status === 401) throw new Error("인증이 필요합니다 (401).");
          throw new Error(`게시글 불러오기 실패 (status ${res.status}).`);
        }

        const data = (await res.json().catch(() => null)) as Article | null;
        if (!cancelled) setArticle(data ?? null);
      } catch (err) {
        const e = err as Error;
        if (!cancelled)
          setErrorArticle(e.message || "게시글을 불러오지 못했습니다.");
      } finally {
        if (!cancelled) setLoadingArticle(false);
      }
    };

    fetchArticle();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // fetch comments for the post
  useEffect(() => {
    if (!id) return;

    let cancelled = false;
    const fetchComments = async () => {
      setLoadingComments(true);
      setErrorComments("");
      try {
        const url = `${API_BASE}/api/boards/posts/${encodeURIComponent(
          String(id)
        )}/comments`;
        const res = await fetch(url, {
          method: "GET",
          headers: getAuthHeaders(),
        });
        if (!res.ok) {
          if (res.status === 404)
            throw new Error("댓글을 불러오지 못했습니다 (404).");
          throw new Error(`댓글 불러오기 실패 (status ${res.status}).`);
        }
        const data = await res.json().catch(() => []) as CommentItem[] | any;
        const arr: CommentItem[] = Array.isArray(data) ? data : [];
        if (!cancelled) setComments(arr);
      } catch (err) {
        const e = err as Error;
        if (!cancelled)
          setErrorComments(e.message || "댓글을 불러오지 못했습니다.");
      } finally {
        if (!cancelled) setLoadingComments(false);
      }
    };

    fetchComments();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // helper to reload comments
  const reloadComments = async () => {
    if (!id) return;
    setLoadingComments(true);
    setErrorComments("");
    try {
      const url = `${API_BASE}/api/boards/posts/${encodeURIComponent(
        String(id)
      )}/comments`;
      const res = await fetch(url, {
        method: "GET",
        headers: getAuthHeaders(),
      });
      if (!res.ok)
        throw new Error(`댓글 불러오기 실패 (status ${res.status})`);
      const data = await res.json().catch(() => []) as CommentItem[] | any;
      const arr: CommentItem[] = Array.isArray(data) ? data : [];
      setComments(arr);
    } catch (err) {
      const e = err as Error;
      setErrorComments(e.message || "댓글을 불러오지 못했습니다.");
    } finally {
      setLoadingComments(false);
    }
  };

  // submit a new comment or reply
  const handleSubmitComment = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    const content = newComment.trim();
    if (!content) {
      alert("댓글 내용을 입력하세요.");
      return;
    }
    if (!user.loggedIn) {
      alert("댓글 작성은 로그인 후 가능합니다.");
      navigate("/login");
      return;
    }
    if (!id) return;

    const payload = {
      postId: id,
      content,
      parentId: replyingTo ?? null,
    };

    setSubmittingComment(true);
    try {
      const url = `${API_BASE}/api/boards/comments`;
      const res = await fetch(url, {
        method: "POST",
        headers: getAuthHeaders(true),
        body: JSON.stringify(payload),
      });

      if (res.status === 201 || res.ok) {
        const created = (await res.json().catch(() => null)) as CommentItem | null;
        if (created) {
          // integrate created comment locally
          if (created.parentId) {
            setComments((prev) =>
              prev.map((c) => {
                if (c.id === created.parentId) {
                  const replies = Array.isArray(c.replies)
                    ? [...c.replies, created]
                    : [created];
                  return { ...c, replies };
                }
                return c;
              })
            );
          } else {
            setComments((prev) => [created, ...prev]);
          }
        } else {
          await reloadComments();
        }
        setNewComment("");
        setReplyingTo(null);
      } else if (res.status === 401) {
        alert("로그인이 필요합니다.");
        navigate("/login");
      } else {
        const errData = (await res.json().catch(() => ({}))) as any;
        alert(errData.message || `댓글 작성 실패 (status ${res.status})`);
      }
    } catch (err) {
      console.error("submit comment error", err);
      alert("서버에 연결할 수 없습니다.");
    } finally {
      setSubmittingComment(false);
    }
  };

  // delete comment
  const handleDeleteComment = async (commentId: number | string) => {
    const ok = window.confirm("정말 댓글을 삭제하시겠습니까?");
    if (!ok) return;
    try {
      const url = `${API_BASE}/api/boards/comments/${encodeURIComponent(
        String(commentId)
      )}`;
      const res = await fetch(url, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setComments((prev) => {
          const without = prev
            .filter((c) => c.id !== commentId)
            .map((c) => ({
              ...c,
              replies: Array.isArray(c.replies)
                ? c.replies.filter((r) => r.id !== commentId)
                : [],
            }));
          return without;
        });
        alert("댓글이 삭제되었습니다.");
      } else if (res.status === 401) {
        alert("로그인이 필요합니다.");
        navigate("/login");
      } else if (res.status === 403) {
        alert("삭제 권한이 없습니다.");
      } else {
        const d = (await res.json().catch(() => ({}))) as any;
        alert(d.message || `댓글 삭제 실패 (status ${res.status})`);
      }
    } catch (err) {
      console.error("delete comment error", err);
      alert("서버에 연결할 수 없습니다.");
    }
  };

  if (loadingArticle) return <div className="article-detail">로딩 중…</div>;
  if (errorArticle) return <div className="article-detail error">{errorArticle}</div>;
  if (!article) return <div className="article-detail">게시글이 존재하지 않습니다.</div>;

  return (
    <div className="article-detail">
      <div className="detail-header">
        <h1 className="detail-title">{article.title}</h1>
        <div className="detail-meta">
          <span>번호: {article.id}</span>
          <span>작성자: {article.author ?? article.writer ?? ""}</span>
          <span>조회: {article.viewCount ?? article.views ?? 0}</span>
          <span>댓글: {article.commentCount ?? 0}</span>
          <span>카테고리: {article.category ?? ""}</span>
        </div>
      </div>

      <div className="detail-content">
        <div
          className="content-body"
          dangerouslySetInnerHTML={{ __html: article.content ?? "" }}
        />
      </div>

      <div className="detail-actions">
        <button className="btn outline" onClick={() => navigate(-1)}>
          목록으로
        </button>
        {board && (
          <button
            className="btn primary"
            onClick={() => navigate(`/board/${board}/${id}/edit`)}
          >
            수정
          </button>
        )}
      </div>

      <hr />

      <section className="comments-section">
        <h3>댓글</h3>

        <form className="comment-form" onSubmit={handleSubmitComment}>
          {replyingTo && (
            <div className="replying-info">
              답글 작성 중 -{" "}
              <button type="button" onClick={() => setReplyingTo(null)}>
                취소
              </button>
            </div>
          )}
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder={replyingTo ? "답글을 입력하세요..." : "댓글을 입력하세요..."}
            rows={4}
            aria-label="댓글 입력"
          />
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button type="submit" className="btn primary" disabled={submittingComment}>
              {submittingComment
                ? "등록중..."
                : replyingTo
                ? "답글 등록"
                : "댓글 등록"}
            </button>
            <button
              type="button"
              className="btn outline"
              onClick={() => {
                setNewComment("");
                setReplyingTo(null);
              }}
            >
              취소
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setNewComment("")}
            >
              지우기
            </button>
          </div>
        </form>

        <div className="comments-list" style={{ marginTop: 16 }}>
          {loadingComments && <div>댓글 로딩중...</div>}
          {errorComments && <div className="error">{errorComments}</div>}
          {!loadingComments && comments.length === 0 && (
            <div className="no-comments">등록된 댓글이 없습니다.</div>
          )}

          {comments.map((comment) => (
            <div
              className="comment-item"
              key={comment.id}
              style={{ marginBottom: 12 }}
            >
              <div className="comment-main" style={{ display: "flex", gap: 12 }}>
                <div
                  className="comment-avatar"
                  aria-hidden
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 6,
                    background: "#eee",
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div
                    className="comment-head"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <strong>{comment.author}</strong>
                      <span
                        style={{
                          marginLeft: 8,
                          color: "#666",
                          fontSize: 13,
                        }}
                      >
                        {comment.createdAt
                          ? new Date(comment.createdAt).toLocaleString()
                          : ""}
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        className="btn"
                        onClick={() => {
                          setReplyingTo(comment.id);
                          window.scrollTo({
                            top: document.body.scrollHeight,
                            behavior: "smooth",
                          });
                        }}
                      >
                        답글
                      </button>
                      {user.loggedIn && (
                        <button
                          className="btn outline"
                          onClick={() => handleDeleteComment(comment.id)}
                        >
                          삭제
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="comment-body" style={{ marginTop: 8 }}>
                    <div
                      dangerouslySetInnerHTML={{
                        __html: comment.content ?? "",
                      }}
                    />
                  </div>

                  {Array.isArray(comment.replies) &&
                    comment.replies.length > 0 && (
                      <div
                        className="comment-replies"
                        style={{ marginTop: 10, marginLeft: 56 }}
                      >
                        {comment.replies.map((reply) => (
                          <div
                            key={reply.id}
                            className="reply-item"
                            style={{
                              padding: "8px 12px",
                              background: "#fafafa",
                              borderRadius: 8,
                              marginBottom: 8,
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                              }}
                            >
                              <div>
                                <strong>{reply.author}</strong>
                                <span
                                  style={{
                                    marginLeft: 8,
                                    color: "#666",
                                    fontSize: 13,
                                  }}
                                >
                                  {reply.createdAt
                                    ? new Date(
                                        reply.createdAt
                                      ).toLocaleString()
                                    : ""}
                                </span>
                              </div>
                              <div>
                                {user.loggedIn && (
                                  <button
                                    className="btn outline"
                                    onClick={() =>
                                      handleDeleteComment(reply.id)
                                    }
                                  >
                                    삭제
                                  </button>
                                )}
                              </div>
                            </div>
                            <div
                              style={{ marginTop: 6 }}
                              dangerouslySetInnerHTML={{
                                __html: reply.content ?? "",
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default ArticleDetail;
