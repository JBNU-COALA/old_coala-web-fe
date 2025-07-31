// src/pages/MainPage/MainPage.js
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

// 슬라이더 배너 이미지
import slide1 from "../../images/slide1.PNG";
import slide2 from "../../images/slide2.PNG";
import slide3 from "../../images/slide3.PNG";

import "./MainPage.css";

export default function MainPage() {
  const navigate = useNavigate();

  // 슬라이더 배너 상태
  const [slideIndex, setSlideIndex] = useState(0);
  const slideImages = [slide1, slide2, slide3];
  const totalSlides = slideImages.length;

  const prevSlide = () =>
    setSlideIndex(idx => (idx - 1 + totalSlides) % totalSlides);
  const nextSlide = () =>
    setSlideIndex(idx => (idx + 1) % totalSlides);

    // 카드 섹션 정보
  const cards = [
    { title: "공지사항", path: "/board/notice" },
    { title: "질답게시판", path: "/board/qna" },
    { title: "자유게시판", path: "/board/free" },
  ];

  return (
    <div className="container">
      <main className="main-content">

        {/* ───────────────────────────────────────────── 
           1) 이벤트 슬라이더 배너 (3D 캐러셀 자리 대체)
        ────────────────────────────────────────────── */}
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

        {/* ───────────────────────────────────────────── 
           2) 중간 소개 섹션
        ────────────────────────────────────────────── */}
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

        {/* ───────────────────────────────────────────── 
           2) 카드 섹션 (클릭 시 해당 게시판으로 이동)
        ────────────────────────────────────────────── */}
        <section className="card-section">
          {cards.map(({ title, path }) => (
            <div
              key={path}
              className="card clickable"
              onClick={() => navigate(path)}
            >
              <div className="card-header"><h3>{title}</h3></div>
              <ul className="card-list">
                {Array.from({ length: 5 }).map((_, i) => (
                  <li key={i}>• sample sentence {i + 1}…</li>
                ))}
              </ul>
            </div>
          ))}
        </section>

      </main>
    </div>
);
}
