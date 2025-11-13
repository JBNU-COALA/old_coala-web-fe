// src/pages/AuthPage/AuthPage.tsx
import React, { useState, ChangeEvent, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import "./AuthPage.css";
import { authApi } from "../../utils/api";


type AuthMode = "login" | "signup";

interface AuthPageProps {}

const AuthPage: React.FC<AuthPageProps> = () => {
  const [mode, setMode] = useState<AuthMode>("login");
  const isSignup = mode === "signup";

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="progress-bar" />
        {isSignup ? (
          <SignupForm onSwitch={() => setMode("login")} />
        ) : (
          <LoginForm onSwitch={() => setMode("signup")} />
        )}
      </div>
    </div>
  );
};

export default AuthPage;

/* ----------------- LoginForm ----------------- */

interface LoginFormProps {
  onSwitch: () => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onSwitch }) => {
  const navigate = useNavigate();
  const [username, setUsername] = useState<string>(""); // API expects "username"
  const [password, setPassword] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append("grant_type", "password");
      params.append("username", username);
      params.append("password", password);

      const { status, data } = await authApi("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: params.toString(),
        rawBody: true,
      });

      const token: string | null =
        data?.access_token || data?.token || null;
      const tokenType: string = data?.token_type || "bearer";

      if (!token) {
        const msg =
          data?.message || JSON.stringify(data) || `로그인 실패 (status ${status})`;
        throw new Error(msg || "서버가 토큰을 반환하지 않았습니다.");
      }

      localStorage.setItem("token", token);
      localStorage.setItem("token_type", tokenType);

      try {
        const meRes = await authApi("/api/users/me", { method: "GET" });
        if (meRes && meRes.data) {
          const me = meRes.data as any;
          if (me.role) {
            localStorage.setItem("role", me.role);
          } else if (me.roles && Array.isArray(me.roles) && me.roles.length > 0) {
            localStorage.setItem("role", me.roles[0]);
          } else {
            localStorage.setItem("role", "user");
          }
        } else {
          localStorage.setItem("role", "user");
        }
      } catch {
        localStorage.setItem("role", "user");
      }

      navigate("/");
    } catch (err: any) {
      console.error("login error:", err);
      const msg =
        err?.message ||
        (err?.data && JSON.stringify(err.data)) ||
        "로그인 중 오류가 발생했습니다.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="form-area" onSubmit={handleLogin}>
      {error && <div className="error">{error}</div>}
      <h1>로그인</h1>
      <p className="sub-text">코알라 로그인 페이지</p>

      <label>아이디 (이메일 또는 username)</label>
      <input
        type="text"
        value={username}
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          setUsername(e.target.value)
        }
        placeholder="아이디를 입력하세요"
        required
      />

      <label>비밀번호</label>
      <input
        type="password"
        value={password}
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          setPassword(e.target.value)
        }
        placeholder="비밀번호를 입력하세요"
        required
      />

      <button type="submit" className="btn primary" disabled={loading}>
        {loading ? "로그인중..." : "로그인"}
      </button>
      <button
        type="button"
        className="btn outline"
        onClick={onSwitch}
        disabled={loading}
      >
        회원가입 하기
      </button>
    </form>
  );
};

/* ----------------- SignupForm ----------------- */

interface SignupFormProps {
  onSwitch: () => void;
}

interface SignupFormState {
  email: string;
  name: string;
  nickname: string;
  phone_number: string;
  gender: "male" | "female" | "other";
  age: string; // 입력은 문자열
  password: string;
  confirmPassword: string;
}

const SignupForm: React.FC<SignupFormProps> = ({ onSwitch }) => {
  const navigate = useNavigate();
  const [form, setForm] = useState<SignupFormState>({
    email: "",
    name: "",
    nickname: "",
    phone_number: "",
    gender: "other",
    age: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleSignUp = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      setError("비밀번호가 일치하지 않습니다.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        email: form.email,
        name: form.name,
        nickname: form.nickname,
        phone_number: form.phone_number,
        gender: form.gender,
        age: parseInt(form.age, 10),
        password: form.password,
      };

      const { status, data } = await authApi("/api/users/signup", {
        method: "POST",
        body: payload,
      });

      if (status === 201 || (status >= 200 && status < 300)) {
        alert("회원가입이 완료되었습니다. 로그인 페이지로 이동합니다.");
        navigate("/login");
        return;
      }

      throw new Error(data?.message || `회원가입 실패 (status ${status})`);
    } catch (err: any) {
      console.error("signup error:", err);
      let msg = err?.message || "회원가입 중 오류가 발생했습니다.";
      if (err?.data && Array.isArray(err.data?.detail)) {
        msg = err.data.detail
          .map((d: any) => d.msg || JSON.stringify(d))
          .join("; ");
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="form-area" onSubmit={handleSignUp}>
      {error && <div className="error">{error}</div>}
      <h1>계정 만들기</h1>
      <p className="sub-text">코알라 회원가입 페이지</p>

      <label>아이디(이메일)</label>
      <input
        type="email"
        name="email"
        value={form.email}
        onChange={handleChange}
        placeholder="example@mail.com"
        required
      />

      <label>이름</label>
      <input
        type="text"
        name="name"
        value={form.name}
        onChange={handleChange}
        placeholder="이준영"
        required
      />

      <label>별명</label>
      <input
        type="text"
        name="nickname"
        value={form.nickname}
        onChange={handleChange}
        placeholder="넉살"
        required
      />

      <label>전화번호</label>
      <input
        type="tel"
        name="phone_number"
        value={form.phone_number}
        onChange={handleChange}
        placeholder="010-1234-5678"
        required
      />

      <label>성별</label>
      <select
        name="gender"
        value={form.gender}
        onChange={handleChange}
      >
        <option value="male">남성</option>
        <option value="female">여성</option>
        <option value="other">기타</option>
      </select>

      <label>나이</label>
      <input
        type="number"
        name="age"
        value={form.age}
        onChange={handleChange}
        placeholder="17"
        required
      />

      <label>비밀번호</label>
      <input
        type="password"
        name="password"
        value={form.password}
        onChange={handleChange}
        placeholder="비밀번호를 입력하세요"
        required
      />

      <label>비밀번호 확인</label>
      <input
        type="password"
        name="confirmPassword"
        value={form.confirmPassword}
        onChange={handleChange}
        placeholder="비밀번호를 다시 입력하세요"
        required
      />

      <button type="submit" className="btn primary" disabled={loading}>
        {loading ? "생성중..." : "계정 생성"}
      </button>
      <button
        type="button"
        className="btn outline"
        onClick={onSwitch}
        disabled={loading}
      >
        로그인 하기
      </button>
    </form>
  );
};
