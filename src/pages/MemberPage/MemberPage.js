// src/pages/MemberPage/MemberPage.js
import React, { useState, useEffect } from 'react';
import './MemberPage.css';

export default function MemberPage() {
  const [members, setMembers] = useState([]);         // 전체 회원 데이터
  const [filtered, setFiltered] = useState([]);       // 검색/필터링된 데이터
  const [page, setPage] = useState(1);
  const [limit] = useState(5);                        // 한 페이지 표시 수
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // 화면 초기 로딩 시 회원 데이터 불러오기
  useEffect(() => {
    const fetchMembers = async () => {
      setLoading(true);
      setError('');
      try {
        // TODO: 실제 API 연결 시 fetch("/api/members") 사용
        // 우선 더미데이터
        const sample = [
          { id: 1, name: "홍길동", email: "hong@test.com", joined: "2024-05-12", status: "활성" },
          { id: 2, name: "김영희", email: "kim@test.com", joined: "2024-05-20", status: "휴면" },
          { id: 3, name: "이철수", email: "lee@test.com", joined: "2024-05-25", status: "활성" },
          { id: 4, name: "박민수", email: "park@test.com", joined: "2024-06-01", status: "활성" },
          { id: 5, name: "최지우", email: "choi@test.com", joined: "2024-06-10", status: "정지" },
          { id: 6, name: "유승민", email: "yoo@test.com", joined: "2024-06-15", status: "활성" },
          { id: 7, name: "정지원", email: "jung@test.com", joined: "2024-06-20", status: "활성" },
          { id: 8, name: "한소라", email: "han@test.com", joined: "2024-06-22", status: "휴면" },
          { id: 9, name: "송다은", email: "song@test.com", joined: "2024-06-25", status: "활성" },
          { id: 10, name: "권민재", email: "kwon@test.com", joined: "2024-07-01", status: "활성" },
        ];
        setMembers(sample);
        setFiltered(sample);
      } catch (err) {
        setError(err.message || "회원 정보를 불러오지 못했습니다.");
      } finally {
        setLoading(false);
      }
    };
    fetchMembers();
  }, []);

  // 검색 이벤트
  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) {
      setFiltered(members);
    } else {
      const q = query.toLowerCase();
      setFiltered(
        members.filter(m =>
          m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)
        )
      );
    }
    setPage(1);
  };

  const handleClearSearch = () => {
    setQuery('');
    setFiltered(members);
    setPage(1);
  };

  // 페이지네이션에 따른 slice
  const start = (page - 1) * limit;
  const end = start + limit;
  const paginated = filtered.slice(start, end);
  const totalPages = Math.ceil(filtered.length / limit) || 1;

  return (
    <div className="board-page">
      <h2 className="page-title">회원 목록</h2>

      {/* 검색 박스 */}
      <div className="controls" style={{ display: 'flex', padding: '0 300px', gap: 12 }}>
        <form className="search-box" onSubmit={handleSearch}>
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="회원 이름 또는 이메일 검색"
          />
          <button type="submit">검색</button>
          <button type="button" onClick={handleClearSearch}>초기화</button>
        </form>
      </div>

      {/* 테이블 */}
      <div className="table-wrapper">
        {loading && <div style={{ padding: 24 }}>로딩중...</div>}
        {error && <div style={{ color: 'crimson', padding: 12 }}>{error}</div>}
        <table className="board-table">
          <thead>
            <tr>
              <th>번호</th>
              <th>이름</th>
              <th>이메일</th>
              <th>가입일</th>
              <th>상태</th>
            </tr>
          </thead>
          <tbody>
            {paginated.map(m => (
              <tr key={m.id}>
                <td>{m.id}</td>
                <td className="title-cell">{m.name}</td>
                <td>{m.email}</td>
                <td>{m.joined}</td>
                <td>{m.status}</td>
              </tr>
            ))}
            {paginated.length === 0 && (
              <tr><td colSpan="5">검색 결과가 없습니다.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* 페이지네이션 */}
      <div className="pagination-container">
        <div className="pagination">
          <button
            className="page-btn"
            disabled={page === 1}
            onClick={() => setPage(p => Math.max(1, p - 1))}
          >
            &lt;
          </button>
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i}
              className={`page-btn${page === i + 1 ? ' active' : ''}`}
              onClick={() => setPage(i + 1)}
            >
              {i + 1}
            </button>
          ))}
          <button
            className="page-btn"
            disabled={page === totalPages}
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          >
            &gt;
          </button>
        </div>
      </div>
    </div>
  );
}
