// src/pages/SignupPage/SignupPage.js
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./SignupPage.css";

export default function SignupPage() {
  const navigate = useNavigate();

  // form state
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [gender, setGender] = useState("other"); // "male" | "female" | "other"
  const [age, setAge] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(""); // 일반 에러
  const [fieldErrors, setFieldErrors] = useState({}); // 서버/검증 필드별 에러

  const goToHome = () => navigate("/");
  const handleLogin = () => navigate("/login");
  const handleSignup = () => navigate("/signup");

  // 클라이언트측 간단 검증 (예시: 필수체크, 비밀번호 일치, 비밀번호 길이/특수문자 포함)
  const validate = () => {
    const errors = {};
    if (!email.trim()) errors.email = "이메일을 입력하세요.";
    // 간단 이메일 패턴 검사
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "유효한 이메일이 아닙니다.";

    if (!name.trim()) errors.name = "이름을 입력하세요.";
    if (!nickname.trim()) errors.nickname = "닉네임을 입력하세요.";
    if (!phoneNumber.trim()) errors.phone_number = "전화번호를 입력하세요.";

    const ageNum = Number(age);
    if (!age || Number.isNaN(ageNum)) errors.age = "나이를 숫자로 입력하세요.";
    else if (ageNum < 0 || ageNum > 130) errors.age = "유효한 나이를 입력하세요.";

    if (!password) errors.password = "비밀번호를 입력하세요.";
    // placeholder 기준: include *,%,^ (8~16)
    if (password && (password.length < 8 || password.length > 16))
      errors.password = "비밀번호는 8~16자여야 합니다.";
    if (password && !/[*%^]/.test(password))
      errors.password = "비밀번호에 최소 하나의 특수문자(*, %, ^ 등)를 포함하세요.";

    if (password !== confirmPassword) errors.confirmPassword = "비밀번호가 일치하지 않습니다.";

    return errors;
  };

  const handleContinue = async () => {
    setErrorMsg("");
    setFieldErrors({});

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const payload = {
      email,
      name,
      nickname,
      phone_number: phoneNumber,
      gender,
      age: Number(age),
      password
    };

    setLoading(true);
    try {
      const res = await fetch("/api/users/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 201 || (res.ok && res.status >= 200 && res.status < 300)) {
        // 성공: 보통 로그인 페이지로 이동시키거나 알림
        alert("회원가입이 완료되었습니다. 로그인 페이지로 이동합니다.");
        navigate("/login");
        return;
      }

      // 검증 에러(422) 등 필드별 에러를 처리
      if (res.status === 422 && data?.detail) {
        const serverFieldErrors = {};
        if (Array.isArray(data.detail)) {
          data.detail.forEach(item => {
            const loc = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : "field";
            const key = typeof loc === "string" ? loc : String(loc);
            serverFieldErrors[key] = item.msg || item.message || "입력값 오류";
          });
        } else if (typeof data === "object") {
          Object.assign(serverFieldErrors, data);
        }
        setFieldErrors(serverFieldErrors);
        setErrorMsg("입력값을 확인하세요.");
        return;
      }

      // 기타 에러
      setErrorMsg(data?.message || data?.detail || `회원가입에 실패했습니다. (status ${res.status})`);
    } catch (err) {
      console.error("signup error:", err);
      setErrorMsg("서버에 연결할 수 없습니다. 나중에 다시 시도하세요.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <main className="signup-container">
        <div className="signup-box">
          <div className="signup-image" />
          <div className="signup-form">
            <h2>CREATE AN ACCOUNT</h2>
            <p className="sub-text">signup page for coala</p>

            <label>ID (name)</label>
            <input value={name} onChange={e => setName(e.target.value)} type="text" placeholder="Your name" />
            {fieldErrors.name && <div className="field-error">{fieldErrors.name}</div>}

            <label>NICKNAME</label>
            <input value={nickname} onChange={e => setNickname(e.target.value)} type="text" placeholder="nickname" />
            {fieldErrors.nickname && <div className="field-error">{fieldErrors.nickname}</div>}

            <label>EMAIL</label>
            <input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="example@mail.com" />
            {fieldErrors.email && <div className="field-error">{fieldErrors.email}</div>}

            <label>PHONE</label>
            <input value={phoneNumber} onChange={e => setPhoneNumber(e.target.value)} type="text" placeholder="010-1234-5678" />
            {fieldErrors.phone_number && <div className="field-error">{fieldErrors.phone_number}</div>}

            <label>GENDER</label>
            <select value={gender} onChange={e => setGender(e.target.value)}>
              <option value="other">Other</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>

            <label>AGE</label>
            <input value={age} onChange={e => setAge(e.target.value)} type="number" placeholder="age" />
            {fieldErrors.age && <div className="field-error">{fieldErrors.age}</div>}

            <label>PASSWORD</label>
            <input value={password} onChange={e => setPassword(e.target.value)} type="password" placeholder="include *,%,^ (8~16)" />
            {fieldErrors.password && <div className="field-error">{fieldErrors.password}</div>}

            <label>CONFIRM PASSWORD</label>
            <input value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} type="password" placeholder="" />
            {fieldErrors.confirmPassword && <div className="field-error">{fieldErrors.confirmPassword}</div>}

            {errorMsg && <div className="error-message">{errorMsg}</div>}

            <button className="continue-btn" onClick={handleContinue} disabled={loading}>
              {loading ? "Signing up..." : "CONTINUE"}
            </button>

            <div className="auth-links">
              <button type="button" onClick={handleLogin} className="link-btn">Already have an account? Log in</button>
              <button type="button" onClick={goToHome} className="link-btn">Go to Home</button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
