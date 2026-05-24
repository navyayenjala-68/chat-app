import { useState } from "react";
import { useNavigate } from "react-router-dom";

import API from "../services/api";

const initialForm = {
  username: "",
  email: "",
  password: "",
  resetToken: "",
};

function Login() {
  const navigate = useNavigate();
  const resetTokenFromUrl = new URLSearchParams(window.location.search).get(
    "resetToken"
  );

  const [mode, setMode] = useState(resetTokenFromUrl ? "reset" : "login");
  const [formData, setFormData] = useState({
    ...initialForm,
    resetToken: resetTokenFromUrl || "",
  });
  const [loading, setLoading] = useState(false);
  const [resetInfo, setResetInfo] = useState(
    resetTokenFromUrl
      ? {
          message: "Reset token loaded from link.",
        }
      : null
  );

  const isLogin = mode === "login";
  const isRegister = mode === "register";
  const isReset = mode === "reset";

  const title = isLogin
    ? "Welcome back"
    : isRegister
      ? "Create account"
      : resetInfo
        ? "Create new password"
        : "Forgot password";

  const buttonText = isLogin
    ? "Login"
    : isRegister
      ? "Sign Up"
      : resetInfo
        ? "Update Password"
        : "Get Reset Link";

  const loadingText = isLogin
    ? "Logging in..."
    : isRegister
      ? "Creating..."
      : resetInfo
        ? "Updating..."
        : "Creating link...";

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setFormData(initialForm);
    setResetInfo(null);
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const res = await API.post("/auth/login", {
          email: formData.email,
          password: formData.password,
        });

        localStorage.setItem("token", res.data.token);
        localStorage.setItem("user", JSON.stringify(res.data.user));

        navigate("/chat");
        return;
      }

      if (isRegister) {
        const res = await API.post("/auth/register", formData);

        alert(res.data.message);
        handleModeChange("login");
        return;
      }

      if (!resetInfo) {
        const res = await API.post("/auth/forgot-password", {
          email: formData.email,
        });

        setResetInfo(res.data);

        if (res.data.resetToken) {
          setFormData((currentForm) => ({
            ...currentForm,
            resetToken: res.data.resetToken,
          }));
        }

        alert(res.data.message);
        return;
      }

      const res = await API.post("/auth/reset-password", {
        token: formData.resetToken,
        password: formData.password,
      });

      alert(res.data.message);
      handleModeChange("login");
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f1ff] px-4 py-8 text-[#252131]">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-5xl items-center gap-8 md:grid-cols-[1fr_420px]">
        <section className="hidden md:block">
          <div className="mb-5 grid h-16 w-16 place-items-center rounded bg-[#c7b8ff] text-3xl font-bold text-white">
            C
          </div>
          <h1 className="max-w-xl text-5xl font-bold leading-tight">
            Chat with people instantly.
          </h1>
          <p className="mt-4 max-w-lg text-lg text-slate-600">
            Login, create a new account, or reset your password from one simple screen.
          </p>
        </section>

        <section className="rounded bg-white p-5 shadow-xl md:p-7">
          <div className="mb-6 grid grid-cols-3 rounded bg-[#f1eaff] p-1 text-sm font-semibold">
            <button
              type="button"
              onClick={() => handleModeChange("login")}
              className={`rounded px-3 py-2 ${
                isLogin ? "bg-white text-[#7c5cff] shadow-sm" : "text-slate-500"
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("register")}
              className={`rounded px-3 py-2 ${
                isRegister ? "bg-white text-[#7c5cff] shadow-sm" : "text-slate-500"
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("reset")}
              className={`rounded px-3 py-2 ${
                isReset ? "bg-white text-[#7c5cff] shadow-sm" : "text-slate-500"
              }`}
            >
              Forgot
            </button>
          </div>

          <h2 className="text-2xl font-bold">{title}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {isReset
              ? resetInfo
                ? "Paste your reset token and choose a new password."
                : "Enter your email to request a reset link."
              : "Use your email and password to continue."}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {isRegister && (
              <input
                type="text"
                name="username"
                placeholder="Username"
                className="w-full rounded border border-slate-200 px-4 py-3 outline-none focus:border-[#c7b8ff]"
                value={formData.username}
                onChange={handleChange}
                required
              />
            )}

            <input
              type="email"
              name="email"
              placeholder="Email"
              className="w-full rounded border border-slate-200 px-4 py-3 outline-none focus:border-[#c7b8ff]"
              value={formData.email}
              onChange={handleChange}
              disabled={isReset && Boolean(resetInfo)}
              required
            />

            {(!isReset || resetInfo) && (
              <input
                type="password"
                name="password"
                placeholder={isReset ? "New password" : "Password"}
                className="w-full rounded border border-slate-200 px-4 py-3 outline-none focus:border-[#c7b8ff]"
                value={formData.password}
                onChange={handleChange}
                minLength="6"
                required
              />
            )}

            {isReset && resetInfo && (
              <textarea
                name="resetToken"
                placeholder="Reset token"
                rows="3"
                className="w-full resize-none rounded border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#c7b8ff]"
                value={formData.resetToken}
                onChange={handleChange}
                required
              />
            )}

            {isReset && resetInfo?.resetLink && (
              <div className="rounded bg-[#f7f1ff] p-3 text-sm text-slate-600">
                Dev reset link:
                <a
                  href={resetInfo.resetLink}
                  className="ml-1 break-all font-semibold text-[#7c5cff]"
                >
                  {resetInfo.resetLink}
                </a>
              </div>
            )}

            {isLogin && (
              <button
                type="button"
                onClick={() => handleModeChange("reset")}
                className="text-sm font-semibold text-[#7c5cff]"
              >
                Forgot password?
              </button>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded bg-[#a78bfa] p-3 font-semibold text-white hover:bg-[#8b6ff0] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? loadingText : buttonText}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

export default Login;
