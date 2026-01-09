// // src/pages/SignupPage/SignupPage.tsx
// import React, { useState } from "react";
// import { useNavigate } from "react-router-dom";
// import "./SignupPage.css";
// import { authApi } from "../../utils/api";

// interface FieldErrors {
//   email?: string;
//   name?: string;
//   nickname?: string;
//   phone_number?: string;
//   age?: string;
//   password?: string;
//   confirmPassword?: string;
//   [key: string]: string | undefined;
// }

// const SignupPage: React.FC = () => {
//   const navigate = useNavigate();

//   // form state
//   const [email, setEmail] = useState<string>("");
//   const [name, setName] = useState<string>("");
//   const [nickname, setNickname] = useState<string>("");
//   const [phoneNumber, setPhoneNumber] = useState<string>("");
//   const [gender, setGender] = useState<string>("other");
//   const [age, setAge] = useState<string>("");
//   const [password, setPassword] = useState<string>("");
//   const [confirmPassword, setConfirmPassword] = useState<string>("");

//   const [loading, setLoading] = useState<boolean>(false);
//   const [errorMsg, setErrorMsg] = useState<string>("");
//   const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

//   const goToHome = () => navigate("/");
//   const handleLogin = () => navigate("/login");

//   const validate = (): FieldErrors => {
//     const errors: FieldErrors = {};

//     if (!email.trim()) errors.email = "이메일을 입력하세요.";
//     else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
//       errors.email = "유효한 이메일이 아닙니다.";

//     if (!name.trim()) errors.name = "이름을 입력하세요.";
//     if (!nickname.trim()) errors.nickname = "닉네임을 입력하세요.";
//     if (!phoneNumber.trim()) errors.phone_number = "전화번호를 입력하세요.";

//     const ageNum = Number(age);
//     if (!age || Number.isNaN(ageNum)) errors.age = "나이를 숫자로 입력하세요.";
//     else if (ageNum < 0 || ageNum > 130) errors.age = "유효한 나이를 입력하세요.";

//     if (!password) errors.password = "비밀번호를 입력하세요.";
//     if (password && (password.length < 8 || password.length > 16))
//       errors.password = "비밀번호는 8~16자여야 합니다.";
//     if (password && !/[*%^]/.test(password))
//       errors.password = "비밀번호에 최소 하나의 특수문자(*, %, ^ 등)를 포함하세요.";

//     if (password !== confirmPassword)
//       errors.confirmPassword = "비밀번호가 일치하지 않습니다.";

//     return errors;
//   };

//   const handleContinue = async () => {
//     setErrorMsg("");
//     setFieldErrors({});

//     const clientErrors = validate();
//     if (Object.keys(clientErrors).length > 0) {
//       setFieldErrors(clientErrors);
//       return;
//     }

//     const payload = {
//       email,
//       name,
//       nickname,
//       phone_number: phoneNumber,
//       gender,
//       age: Number(age),
//       password,
//     };

//     setLoading(true);
//     try {
//       // authApi 사용: auth 서비스(base)는 .env의 VITE_* 로 결정(프로젝트 설정에 따름)
//       const { status, data }: any = await authApi("/api/users/signup", {
//         method: "POST",
//         body: payload,
//       });

//       if (status === 201 || (status >= 200 && status < 300)) {
//         alert("회원가입이 완료되었습니다. 로그인 페이지로 이동합니다.");
//         navigate("/login");
//         return;
//       }

//       setErrorMsg(
//         data?.message ||
//           data?.detail ||
//           `회원가입에 실패했습니다. (status ${status || "?"})`
//       );
//     } catch (err: any) {
//       console.error("signup error:", err);
//       const status = err?.status;
//       const data = err?.data;

//       if (status === 422 && data) {
//         const serverFieldErrors: FieldErrors = {};

//         if (Array.isArray(data.detail)) {
//           data.detail.forEach((item: any) => {
//             const loc = Array.isArray(item.loc)
//               ? item.loc[item.loc.length - 1]
//               : item.loc;
//             const key = typeof loc === "string" ? loc : String(loc);
//             serverFieldErrors[key] = item.msg || item.message || "입력값 오류";
//           });
//         } else if (typeof data === "object") {
//           Object.assign(serverFieldErrors, data);
//         }

//         setFieldErrors(serverFieldErrors);
//         setErrorMsg("입력값을 확인하세요.");
//         return;
//       }

//       setErrorMsg(
//         data?.message ||
//           data?.detail ||
//           `회원가입에 실패했습니다. (status ${status || "?"})`
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="signup-page">
//       <main className="signup-container">
//         <div className="signup-box">
//           <div className="signup-image" />
//           <div className="signup-form">
//             <h2>CREATE AN ACCOUNT</h2>
//             <p className="sub-text">signup page for coala</p>

//             <label>ID (name)</label>
//             <input
//               value={name}
//               onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
//                 setName(e.target.value)
//               }
//               type="text"
//               placeholder="Your name"
//             />
//             {fieldErrors.name && (
//               <div className="field-error">{fieldErrors.name}</div>
//             )}

//             <label>NICKNAME</label>
//             <input
//               value={nickname}
//               onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
//                 setNickname(e.target.value)
//               }
//               type="text"
//               placeholder="nickname"
//             />
//             {fieldErrors.nickname && (
//               <div className="field-error">{fieldErrors.nickname}</div>
//             )}

//             <label>EMAIL</label>
//             <input
//               value={email}
//               onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
//                 setEmail(e.target.value)
//               }
//               type="email"
//               placeholder="example@mail.com"
//             />
//             {fieldErrors.email && (
//               <div className="field-error">{fieldErrors.email}</div>
//             )}

//             <label>PHONE</label>
//             <input
//               value={phoneNumber}
//               onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
//                 setPhoneNumber(e.target.value)
//               }
//               type="text"
//               placeholder="010-1234-5678"
//             />
//             {fieldErrors.phone_number && (
//               <div className="field-error">{fieldErrors.phone_number}</div>
//             )}

//             <label>GENDER</label>
//             <select
//               value={gender}
//               onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
//                 setGender(e.target.value)
//               }
//             >
//               <option value="other">Other</option>
//               <option value="male">Male</option>
//               <option value="female">Female</option>
//             </select>

//             <label>AGE</label>
//             <input
//               value={age}
//               onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
//                 setAge(e.target.value)
//               }
//               type="number"
//               placeholder="age"
//             />
//             {fieldErrors.age && (
//               <div className="field-error">{fieldErrors.age}</div>
//             )}

//             <label>PASSWORD</label>
//             <input
//               value={password}
//               onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
//                 setPassword(e.target.value)
//               }
//               type="password"
//               placeholder="include *,%,^ (8~16)"
//             />
//             {fieldErrors.password && (
//               <div className="field-error">{fieldErrors.password}</div>
//             )}

//             <label>CONFIRM PASSWORD</label>
//             <input
//               value={confirmPassword}
//               onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
//                 setConfirmPassword(e.target.value)
//               }
//               type="password"
//               placeholder=""
//             />
//             {fieldErrors.confirmPassword && (
//               <div className="field-error">{fieldErrors.confirmPassword}</div>
//             )}

//             {errorMsg && <div className="error-message">{errorMsg}</div>}

//             <button
//               className="continue-btn"
//               onClick={handleContinue}
//               disabled={loading}
//             >
//               {loading ? "Signing up..." : "CONTINUE"}
//             </button>

//             <div className="auth-links">
//               <button type="button" onClick={handleLogin} className="link-btn">
//                 Already have an account? Log in
//               </button>
//               <button type="button" onClick={goToHome} className="link-btn">
//                 Go to Home
//               </button>
//             </div>
//           </div>
//         </div>
//       </main>
//     </div>
//   );
// };

// export default SignupPage;
