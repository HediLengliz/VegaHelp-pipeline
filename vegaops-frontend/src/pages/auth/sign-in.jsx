import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { AuthLeftPanel } from "../../components/AuthLeftPanel";
import { MfaLogin } from "../../components/mfa/MfaLogin";
import {
  EyeIcon,
  EyeSlashIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { loginRequest } from "../../config/msalConfig";
import { toast } from "react-hot-toast";
import { useMsalSafe } from "../../hooks/useMsalSafe";
import { useCapsLock } from "../../hooks/useCapsLock";
import { MICROSOFT_LOGO_URL } from "../../data/constants";
import "../../styles/SignupModern.css";

export default function SignIn() {
  const navigate = useNavigate();
  const {
    login,
    socialLogin,
    mfaPending,
    mfaToken,
    mfaRememberMe,
    cancelMfaLogin,
  } = useAuth();
  const { instance } = useMsalSafe();

  const [formData, setFormData] = useState({
    usernameOrEmail: "",
    password: "",
    rememberMe: false,
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { handleKeyEvent, handleFieldBlur, isActiveFor } = useCapsLock();

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.usernameOrEmail.trim())
      newErrors.usernameOrEmail = "Username or email is required";
    if (!formData.password) newErrors.password = "Password is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const result = await login({
        usernameOrEmail: formData.usernameOrEmail,
        password: formData.password,
        rememberMe: formData.rememberMe,
      });

      if (result.success) {
        navigate("/dashboard/home");
      } else if (result.requiresMfa) {
        // MFA verification required - the auth context will handle the state
        toast.success("Password verified. Please complete 2FA verification.");
      } else {
        const errorMsg = result.error || "Invalid credentials";
        const isPending = errorMsg.toLowerCase().includes("pending");
        setErrors({ submit: errorMsg, isPending });
        if (!isPending) toast.error(errorMsg);
      }
    } catch (error) {
      setErrors({ submit: "An unexpected error occurred" });
      toast.error("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider) => {
    if (provider === "microsoft") {
      if (!instance) {
        toast.error(
          "Microsoft login is not available in this environment. Please use Google or email login.",
        );
        return;
      }
      setLoading(true);
      try {
        const loginResponse = await instance.loginPopup(loginRequest);
        const result = await socialLogin(
          "MICROSOFT",
          loginResponse.accessToken,
        );

        if (result.success) {
          toast.success("Successfully logged in with Microsoft!");
          navigate("/dashboard/home");
        } else if (result.requiresMfa) {
          toast.success("Please complete 2FA verification.");
        } else {
          setErrors({ submit: result.error || "Microsoft login failed" });
          toast.error(result.error || "Microsoft login failed");
        }
      } catch (err) {
        console.error("Microsoft login error:", err);
        if (
          err.errorCode === "user_cancelled" ||
          err.errorMessage?.includes("user_cancelled")
        ) {
          // User closed the popup - no error needed
        } else if (err.errorMessage?.includes("AADSTS700016")) {
          toast.error(
            "Microsoft login is not configured for your organization. Please contact your administrator.",
          );
        } else if (err.name === "BrowserAuthError") {
          toast.error("Microsoft login was interrupted. Please try again.");
        } else {
          toast.error("An error occurred during Microsoft login");
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    toast.error(`${provider} login is not available yet.`);
  };

  // Show MFA verification screen if MFA is pending
  if (mfaPending) {
    return (
      <MfaLogin
        tempToken={mfaToken}
        rememberMe={mfaRememberMe}
        onCancel={() => {
          cancelMfaLogin();
          setErrors({ submit: "Login cancelled. Please try again." });
        }}
      />
    );
  }

  return (
    <div className="modern-signup-container text-white">
      <AuthLeftPanel />

      <div className="right-panel">
        <div className="signup-form">
          <h2>Welcome Back</h2>
          <p className="signup-subtitle">
            Welcome back! Please enter your details.
          </p>

          {errors.submit && !errors.isPending && (
            <div className="alert-error">{errors.submit}</div>
          )}
          {errors.isPending && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <svg
                className="mt-0.5 h-5 w-5 shrink-0 text-amber-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span>{errors.submit}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label>Username or Email</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  name="usernameOrEmail"
                  placeholder="Enter your username or email"
                  value={formData.usernameOrEmail}
                  onChange={handleChange}
                  onKeyDown={handleKeyEvent}
                  onBlur={handleFieldBlur}
                  className={errors.usernameOrEmail ? "input-error" : ""}
                  required
                />
                {isActiveFor("usernameOrEmail") && (
                  <div className="caps-lock-warning visible">
                    <ExclamationTriangleIcon className="h-4 w-4" /> Caps
                  </div>
                )}
              </div>
              {errors.usernameOrEmail && (
                <span className="error-text">{errors.usernameOrEmail}</span>
              )}
            </div>

            <div className="input-group">
              <div className="mb-2 flex justify-between">
                <label className="mb-0">Password</label>
                <Link
                  to="/auth/forgot-password"
                  text="xs"
                  className="text-vn-primary-light text-xs transition-colors hover:text-white"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="input-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  onKeyDown={handleKeyEvent}
                  onBlur={handleFieldBlur}
                  className={errors.password ? "input-error" : ""}
                  required
                />
                {isActiveFor("password") && (
                  <div className="caps-lock-warning visible">
                    <ExclamationTriangleIcon className="h-4 w-4" /> Caps
                  </div>
                )}
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeSlashIcon className="h-5 w-5" />
                  ) : (
                    <EyeIcon className="h-5 w-5" />
                  )}
                </button>
              </div>
              {errors.password && (
                <span className="error-text">{errors.password}</span>
              )}
            </div>

            <div className="mb-6 flex items-center gap-2">
              <input
                type="checkbox"
                name="rememberMe"
                id="rememberMe"
                checked={formData.rememberMe}
                onChange={handleChange}
                className="bg-slate-100 border-slate-300 checked:bg-vn-primary h-4 w-4 rounded border transition-all"
              />
              <label
                htmlFor="rememberMe"
                className="text-vn-text-muted mb-0 cursor-pointer text-xs"
              >
                Remember for 30 days
              </label>
            </div>

            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? (
                <span className="animate-pulse">Signing in...</span>
              ) : (
                "Sign In"
              )}
            </button>

            <div className="social-login-divider">
              <span>Or continue with</span>
            </div>

            <div className="social-login-grid">
              <button
                type="button"
                className="social-btn"
                onClick={() => handleSocialLogin("microsoft")}
              >
                <img
                  src={MICROSOFT_LOGO_URL}
                  alt="Microsoft"
                  className="h-5 w-5"
                />
                <span>Microsoft</span>
              </button>
            </div>

            <div className="form-footer">
              Don&apos;t have an account?{" "}
              <Link to="/auth/sign-up">Sign Up</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
