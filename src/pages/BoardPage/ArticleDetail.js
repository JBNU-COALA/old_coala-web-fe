// src/pages/ArticleDetail/ArticleDetail.js
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import "./ArticleDetail.css";

export default function ArticleDetail() {
  const { board, id } = useParams(); // id = postId
  const navigate = useNavigate();

  const [article, setArticle] = useState(null);
  const [comments, setComments] = useState([]); // array of comment objects (may include replies)
  const [loadingArticle, setLoadingArticle] = useState(true);
  const [loadingComments, setLoadingComments] = useState(true);
  const [errorArticle, setErrorArticle] = useState("");
  const [errorComments, setErrorComments] = useState("");

  // comment form state
  const [newComment, setNewComment] = useState("");
  const [replyingTo, setReplyingTo] = useState(null); // comment id we're replying to (or null)
  const [submittingComment, setSubmittingComment] = useState(false);

  // simple auth info
  const [user, setUser] = useState({ loggedIn: false, role: null });

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      setUser({ loggedIn: true, role: localStorage.getItem("role") || null });
    } else {
      setUser({ loggedIn: false, role: null });
    }
  }, []);

  // helper headers
  const getAuthHeaders = () => {
    const headers = { Accept: "application/json", "Content-Type": "application/json" };
    const token = localStorage.getItem("token");
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return headers;
  };

  // fetch article
  useEffect(() => {
    let cancelled = false;
    const fetchArticle = async () => {
      setLoadingArticle(true);
      setErrorArticle("");
      try {
        // API spec: GET /api/boards/posts/{id}
        const res = await fetch(`/api/boards/posts/${id}`, {
          method: "GET",
          headers: { Accept: "application/json" }
        });
        if (!res.ok) {
          if (res.status === 404) throw new Error("게시글을 찾을 수 없습니다.");
          throw new Error(`게시글 불러오기 실패 (${res.status})`);
        }
        const data = await res.json();
        if (!cancelled) setArticle(data);
      } catch (err) {
        if (!cancelled) setErrorArticle(err.message || "게시글을 불러오지 못했습니다.");
      } finally {
        if (!cancelled) setLoadingArticle(false);
      }
    };
    fetchArticle();
    return () => { cancelled = true; };
  }, [id]);

  // fetch comments for the post
  useEffect(() => {
    let cancelled = false;
    const fetchComments = async () => {
      setLoadingComments(true);
      setErrorComments("");
      try {
        const res = await fetch(`/api/boards/posts/${id}/comments`, {
          method: "GET",
          headers: { Accept: "application/json" }
        });
        if (!res.ok) {
          throw new Error(`댓글 불러오기 실패 (${res.status})`);
        }
        const data = await res.json(); // spec: array of comments with nested replies
        if (!cancelled) {
          // Ensure structure: top-level comments with replies array
          setComments(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) setErrorComments(err.message || "댓글을 불러오지 못했습니다.");
      } finally {
        if (!cancelled) setLoadingComments(false);
      }
    };
    fetchComments();
    return () => { cancelled = true; };
  }, [id]);

  // submit a new comment or reply
  const handleSubmitComment = async (e) => {
    e?.preventDefault();
    const content = newComment.trim();
    if (!content) return alert("댓글 내용을 입력하세요.");
    if (!user.loggedIn) {
      alert("댓글 작성은 로그인 후 가능합니다.");
      navigate("/login");
      return;
    }

    const payload = {
      postId: id,
      content,
      parentId: replyingTo || null
    };

    setSubmittingComment(true);
    try {
      const res = await fetch("/api/boards/comments", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });

      if (res.status === 201) {
        const created = await res.json().catch(() => null);
        // If server returns the created comment object, integrate it into comments state.
        if (created) {
          // If it is a reply, find parent and append to its replies; otherwise add to top-level
          if (created.parentId) {
            setComments(prev => prev.map(c => {
              if (c.id === created.parentId) {
                const replies = Array.isArray(c.replies) ? c.replies.concat(created) : [created];
                return { ...c, replies };
              }
              return c;
            }));
          } else {
            setComments(prev => [created, ...prev]);
          }
        } else {
          // fallback: refetch comments if server didn't return created object
          await reloadComments();
        }
        setNewComment("");
        setReplyingTo(null);
      } else if (res.status === 401) {
        alert("로그인이 필요합니다.");
        navigate("/login");
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.message || `댓글 작성 실패 (${res.status})`);
      }
    } catch (err) {
      console.error("submit comment error", err);
      alert("서버에 연결할 수 없습니다.");
    } finally {
      setSubmittingComment(false);
    }
  };

  // delete comment
  const handleDeleteComment = async (commentId) => {
    const ok = window.confirm("정말 댓글을 삭제하시겠습니까?");
    if (!ok) return;
    try {
      const res = await fetch(`/api/boards/comments/${commentId}`, {
        method: "DELETE",
        headers: getAuthHeaders()
      });
      if (res.ok) {
        // remove from local state
        setComments(prev => {
          // remove any comment with id === commentId; also remove replies with same id
          const without = prev.filter(c => c.id !== commentId)
            .map(c => {
              if (Array.isArray(c.replies)) {
                return { ...c, replies: c.replies.filter(r => r.id !== commentId) };
              }
              return c;
            });
          return without;
        });
        alert("댓글이 삭제되었습니다.");
      } else if (res.status === 401) {
        alert("로그인이 필요합니다.");
        navigate("/login");
      } else if (res.status === 403) {
        alert("삭제 권한이 없습니다.");
      } else {
        const d = await res.json().catch(() => ({}));
        alert(d.message || `댓글 삭제 실패 (${res.status})`);
      }
    } catch (err) {
      console.error("delete comment error", err);
      alert("서버에 연결할 수 없습니다.");
    }
  };

  // helper to reload comments from server
  const reloadComments = async () => {
    setLoadingComments(true);
    try {
      const res = await fetch(`/api/boards/posts/${id}/comments`, {
        method: "GET",
        headers: { Accept: "application/json" }
      });
      if (!res.ok) throw new Error("댓글을 불러오지 못했습니다.");
      const data = await res.json();
      setComments(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorComments(err.message || "댓글을 불러오지 못했습니다.");
    } finally {
      setLoadingComments(false);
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
          <span>작성자: {article.author}</span>
          <span>조회: {article.viewCount ?? article.views ?? 0}</span>
          <span>댓글: {article.commentCount ?? 0}</span>
          <span>카테고리: {article.category ?? ""}</span>
        </div>
      </div>

      <div className="detail-content">
        <div
          className="content-body"
          // server may return HTML — if not, this will still render plain text correctly
          dangerouslySetInnerHTML={{ __html: article.content }}
        />
      </div>

      <div className="detail-actions">
        <button className="btn outline" onClick={() => navigate(-1)}>목록으로</button>
        <button className="btn primary" onClick={() => navigate(`/board/${board}/${id}/edit`)}>수정</button>
      </div>

      <hr />

      <section className="comments-section">
        <h3>댓글</h3>

        {/* new comment / reply form */}
        <form className="comment-form" onSubmit={handleSubmitComment}>
          {replyingTo ? (
            <div className="replying-info">
              답글 작성 중 - <button type="button" onClick={() => setReplyingTo(null)}>취소</button>
            </div>
          ) : null}
          <textarea
            value={newComment}
            onChange={e => setNewComment(e.target.value)}
            placeholder={replyingTo ? "답글을 입력하세요..." : "댓글을 입력하세요..."}
            rows={4}
            aria-label="댓글 입력"
          />
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button type="submit" className="btn primary" disabled={submittingComment}>
              {submittingComment ? "등록중..." : (replyingTo ? "답글 등록" : "댓글 등록")}
            </button>
            <button type="button" className="btn outline" onClick={() => { setNewComment(""); setReplyingTo(null); }}>취소</button>
            <button type="button" className="btn" onClick={() => { setNewComment(""); }}>지우기</button>
          </div>
        </form>

        <div className="comments-list">
          {loadingComments ? <div>댓글 로딩중...</div> : null}
          {errorComments ? <div className="error">{errorComments}</div> : null}

          {!loadingComments && comments.length === 0 && <div className="no-comments">등록된 댓글이 없습니다.</div>}

          {comments.map(comment => (
            <div className="comment-item" key={comment.id} style={{ marginBottom: 12 }}>
              <div className="comment-main" style={{ display: 'flex', gap: 12 }}>
                <div className="comment-avatar" aria-hidden style={{ width: 44, height: 44, borderRadius: 6, background: '#eee' }} />
                <div style={{ flex: 1 }}>
                  <div className="comment-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong>{comment.author}</strong>
                      <span style={{ marginLeft: 8, color: '#666', fontSize: 13 }}>
                        {new Date(comment.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn" onClick={() => { setReplyingTo(comment.id); window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); }}>
                        답글
                      </button>
                      {user.loggedIn ? (
                        <button className="btn outline" onClick={() => handleDeleteComment(comment.id)}>삭제</button>
                      ) : null}
                    </div>
                  </div>

                  <div className="comment-body" style={{ marginTop: 8 }}>
                    <div dangerouslySetInnerHTML={{ __html: comment.content }} />
                  </div>

                  {/* replies */}
                  {Array.isArray(comment.replies) && comment.replies.length > 0 && (
                    <div className="comment-replies" style={{ marginTop: 10, marginLeft: 56 }}>
                      {comment.replies.map(reply => (
                        <div key={reply.id} className="reply-item" style={{ padding: '8px 12px', background: '#fafafa', borderRadius: 8, marginBottom: 8 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <div><strong>{reply.author}</strong> <span style={{ marginLeft: 8, color: '#666', fontSize: 13 }}>{new Date(reply.createdAt).toLocaleString()}</span></div>
                            <div>
                              {user.loggedIn ? (
                                <button className="btn outline" onClick={() => handleDeleteComment(reply.id)}>삭제</button>
                              ) : null}
                            </div>
                          </div>
                          <div style={{ marginTop: 6 }} dangerouslySetInnerHTML={{ __html: reply.content }} />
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
}
