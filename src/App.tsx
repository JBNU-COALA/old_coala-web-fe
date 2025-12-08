// src/App.tsx
import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Header from "./components/Header";
import MainPage from "./pages/MainPage/MainPage";
import AuthPage from "./pages/AuthPage/AuthPage";
import IntroducePage from "./pages/IntroducePage/IntroducePage";
import BoardPage from "./pages/BoardPage/BoardPage";
import ArticleDetail from "./pages/BoardPage/ArticleDetail";
import WritePostPage from "./pages/WritePostPage/WritePostPage";
import GameHubLayout from "./pages/GamePage/GameHubLayout";
import MemberPage from "./pages/MemberPage/MemberPage";
import ProblemPage from "./pages/ProblemPage/ProblemPage";
import ProblemDetailPage from "./pages/ProblemPage/ProblemDetailPage";


const App: React.FC = () => {
  return (
    <BrowserRouter basename={process.env.PUBLIC_URL}>
      <Header />

      <Routes>
        <Route path="/" element={<MainPage />} />

        <Route path="/login" element={<AuthPage />} />
        <Route path="/signup" element={<AuthPage />} />

        <Route path="/introduce" element={<IntroducePage />} />

        <Route path="/board/:board" element={<BoardPage />} />
        <Route path="/board/:board/write" element={<WritePostPage />} />
        <Route
          path="/board/:board/edit/:id"
          element={<WritePostPage />} // 또는 EditPostPage
        />
        <Route path="/board/:board/:id" element={<ArticleDetail />} />

        <Route path="/games" element={<GameHubLayout />} />
        <Route path="/member" element={<MemberPage />} />
        <Route path="/problems" element={<ProblemPage />} />
        <Route path="/problems/:problemId" element={<ProblemDetailPage />} />

        <Route path="*" element={<h2>페이지를 찾을 수 없습니다.</h2>} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
