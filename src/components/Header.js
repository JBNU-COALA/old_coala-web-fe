// src/components/Header/Header.js
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BaekjoonRanking from './BaekjoonRanking';
import './Header.css';

export default function Header() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    // 로그인 상태 확인
    const token = localStorage.getItem('token');
    setIsLoggedIn(!!token);

    // localStorage 변경 감지
    const handleStorageChange = () => {
      const token = localStorage.getItem('token');
      setIsLoggedIn(!!token);
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const toggleMenu = () => {
    setIsOpen(open => !open);
  };

  const navigateTo = (path) => {
    setIsOpen(false);
    navigate(path);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('token_type');
    localStorage.removeItem('role');
    setIsLoggedIn(false);
    navigate('/');
  };

  return (
    <header className={`header ${isOpen ? 'open' : ''}`}>
      <div className="logo-area" onClick={() => navigateTo('/')}>
        COALA
      </div>

      <button
        className="menu-toggle"
        onClick={toggleMenu}
        aria-label="Toggle Menu"
      >
        ☰
      </button>

      <nav className={`nav ${isOpen ? 'open' : ''}`}>
        {[
          { label: '소개',       to: '/introduce'    },
          { label: '공지사항',   to: '/board/notice' },
          { label: '질답게시판', to: '/board/qna'    },
          { label: '자유게시판', to: '/board/free'   },
          { label: '게임',       to: '/game'         },
          { label: '회원',       to: '/member'       },
        ].map(({ label, to }) => (
          <Link
            key={to}
            to={to}
            className="nav-link"
            onClick={() => navigateTo(to)}
          >
            {label}
          </Link>
        ))}
      </nav>

      <div className={`auth ${isOpen ? 'open' : ''}`}>
        {isLoggedIn ? (
          <>
            <BaekjoonRanking />
            <button
              className="link-button logout-button"
              onClick={handleLogout}
            >
              로그아웃
            </button>
          </>
        ) : (
          <>
            <Link
              to="/login"
              className="link-button"
              onClick={() => navigateTo('/login')}
            >
              로그인
            </Link>
            <Link
              to="/signup"
              className="link-button"
              onClick={() => navigateTo('/signup')}
            >
              회원가입
            </Link>
          </>
        )}
      </div>
    </header>
);
}
