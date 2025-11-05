# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

COALA 동아리 공식 웹사이트 - 전북대학교 컴퓨터인공지능학부 COALA 동아리의 공식 홈페이지입니다.

- **Website**: https://coala.jbnu.ac.kr
- **Tech Stack**: React 19, React Router DOM, Create React App
- **Styling**: CSS (no preprocessor, despite sass being in devDependencies)
- **Editor**: Quill (react-quill-new) with image resize and formatting support

## Commands

### Development
```bash
npm start              # Start dev server at http://localhost:3000
npm test              # Run tests in watch mode
npm run build         # Production build to /build folder
```

### Deployment
```bash
npm run predeploy     # Builds the app (automatically runs before deploy)
npm run deploy        # Deploy to GitHub Pages
```

### Mock API Server
The project uses `json-server` for development with a mock database:
```bash
npx json-server --watch db.json --port 3001
```

The `db.json` file contains mock data for boards, posts, and comments.

## Architecture

### Application Structure

The app is a single-page application (SPA) using React Router with the following route structure:

- `/` - Main landing page
- `/login`, `/signup` - Authentication pages (both use AuthPage component)
- `/introduce` - Club introduction page
- `/board/:board` - Board list page with pagination
- `/board/:board/write` - Create new post
- `/board/:board/edit/:id` - Edit existing post (shares WritePostPage component)
- `/board/:board/:id` - View post detail
- `/games` - Game hub layout with mini-games
- `/member` - Member introduction page

### Directory Structure

```
src/
├── App.js                 # Main app with routing configuration
├── components/            # Shared components
│   ├── Header.js          # Global navigation header
│   ├── GameCard.jsx       # Empty placeholder
│   └── Slider.jsx         # Empty placeholder
├── pages/                 # Page components (feature-based organization)
│   ├── MainPage/
│   ├── AuthPage/          # Handles both login and signup
│   ├── IntroducePage/
│   ├── BoardPage/         # Board list and article detail
│   ├── WritePostPage/     # Used for both create and edit
│   ├── GamePage/          # Mini-games hub
│   │   ├── GameHubLayout.jsx
│   │   ├── FlappyBird/
│   │   ├── Breakout/
│   │   ├── Snake/
│   │   ├── Tetris/
│   │   ├── 2048/
│   │   └── Leaderboard/
│   └── MemberPage/
├── utils/
│   └── api.js             # API utilities and fetch wrappers
└── images/                # Static assets
```

### API Communication

The project uses a centralized API utility (`src/utils/api.js`) with the following pattern:

**Environment Variables:**
- `REACT_APP_API_AUTH_BASE` - Auth service base URL
- `REACT_APP_API_BOARD_BASE` - Board service base URL

**API Functions:**
```javascript
import { authApi, boardApi } from '../utils/api';

// Auth service
await authApi('/login', { method: 'POST', body: { username, password } });

// Board service
await boardApi('/posts', { query: { page: 1, limit: 20 } });
```

The `apiFetch` function:
- Automatically includes JWT token from localStorage in Authorization header
- Supports query parameters via `opts.query`
- Auto-stringifies JSON body (unless `opts.rawBody: true`)
- Returns `{ status, data }` on success
- Throws error with `status` and `data` on failure

### State Management

This project uses **React hooks for local state management** (no Redux/Recoil):
- `useState` for component state
- `useEffect` for side effects and data fetching
- User authentication state stored in localStorage (`token`)
- Component-level state for UI state (pagination, search, selection, etc.)

### Styling Conventions

- Each page/component has a corresponding CSS file in the same directory
- CSS files use component-scoped class names (e.g., `boardpage-*`, `gamehub-*`)
- No CSS modules or styled-components
- Plain CSS with BEM-like naming conventions

## Code Patterns

### Page Components
Most page components follow this pattern:
1. Route parameters from `useParams()`
2. Navigation via `useNavigate()`
3. Local state management with `useState`
4. Data fetching in `useEffect`
5. Separate loading/error states
6. Pagination for list views

### Board System
The board system supports:
- Multiple board types (자유게시판, 공지게시판, 질답게시판)
- Rich text editing with Quill editor
- Image uploads and resizing
- Tag support
- Comment system with nested replies (parentId)
- Search functionality
- Admin features (post selection and deletion)

### Game System
The `/games` route provides a game hub with:
- Multiple mini-games: Flappy Bird, Breakout, Snake, Tetris, 2048
- Each game in its own subdirectory with dedicated component and styles
- Leaderboard system (separate page)

## Commit Message Convention

Follow this format based on `.github/ISSUE_TEMPLATE/commit-message.md`:

```
<타입>: <제목> (최대 50자)

1. 작업 내용 (필수)
2. 작업 이유 (선택)
3. 주요 변경 사항 (선택)
4. 관련 이슈 (선택)
```

**커밋 타입:**
- `feat`: 새로운 기능 추가
- `fix`: 버그 수정
- `docs`: 문서 수정
- `style`: 코드 포맷팅 (기능 변경 없음)
- `refactor`: 코드 리팩토링
- `test`: 테스트 코드 추가/수정
- `chore`: 빌드, 설정 파일 수정
- `perf`: 성능 개선

## Important Notes

- The app uses `process.env.PUBLIC_URL` for basename in BrowserRouter (GitHub Pages deployment)
- Mixed use of `.js` and `.jsx` extensions (be consistent with existing files in same directory)
- Some components (GameCard.jsx, Slider.jsx) are empty placeholders
- The project has LoginPage and SignupPage directories but uses AuthPage component for routing
