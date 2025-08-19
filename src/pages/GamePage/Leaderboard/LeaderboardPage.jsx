import { useEffect, useState } from "react";
import "./LeaderboardPage.css";
import { fetchTopScores } from "../../api/scores";

const games = [
  { slug: "flappy-bird", name: "플래피버드" },
  { slug: "breakout", name: "브레이크아웃" },
  { slug: "snake", name: "스네이크" },
  { slug: "tetris", name: "테트리스" },
  { slug: "2048", name: "2048" },
];

export default function LeaderboardPage() {
  const [selected, setSelected] = useState(games[0].slug);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true); setErr("");
      try {
        const data = await fetchTopScores({ game: selected, limit: 20 });
        if (!alive) return;
        setRows(data || []);
      } catch (e) {
        setErr("불러오기 실패");
      } finally {
        setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [selected]);

  return (
    <div style={{ minHeight:"100vh", background:"#0f1420", color:"#fff", padding:"20px" }}>
      <div style={{ maxWidth:900, margin:"0 auto", background:"#0f1826", border:"1px solid #2c3344", borderRadius:12, padding:20 }}>
        <h2 style={{ marginTop:0 }}>리더보드</h2>
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:16 }}>
          {games.map(g => (
            <button
              key={g.slug}
              onClick={() => setSelected(g.slug)}
              style={{
                padding:"8px 12px", borderRadius:8, border:"1px solid #2c3344",
                background: selected===g.slug? "#2d6cdf":"#1b2333", color:"#fff", cursor:"pointer"
              }}
            >
              {g.name}
            </button>
          ))}
        </div>
        {loading && <div>로딩 중...</div>}
        {err && <div style={{ color:"#ff8a8a" }}>{err}</div>}
        {!loading && !err && (
          <div style={{ marginTop:8 }}>
            {rows.length === 0 ? (
              <div>아직 기록이 없습니다.</div>
            ) : (
              <div style={{ display:"grid", gridTemplateColumns:"60px 1fr 120px 200px", gap:"8px 12px", alignItems:"center" }}>
                <div style={{ opacity:0.7 }}>순위</div>
                <div style={{ opacity:0.7 }}>닉네임</div>
                <div style={{ opacity:0.7 }}>점수</div>
                <div style={{ opacity:0.7 }}>플레이 시간</div>
                {rows.map((r, i) => (
                  <>
                    <div>{i+1}</div>
                    <div>{r.nickname}</div>
                    <div>{r.score}</div>
                    <div>{new Date(r.playedAt).toLocaleString()}</div>
                  </>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
