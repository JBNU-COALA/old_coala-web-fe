import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import "./WritePostPage.css";

export default function WritePostPage() {
  const { board } = useParams(); // route param (id or slug)
  const navigate = useNavigate();

  const [boards, setBoards] = useState([]);
  const [boardInfo, setBoardInfo] = useState(null);
  const [resolvedBoardId, setResolvedBoardId] = useState(null);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState(""); // comma separated
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // auth helper
  const getAuthHeaders = () => {
    const headers = { "Accept": "application/json", "Content-Type": "application/json" };
    const token = localStorage.getItem("token");
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return headers;
  };

  // 1) fetch boards to try and resolve boardId (if route uses slug/title)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/boards", { method: "GET", headers: { Accept: "application/json" }});
        if (!res.ok) throw new Error(`boards fetch failed (${res.status})`);
        const data = await res.json();
        if (cancelled) return;
        setBoards(Array.isArray(data) ? data : []);
        const matched = (Array.isArray(data) ? data : []).find(b => {
          if (!b) return false;
          if (String(b.id) === String(board)) return true;
          if (b.title && String(b.title).toLowerCase().includes(String(board || "").toLowerCase())) return true;
          return false;
        });
        setBoardInfo(matched || null);
        setResolvedBoardId(matched?.id || board || null);
      } catch (err) {
        console.error("WritePostPage - boards fetch error:", err);
        // still allow create by using board param as id if provided
        setResolvedBoardId(board || null);
      }
    })();
    return () => { cancelled = true; };
  }, [board]);

  // validation
  const validate = () => {
    if (!title.trim()) return "제목을 입력하세요.";
    if (!content.trim()) return "내용을 입력하세요.";
    return null;
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setError("");
    const v = validate();
    if (v) { setError(v); return; }
    const boardIdToUse = resolvedBoardId || board;
    if (!boardIdToUse) { setError("게시판을 찾을 수 없습니다."); return; }

    const payload = {
      boardId: boardIdToUse,
      title: title.trim(),
      content: content.trim(),
      tags: tags ? tags.split(",").map(t => t.trim()).filter(Boolean) : []
    };

    setLoading(true);
    try {
      const res = await fetch(`/api/boards/${boardIdToUse}/posts`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });

      if (res.status === 201) {
        const created = await res.json().catch(() => null);
        alert("게시글이 작성되었습니다.");
        // if API returns created post id, navigate to its detail; otherwise go back to board list
        const newPostId = created?.id;
        if (newPostId) navigate(`/board/${board}/${newPostId}`);
        else navigate(`/board/${board}`);
        return;
      }

      if (res.status === 401) {
        setError("로그인이 필요합니다.");
        return;
      }

      // other error: try to pull message from body
      const errData = await res.json().catch(() => ({}));
      setError(errData.message || `Failed to create post (status ${res.status})`);
    } catch (err) {
      console.error("create post error:", err);
      setError("서버에 연결할 수 없습니다.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate(`/board/${board}`);
  };

  return (
    <div className="write-page">
      <div className="write-container">
        <h2 className="write-title">새 게시글 작성</h2>
        <div className="board-info">
          <strong>게시판:</strong> {boardInfo?.title || board || "알 수 없음"}
        </div>

        <form className="write-form" onSubmit={handleSubmit}>
          <label>제목</label>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="제목을 입력하세요" />

          <label>내용</label>
          <textarea value={content} onChange={e => setContent(e.target.value)} rows={10} placeholder="내용을 입력하세요" />

          <label>태그 (쉼표로 구분)</label>
          <input value={tags} onChange={e => setTags(e.target.value)} placeholder="예: 공지,질문" />

          {error && <div className="form-error">{error}</div>}

          <div className="form-actions">
            <button type="submit" className="btn primary" disabled={loading}>{loading ? "작성중..." : "작성하기"}</button>
            <button type="button" className="btn" onClick={handleCancel} disabled={loading}>취소</button>
          </div>
        </form>
      </div>
    </div>
  );
}
