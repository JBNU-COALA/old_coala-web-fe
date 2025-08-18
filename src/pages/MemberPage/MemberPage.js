import React, { useEffect, useMemo, useState } from 'react';
import './MemberPage.css';

// solved.ac 더미 호출 유틸: 티어/해결수/레이팅/연속 풀이 일수
async function fetchSolvedSummaryDummy(bojId) {
  const dummy = {
    hong123:      { tier: 'Gold V',      solvedCount: 350, rating: 1543, streak: 12 },
    kimyh:        { tier: 'Silver II',   solvedCount: 120, rating: 1320, streak: 3 },
    leecs:        { tier: 'Platinum IV', solvedCount: 820, rating: 1820, streak: 41 },
    // 요청 반영: castleh0326
    castleh0326:  { tier: 'Gold I',      solvedCount: 900, rating: 1950, streak: 7 },
  };
  await new Promise(r => setTimeout(r, 150));
  return dummy[bojId] || null;
}

export default function MemberPage() {
  const [members, setMembers] = useState([]);      // 원본(백엔드에서 수신하는 유저 정보, 더미)
  const [enriched, setEnriched] = useState([]);    // solved 요약 병합본
  const [filtered, setFiltered] = useState([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(5);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingSolved, setLoadingSolved] = useState(false);
  const [error, setError] = useState('');

  // 더미: 백엔드 회원 목록 로딩 (이름, 깃허브, 블로그, 백준 아이디 포함)
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        // TODO: 실제 연결 시 fetch('/api/members') 사용
        const sample = [
          { id: 1,  name: '홍길동',      email: 'hong@test.com', github: 'https://github.com/hong',  blog: 'https://hong.dev',                 bojId: 'hong123',     joined: '2024-05-12', status: '활성' },
          { id: 2,  name: '김영희',      email: 'kim@test.com',  github: 'https://github.com/kim',   blog: 'https://kim.blog',                 bojId: 'kimyh',       joined: '2024-05-20', status: '휴면' },
          { id: 3,  name: '이철수',      email: 'lee@test.com',  github: '',                         blog: '',                               bojId: 'leecs',       joined: '2024-05-25', status: '활성' },
          { id: 4,  name: '박민수',      email: 'park@test.com', github: 'https://github.com/pm',    blog: '',                               bojId: '',            joined: '2024-06-01', status: '활성' },
          { id: 5,  name: '최지우',      email: 'choi@test.com', github: '',                         blog: 'https://choi.tistory.com',       bojId: '',            joined: '2024-06-10', status: '정지' },
          { id: 6,  name: '유승민',      email: 'yoo@test.com',  github: '',                         blog: '',                               bojId: '',            joined: '2024-06-15', status: '활성' },
          { id: 7,  name: '정지원',      email: 'jung@test.com', github: 'https://github.com/jw',    blog: '',                               bojId: '',            joined: '2024-06-20', status: '활성' },
          { id: 8,  name: '한소라',      email: 'han@test.com',  github: '',                         blog: '',                               bojId: '',            joined: '2024-06-22', status: '휴면' },
          { id: 9,  name: '송다은',      email: 'song@test.com', github: '',                         blog: 'https://song.dev',               bojId: '',            joined: '2024-06-25', status: '활성' },
        ];
        setMembers(sample);
      } catch (e) {
        setError(e.message || '회원 정보를 불러오지 못했습니다.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // solved.ac 더미 데이터 병합
  useEffect(() => {
    const mergeSolved = async () => {
      if (!members.length) {
        setEnriched([]);
        setFiltered([]);
        return;
      }
      setLoadingSolved(true);
      try {
        const results = await Promise.all(
          members.map(async m => {
            if (!m.bojId) {
              return { ...m, solvedTier: null, solvedCount: null, solvedRating: null, solvedStreak: null };
            }
            try {
              const sum = await fetchSolvedSummaryDummy(m.bojId);
              return {
                ...m,
                solvedTier: sum?.tier ?? null,
                solvedCount: sum?.solvedCount ?? null,
                solvedRating: sum?.rating ?? null,
                solvedStreak: sum?.streak ?? null,
              };
            } catch {
              return { ...m, solvedTier: null, solvedCount: null, solvedRating: null, solvedStreak: null };
            }
          })
        );
        setEnriched(results);
        setFiltered(results);
      } finally {
        setLoadingSolved(false);
      }
    };
    mergeSolved();
  }, [members]);

  // 검색(이름/이메일/bojId/github/blog/티어/해결수/레이팅/연속일)
  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) {
      setFiltered(enriched);
    } else {
      setFiltered(
        enriched.filter(m => {
          const fields = [
            m.name, m.email, m.bojId, m.github, m.blog, m.solvedTier,
            m.solvedCount != null ? String(m.solvedCount) : '',
            m.solvedRating != null ? String(m.solvedRating) : '',
            m.solvedStreak != null ? String(m.solvedStreak) : '',
          ].map(v => (v || '').toString().toLowerCase());
          return fields.some(v => v.includes(q));
        })
      );
    }
    setPage(1);
  };

  const handleClearSearch = () => {
    setQuery('');
    setFiltered(enriched);
    setPage(1);
  };

  // 페이지네이션
  const totalPages = useMemo(() => Math.max(1, Math.ceil((filtered?.length || 0) / limit)), [filtered, limit]);
  const start = (page - 1) * limit;
  const end = start + limit;
  const paginated = filtered.slice(start, end);

  return (
    <div className="board-page">
      <h2 className="page-title">회원 목록</h2>

      {/* 검색 박스 */}
      <div className="controls" style={{ display: 'flex', padding: '0 300px', gap: 12 }}>
        <form className="search-box" onSubmit={handleSearch}>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="이름/이메일/백준/깃허브/블로그/티어/해결수/연속일 검색"
          />
          <button type="submit">검색</button>
          <button type="button" onClick={handleClearSearch}>초기화</button>
        </form>
      </div>

      {/* 테이블 */}
      <div className="table-wrapper">
        {(loading || loadingSolved) && <div style={{ padding: 24 }}>로딩중...</div>}
        {error && <div style={{ color: 'crimson', padding: 12 }}>{error}</div>}
        <table className="board-table">
          <thead>
            <tr>
              <th>번호</th>
              <th>이름</th>
              <th>이메일</th>
              <th>깃허브</th>
              <th>블로그</th>
              <th>백준 아이디</th>
              <th>티어</th>
              <th>해결수</th>
              <th>레이팅</th>
              <th>연속일</th>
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
                <td>{m.github ? <a className="link-cell" href={m.github} target="_blank" rel="noreferrer">{m.github}</a> : '-'}</td>
                <td>{m.blog ? <a className="link-cell" href={m.blog} target="_blank" rel="noreferrer">{m.blog}</a> : '-'}</td>
                <td>{m.bojId || '-'}</td>
                <td>
                  {m.solvedTier ? <span className={`tier-badge tier-${String(m.solvedTier).split(' ')[0].toLowerCase()}`}>{m.solvedTier}</span> : '-'}
                </td>
                <td className="num-cell">{m.solvedCount ?? '-'}</td>
                <td className="num-cell">{m.solvedRating ?? '-'}</td>
                <td className="num-cell">{m.solvedStreak ?? '-'}</td>
                <td>{m.joined}</td>
                <td>{m.status}</td>
              </tr>
            ))}
            {paginated.length === 0 && (
              <tr><td colSpan="12">검색 결과가 없습니다.</td></tr>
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
