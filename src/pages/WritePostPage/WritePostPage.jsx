import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ReactQuill, { Quill } from "react-quill-new";
import BlotFormatter from "@enzedonline/quill-blot-formatter2";
import ImageResize from "quill-image-resize";
import DOMPurify from "dompurify";
import "./WritePostPage.css";
import "quill/dist/quill.snow.css";

import { boardApi } from '../../utils/api'; 

Quill.register("modules/blotFormatter", BlotFormatter);
Quill.register("modules/imageResize", ImageResize);

// ===== constants =====
const MAX_IMAGES = 5;
const MAX_ATTACHMENTS = 10;
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
const MAX_IMG_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_FILE_MIME = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "application/zip",
]);
const ALLOWED_IMG_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const ALLOWED_URI_REGEXP = /^(?:(?:https?):|data:image\/)/i;

const SANITIZE_POLICY = {
  ALLOWED_TAGS: [
    "p","b","i","strong","em","u","s",
    "h1","h2","h3","ul","ol","li","blockquote",
    "pre","code","span","div","br","a","img"
  ],
  ALLOWED_ATTR: ["href","title","alt","src","target","rel","class"],
  ALLOW_DATA_ATTR: false,
  FORBID_TAGS: ["style","svg","math","iframe","object","embed","form","input","button","script"],
  ALLOWED_URI_REGEXP
};

function dataURLtoFile(dataUrl, filename = "pasted.png") {
  const [meta, base64] = (dataUrl || "").split(",");
  const mime = (meta?.match(/data:([^;]+)/) || [])[1] || "application/octet-stream";
  const bin = atob(base64 || "");
  const len = bin.length;
  const u8 = new Uint8Array(len);
  for (let i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
  return new File([u8], filename, { type: mime });
}

export default function WritePostPage() {
  const { board } = useParams();
  const navigate = useNavigate();

  const [boards, setBoards] = useState([]);
  const [boardInfo, setBoardInfo] = useState(null);
  const [resolvedBoardId, setResolvedBoardId] = useState(null);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState(""); // HTML
  const [tags, setTags] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [attachments, setAttachments] = useState([]); // {id,name,url,size,type}
  const [imageCount, setImageCount] = useState(0);

  const quillRef = useRef(null);
  const fileInputRef = useRef(null);

  const getAuthHeaders = () => {
    const headers = { Accept: "application/json", "Content-Type": "application/json" };
    const token = localStorage.getItem("token");
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return headers;
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await boardApi("/api/boards", { method: "GET", headers: { Accept: "application/json" } });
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
        setResolvedBoardId(board || null);
      }
    })();
    return () => { cancelled = true; };
  }, [board]);

  const validate = () => {
    if (!title.trim()) return "제목을 입력하세요.";
    if (!content.trim() || content === "<p><br></p>") return "내용을 입력하세요.";
    if (imageCount > MAX_IMAGES) return `이미지는 최대 ${MAX_IMAGES}장까지 가능합니다.`;
    if (/<img\b[^>]*src\s*=\s*["']data:/i.test(content)) return "붙여넣기 base64 이미지는 허용되지 않습니다.";
    return null;
  };

  const countImagesInHtml = useCallback((html) => {
    if (!html) return 0;
    const matches = html.match(/<img\b[^>]*>/gi);
    return matches ? matches.length : 0;
  }, []);

  const handleContentChange = useCallback((html) => {
    setContent(html);
    setImageCount(countImagesInHtml(html));
  }, [countImagesInHtml]);

  // ===== files =====
  const uploadFile = async (file) => {
    if (file.size > MAX_FILE_SIZE) throw new Error("파일은 최대 20MB까지 가능합니다.");
    if (!ALLOWED_FILE_MIME.has(file.type)) throw new Error("허용되지 않은 파일 형식입니다.");
    const form = new FormData();
    form.append("file", file);
    const token = localStorage.getItem("token");
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const res = await boardApi("/api/uploads/file", { method: "POST", headers, body: form });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      try {
        const j = JSON.parse(text);
        throw new Error(j?.message || `업로드 실패 (status ${res.status})`);
      } catch {
        throw new Error(`업로드 실패 (status ${res.status})`);
      }
    }
    const data = await res.json();
    if (!data?.id || !data?.url) throw new Error("업로드 응답이 올바르지 않습니다.");
    return data;
  };

  const handlePickFiles = () => fileInputRef.current?.click();

  const handleFilesSelected = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const remain = MAX_ATTACHMENTS - attachments.length;
    if (remain <= 0) {
      alert(`첨부파일은 최대 ${MAX_ATTACHMENTS}개까지 가능합니다.`);
      e.target.value = "";
      return;
    }
    const toUpload = files.slice(0, remain);
    try {
      const uploaded = [];
      for (const f of toUpload) uploaded.push(await uploadFile(f));
      setAttachments(prev => [...prev, ...uploaded]);
    } catch (err) {
      console.error(err);
      alert(err.message || "파일 업로드 중 오류가 발생했습니다.");
    } finally {
      e.target.value = "";
    }
  };

  const removeAttachment = (id) => {
    setAttachments(prev => prev.filter(a => a.id !== id));
  };

  // ===== images =====
  const uploadImage = async (file) => {
    if (!ALLOWED_IMG_MIME.has(file.type)) throw new Error("허용되지 않은 이미지 형식입니다.");
    if (file.size > MAX_IMG_SIZE) throw new Error("이미지 용량은 최대 10MB까지 허용됩니다.");

    const form = new FormData();
    form.append("file", file);

    const res = await boardApi("/api/uploads/image", {
      method: "POST",
      body: form
    });

    if (!res.ok) {
      let msg = `업로드 실패 (status ${res.status})`;
      try {
        const j = await res.json();
        if (j?.message) msg = j.message;
      } catch {}
      throw new Error(msg);
    }

    const data = await res.json();
    if (!data?.url || !ALLOWED_URI_REGEXP.test(data.url)) throw new Error("업로드 응답에 안전한 url이 없습니다.");
    return data.url;
  };

  const handleToolbarImage = useCallback(() => {
    const editor = quillRef.current?.getEditor?.();
    if (!editor) return;

    const remaining = MAX_IMAGES - imageCount;
    if (remaining <= 0) {
      alert(`이미지는 최대 ${MAX_IMAGES}장까지 첨부할 수 있습니다.`);
      return;
    }

    const input = document.createElement("input");
    input.setAttribute("type", "file");
    input.setAttribute("accept", "image/*");
    input.setAttribute("multiple", "multiple");
    input.onchange = async () => {
      const files = Array.from(input.files || []);
      if (!files.length) return;

      const toUpload = files.slice(0, remaining);
      try {
        for (const f of toUpload) {
          const url = await uploadImage(f);
          const range = editor.getSelection(true);
          editor.insertEmbed(range ? range.index : editor.getLength(), "image", url, "user");
          editor.setSelection((range ? range.index : editor.getLength()) + 1, 0);
        }
      } catch (e) {
        console.error(e);
        alert(e.message || "이미지 업로드 중 오류가 발생했습니다.");
      }
    };
    input.click();
  }, [imageCount]);

  // paste/drop: 파일만 허용. base64 차단
  useEffect(() => {
    const editor = quillRef.current?.getEditor?.();
    if (!editor) return;
    const root = editor.root;

    const onPaste = async (e) => {
      if (!e.clipboardData) return;
      const items = Array.from(e.clipboardData.items || []);
      const imageItems = items.filter(it => it.kind === "file" && it.type.startsWith("image/"));
      const html = e.clipboardData.getData("text/html") || "";
      const hasDataImg = /<img[^>]+src=['"]data:/i.test(html);

      if (!imageItems.length && !hasDataImg) return;

      e.preventDefault();

      if (hasDataImg) {
        alert("붙여넣기 base64 이미지는 허용하지 않습니다. 파일 업로드를 사용하세요.");
        return;
      }

      const remaining = MAX_IMAGES - imageCount;
      if (remaining <= 0) {
        alert(`이미지는 최대 ${MAX_IMAGES}장까지 첨부할 수 있습니다.`);
        return;
      }
      const toUpload = imageItems.slice(0, remaining);

      try {
        for (const it of toUpload) {
          const file = it.getAsFile();
          if (!file) continue;
          const url = await uploadImage(file);
          const range = editor.getSelection(true);
          editor.insertEmbed(range ? range.index : editor.getLength(), "image", url, "user");
          editor.setSelection((range ? range.index : editor.getLength()) + 1, 0);
        }
      } catch (e2) {
        console.error(e2);
        alert(e2.message || "이미지 업로드 중 오류가 발생했습니다.");
      }
    };

    const onDrop = async (e) => {
      if (!e.dataTransfer || !e.dataTransfer.files?.length) return;
      const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith("image/"));
      if (!files.length) return;

      e.preventDefault();
      const remaining = MAX_IMAGES - imageCount;
      if (remaining <= 0) {
        alert(`이미지는 최대 ${MAX_IMAGES}장까지 첨부할 수 있습니다.`);
        return;
      }
      const toUpload = files.slice(0, remaining);

      try {
        for (const f of toUpload) {
          const url = await uploadImage(f);
          const range = editor.getSelection(true);
          editor.insertEmbed(range ? range.index : editor.getLength(), "image", url, "user");
          editor.setSelection((range ? range.index : editor.getLength()) + 1, 0);
        }
      } catch (e3) {
        console.error(e3);
        alert(e3.message || "이미지 업로드 중 오류가 발생했습니다.");
      }
    };

    root.addEventListener("paste", onPaste);
    root.addEventListener("drop", onDrop);
    root.addEventListener("dragover", (e) => e.preventDefault());

    return () => {
      root.removeEventListener("paste", onPaste);
      root.removeEventListener("drop", onDrop);
    };
  }, [imageCount]);

  // base64 포함 콘텐츠 제출 시 업로드 변환 후 치환
  const migrateBase64Images = useCallback(async (html) => {
    const re = /<img[^>]+src=["'](data:image\/[a-zA-Z0-9.+-]+;base64,[^"']+)["'][^>]*>/gi;
    const srcs = [];
    let m;
    while ((m = re.exec(html))) srcs.push(m[1]);
    let out = html;
    for (const src of srcs) {
      try {
        const file = dataURLtoFile(src);
        if (!ALLOWED_IMG_MIME.has(file.type) || file.size > MAX_IMG_SIZE) continue;
        const url = await uploadImage(file);
        out = out.replace(src, url);
      } catch (e) {
        console.error("base64→URL 변환 실패:", e);
      }
    }
    return out;
  }, []);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setError("");

    // 자동 마이그레이션
    if (/<img\b[^>]*src\s*=\s*["']data:/i.test(content)) {
      setLoading(true);
      const migrated = await migrateBase64Images(content);
      setLoading(false);
      setContent(migrated);
      setImageCount(countImagesInHtml(migrated));
      if (/<img\b[^>]*src\s*=\s*["']data:/i.test(migrated)) {
        setError("일부 base64 이미지를 변환하지 못했습니다. 파일 업로드를 사용하세요.");
        return;
      }
    }

    const v = validate();
    if (v) { setError(v); return; }

    const boardIdToUse = resolvedBoardId || board;
    if (!boardIdToUse) { setError("게시판을 찾을 수 없습니다."); return; }

    // client-side sanitize + rel 보강
    let sanitized = DOMPurify.sanitize(content, SANITIZE_POLICY);
    sanitized = sanitized.replace(
      /<a\b([^>]*)(?<!rel=['"][^'"]*['"])\s*(?![^>]*rel=)/gi,
      '<a$1 rel="noopener noreferrer"'
    );

    const payload = {
      boardId: boardIdToUse,
      title: title.trim(),
      content: sanitized,
      tags: tags ? tags.split(",").map(t => t.trim()).filter(Boolean) : [],
      attachments: attachments.map(a => ({ id: a.id, name: a.name, url: a.url, size: a.size, type: a.type }))
    };

    setLoading(true);
    try {
      const res = await boardApi(`/api/boards/${boardIdToUse}/posts`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });

      if (res.status === 201) {
        const created = await res.json().catch(() => null);
        alert("게시글이 작성되었습니다.");
        const newPostId = created?.id;
        if (newPostId) navigate(`/board/${board}/${newPostId}`);
        else navigate(`/board/${board}`);
        return;
      }

      if (res.status === 401) { setError("로그인이 필요합니다."); return; }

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

  const quillModules = useMemo(() => ({
    toolbar: {
      container: [
        [{ header: [1, 2, 3, false] }],
        [{ font: [] }],
        ["bold", "italic", "underline", "strike"],
        [{ align: [] }],
        [{ list: "ordered" }, { list: "bullet" }],
        [{ color: [] }, { background: [] }],
        ["blockquote", "code-block"],
        ["link", "image"],
        ["clean"]
      ],
      handlers: { image: handleToolbarImage }
    },
    blotFormatter: {},
    imageResize: { parchment: Quill.import("parchment") },
    clipboard: { matchVisual: false }
  }), [handleToolbarImage]);

  return (
    <div className="write-page">
      <div className="write-container">
        <h2 className="write-title">새 게시글 작성</h2>
        <div className="board-info">
          <strong>게시판:</strong> {boardInfo?.title || board || "알 수 없음"}
        </div>

        <form className="write-form" onSubmit={handleSubmit}>
          <label>제목</label>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="제목을 입력하세요"
          />

          <label>내용</label>
          <ReactQuill
            ref={quillRef}
            theme="snow"
            value={content}
            onChange={handleContentChange}
            modules={quillModules}
            placeholder="내용을 입력하세요"
            style={{ height: "300px", marginBottom: "40px" }}
          />

          <div className="image-status">
            <div className={`image-pill ${imageCount > 0 ? "active" : ""}`}>
              이미지&nbsp;{imageCount}/{MAX_IMAGES}
            </div>
            <div className="image-hint">최대 {MAX_IMAGES}장까지 첨부할 수 있어요</div>
          </div>

          <label>파일 첨부</label>
          <div className="attach-actions">
            <button type="button" className="btn" onClick={handlePickFiles}>파일 선택</button>
            <span className="attach-hint">최대 {MAX_ATTACHMENTS}개, 20MB/개</span>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              style={{ display: "none" }}
              onChange={handleFilesSelected}
              // accept=".pdf,.docx,.xlsx,.pptx,.txt,.zip"
            />
          </div>

          <div className="attach-list">
            {attachments.map(a => (
              <div className="attach-chip" key={a.id} title={`${a.name} (${(a.size/1024/1024).toFixed(1)}MB)`}>
                <span className="attach-chip__name">{a.name}</span>
                <a className="attach-chip__link" href={a.url} target="_blank" rel="noopener noreferrer">보기</a>
                <button type="button" className="attach-chip__remove" onClick={() => removeAttachment(a.id)}>×</button>
              </div>
            ))}
          </div>

          <label>태그 (쉼표로 구분)</label>
          <input
            value={tags}
            onChange={e => setTags(e.target.value)}
            placeholder="예: 공지,질문"
          />

          {error && <div className="form-error">{error}</div>}

          <div className="form-actions">
            <button type="submit" className="btn primary" disabled={loading}>
              {loading ? "작성중..." : "작성하기"}
            </button>
            <button type="button" className="btn" onClick={handleCancel} disabled={loading}>
              취소
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}