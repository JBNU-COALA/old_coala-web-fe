import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Header.css';

interface NavItem {
  label: string;
  to: string;
}

const Header: React.FC = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState<boolean>(false);

  const toggleMenu = () => {
    setIsOpen(prev => !prev);
  };

  const navigateTo = (path: string) => {
    setIsOpen(false);
    navigate(path);
  };

  const navItems: NavItem[] = [
    { label: '소개', to: '/introduce' },
    { label: '공지사항', to: '/board/notice' },
    { label: '질답게시판', to: '/board/qna' },
    { label: '자유게시판', to: '/board/free' },
    { label: '문제', to: '/problems' },
    { label: '게임', to: '/games' },
    { label: '회원', to: '/member' },
  ];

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
        {navItems.map(({ label, to }) => (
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
      </div>
    </header>
  );
};

export default Header;
