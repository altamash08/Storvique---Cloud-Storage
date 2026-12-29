import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LockIcon, MailIcon, UserIcon } from "lucide-react";

import { Input } from "../components/ui/Input";
import { Button } from "../components/ui/Button";
import { useApp } from "../context/AppContext";
import axios from "../config/api";

const Login = ({ mode: initialMode = "login" }) => {
  const isRegister = initialMode === "register";

  const navigate = useNavigate();
  const { login, register } = useApp();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [isLoading, setIsLoading] = useState(false);
  const [currentMode, setCurrentMode] = useState("login");

  const updateField = (key, value) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  // Forgot Password Handler
  const forgotPasswordHandler = async () => {
    try {
      const response = await axios.post("/api/auth/forgot-password", {
        email: form.email,
      });

      window.alert(
        response.data.message || "Password reset link has been sent.",
      );

      setCurrentMode("login");
    } catch (error) {
      window.alert(
        error.response?.data?.message ||
          "Error sending password reset request. Please try again.",
      );
    }
  };

  // Form Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isLoading) return;

    setIsLoading(true);

    try {
      if (currentMode === "forgot-password") {
        await forgotPasswordHandler();
        return;
      }

      let ok = false;

      if (isRegister) {
        ok = await register(form.name, form.email, form.password);
      } else {
        ok = await login(form.email, form.password);
      }

      if (ok) {
        navigate("/");
      }
    } catch (error) {
      console.error("Authentication error:", error);
      window.alert(
        error.response?.data?.message ||
          "Something went wrong. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Left Panel */}
      <div className="md:w-1/2 p-6 md:p-12 bg-black text-white border-b-4 md:border-b-0 md:border-r-4 border-white flex flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(#22c55e_1px,transparent_1px)] [background-size:16px_16px]" />

        {/* Logo */}
        <div className="relative z-10 flex items-center justify-between border-b-2 border-white/20 pb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[var(--brutalist-accent)] text-black border-2 border-white">
              <img
                src="/logo.svg"
                alt="Storvique Logo"
                className="size-6 brightness-0"
              />
            </div>

            <span className="text-2xl font-black uppercase tracking-widest text-white">
              STORVIQUE
            </span>
          </div>

          <div className="hidden sm:block px-3 py-1 bg-white/10 border border-white/30 text-[10px] font-mono tracking-widest uppercase text-green-400">
            SYS.V2.6
          </div>
        </div>

        {/* Hero Section */}
        <div className="relative z-10 my-auto py-12 space-y-6">
          <div className="inline-block px-3 py-1 bg-[var(--brutalist-accent)] text-black font-bold text-xs uppercase tracking-widest border-2 border-black">
            ENTERPRISE GRADE
          </div>

          <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tighter leading-none">
            SECURE. SIMPLE. <br />
            <span className="text-[var(--brutalist-accent)] underline decoration-white decoration-4 underline-offset-8">
              BEYOND STORAGE.
            </span>
          </h2>

          <p className="text-sm font-mono text-gray-300 max-w-md leading-relaxed border-l-2 border-[var(--brutalist-accent)] pl-4 py-1">
            Zero-compromise cloud infrastructure for your files. Encrypted,
            lightning fast, and ready anywhere.
          </p>
        </div>

        {/* Footer */}
        <div className="relative z-10 pt-6 border-t-2 border-white/20 flex items-center justify-between text-xs font-mono text-gray-400 uppercase tracking-widest">
          <span>© 2026 Altamash Rezaan all rights reserved.</span>

          <span className="flex items-center gap-2">
            <span className="size-2 bg-[var(--brutalist-accent)] animate-pulse" />
            ONLINE
          </span>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="md:w-1/2 bg-white p-4 md:p-8 flex items-center justify-center">
        <div className="w-full max-w-md">
          {/* Heading */}
          <div className="mb-8">
            <h3 className="text-2xl font-bold uppercase tracking-tight mb-2">
              {currentMode === "forgot-password"
                ? "Reset Password"
                : isRegister
                  ? "Create an account"
                  : "Welcome back"}
            </h3>

            <p className="text-sm">
              {currentMode === "forgot-password"
                ? "Enter your email address to receive a password reset link."
                : isRegister
                  ? "Enter your details below to get started with 1 GB free storage"
                  : "Enter your credentials to access your Drive"}
            </p>
          </div>

          {/* Main Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name */}
            {isRegister && (
              <Input
                label="Full Name"
                icon={UserIcon}
                placeholder="John Doe"
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                required
              />
            )}

            {/* Email */}
            <Input
              label="Email Address"
              type="email"
              icon={MailIcon}
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              required
            />

            {/* Password */}
            {currentMode !== "forgot-password" && (
              <Input
                label="Password"
                type="password"
                icon={LockIcon}
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => updateField("password", e.target.value)}
                required
                showPassword
              />
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              className="w-full"
              isLoading={isLoading}
              disabled={isLoading}
            >
              <span className="font-bold text-base uppercase tracking-wide">
                {currentMode === "forgot-password"
                  ? "Send Reset Link"
                  : isRegister
                    ? "Register Account"
                    : "Sign In"}
              </span>
            </Button>
          </form>

          {/* Footer Links */}
          <div className="text-center pt-8 border-t-2 mt-8">
            {currentMode === "forgot-password" ? (
              <button
                type="button"
                onClick={() => setCurrentMode("login")}
                className="text-sm text-[var(--brutalist-accent)] font-bold hover:underline"
              >
                Back to Login
              </button>
            ) : isRegister ? (
              <p className="text-sm">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="text-[var(--brutalist-accent)] font-bold hover:underline"
                >
                  Sign in here
                </Link>
              </p>
            ) : (
              <>
                <p className="text-sm">
                  Don't have an account yet?{" "}
                  <Link
                    to="/register"
                    className="text-[var(--brutalist-accent)] font-bold hover:underline"
                  >
                    Create account
                  </Link>
                </p>

                <p className="text-sm mt-3">
                  <button
                    type="button"
                    onClick={() => setCurrentMode("forgot-password")}
                    className="text-[var(--brutalist-accent)] font-bold hover:underline"
                  >
                    Forgot Password?
                  </button>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
