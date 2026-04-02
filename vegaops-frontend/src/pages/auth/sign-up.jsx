import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { AuthLeftPanel } from "../../components/AuthLeftPanel";
import {
  EyeIcon,
  EyeSlashIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { loginRequest } from "../../config/msalConfig";
import { toast } from "react-hot-toast";
import { useMsalSafe } from "../../hooks/useMsalSafe";
import { useCapsLock } from "../../hooks/useCapsLock";
import { COUNTRY_CODES } from "../../data/countryCodes";
import { MICROSOFT_LOGO_URL } from "../../data/constants";
import "../../styles/SignupModern.css";

const MIN_PASSWORD_LENGTH = 8;
const ALLOWED_EMAIL_DOMAIN =
  import.meta.env.VITE_ALLOWED_EMAIL_DOMAIN || "veganext.com";

export default function SignUp() {
  const navigate = useNavigate();
  const { register, socialLogin } = useAuth();
  const { instance } = useMsalSafe();
  const { handleKeyEvent, handleFieldBlur, isActiveFor } = useCapsLock();

  const [formData, setFormData] = useState({
    username: "",
    firstName: "",
    lastName: "",
    email: "",
    phoneNumber: "",
    password: "",
    confirmPassword: "",
  });

  const [selectedCountry, setSelectedCountry] = useState(COUNTRY_CODES[0]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);

  const calculateStrength = (pass) => {
    let score = 0;
    if (pass.length > 7) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    setPasswordStrength(score);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let sanitized = value;

    switch (name) {
      case "firstName":
      case "lastName":
        sanitized = value.replace(/[^a-zA-Z\u00C0-\u00FF\s'-]/g, "");
        break;
      case "username":
        sanitized = value.replace(/[^a-zA-Z0-9._-]/g, "").toLowerCase();
        break;
      case "email":
        sanitized = value.replace(/[^a-zA-Z0-9.@_+-]/g, "").toLowerCase();
        break;
      case "phoneNumber":
        sanitized = value.replace(/[^0-9]/g, "");
        break;
      default:
        break;
    }

    setFormData((prev) => ({ ...prev, [name]: sanitized }));
    if (name === "password") calculateStrength(sanitized);
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.username.trim()) newErrors.username = "Username is required";
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else {
      const domainPattern = new RegExp(
        `^[^@]+@${ALLOWED_EMAIL_DOMAIN.replace(".", "\\.")}$`,
        "i",
      );
      if (!domainPattern.test(formData.email.trim())) {
        newErrors.email = `Only @${ALLOWED_EMAIL_DOMAIN} users can register`;
      }
    }
    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < MIN_PASSWORD_LENGTH) {
      newErrors.password = `Min ${MIN_PASSWORD_LENGTH} characters`;
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const fullPhone = `${selectedCountry.code}${formData.phoneNumber}`;
      const { confirmPassword, ...payload } = formData;
      const result = await register({ ...payload, phoneNumber: fullPhone });
      if (result.success) {
        navigate("/auth/pending-approval");
      } else {
        setErrors({ submit: result.error || "Registration failed" });
      }
    } catch (error) {
      setErrors({
        submit: error.response?.data?.message || "Registration failed",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider) => {
    if (provider === "microsoft") {
      if (!instance) {
        toast.error("Microsoft login is not available in this environment.");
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
          toast.success("Successfully registered/logged in with Microsoft!");
          navigate("/dashboard/home");
        } else {
          setErrors({ submit: result.error || "Microsoft signup failed" });
          toast.error(result.error || "Microsoft signup failed");
        }
      } catch (err) {
        console.error("Microsoft signup error:", err);
        if (
          err.errorCode === "user_cancelled" ||
          err.errorMessage?.includes("user_cancelled")
        ) {
          // User closed the popup
        } else if (err.errorMessage?.includes("AADSTS700016")) {
          toast.error(
            "Microsoft login is not configured for your organization. Please contact your administrator.",
          );
        } else if (err.name === "BrowserAuthError") {
          toast.error("Microsoft signup was interrupted. Please try again.");
        } else {
          toast.error("An error occurred during Microsoft signup");
        }
      } finally {
        setLoading(false);
      }
      return;
    }
  };

  const getStrengthLabel = () => {
    switch (passwordStrength) {
      case 1:
        return "Weak";
      case 2:
        return "Fair";
      case 3:
        return "Good";
      case 4:
        return "Strong";
      default:
        return "";
    }
  };

  return (
    <div className="modern-signup-container text-white">
      <AuthLeftPanel />

      <div className="right-panel">
        <div className="signup-form">
          <h2>Create Account</h2>
          <p className="signup-subtitle">
            Enter your details and join the VegaHelp Platform.
          </p>

          {errors.submit && <div className="alert-error">{errors.submit}</div>}

          <form onSubmit={handleSubmit}>
            <div className="mb-2 flex gap-4">
              <div className="input-group flex-1">
                <label>First Name</label>
                <div className="input-wrapper">
                  <input
                    type="text"
                    name="firstName"
                    placeholder="John"
                    value={formData.firstName}
                    onChange={handleChange}
                    onKeyDown={handleKeyEvent}
                    onBlur={handleFieldBlur}
                    required
                  />
                  {isActiveFor("firstName") && (
                    <div className="caps-lock-warning visible">
                      <ExclamationTriangleIcon className="h-4 w-4" /> Caps
                    </div>
                  )}
                </div>
              </div>
              <div className="input-group flex-1">
                <label>Last Name</label>
                <div className="input-wrapper">
                  <input
                    type="text"
                    name="lastName"
                    placeholder="Doe"
                    value={formData.lastName}
                    onChange={handleChange}
                    onKeyDown={handleKeyEvent}
                    onBlur={handleFieldBlur}
                    required
                  />
                  {isActiveFor("lastName") && (
                    <div className="caps-lock-warning visible">
                      <ExclamationTriangleIcon className="h-4 w-4" /> Caps
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="input-group">
              <label>Username</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  name="username"
                  placeholder="johndoe"
                  value={formData.username}
                  onChange={handleChange}
                  onKeyDown={handleKeyEvent}
                  onBlur={handleFieldBlur}
                  className={errors.username ? "input-error" : ""}
                  required
                />
                {isActiveFor("username") && (
                  <div className="caps-lock-warning visible">
                    <ExclamationTriangleIcon className="h-4 w-4" /> Caps
                  </div>
                )}
              </div>
              {errors.username && (
                <span className="error-text">{errors.username}</span>
              )}
            </div>

            <div className="input-group">
              <label>Email Address</label>
              <div className="input-wrapper">
                <input
                  type="email"
                  name="email"
                  placeholder="john@veganext.com"
                  value={formData.email}
                  onChange={handleChange}
                  onKeyDown={handleKeyEvent}
                  onBlur={handleFieldBlur}
                  className={errors.email ? "input-error" : ""}
                  required
                />
                {isActiveFor("email") && (
                  <div className="caps-lock-warning visible">
                    <ExclamationTriangleIcon className="h-4 w-4" /> Caps
                  </div>
                )}
              </div>
              {errors.email && (
                <span className="error-text">{errors.email}</span>
              )}
            </div>

            <div className="input-group">
              <label>Phone Number</label>
              <div className="flex gap-3">
                <div style={{ width: "120px" }}>
                  <select
                    value={`${selectedCountry.country}|${selectedCountry.code}`}
                    onChange={(e) => {
                      const [country, code] = e.target.value.split("|");
                      setSelectedCountry(
                        COUNTRY_CODES.find(
                          (c) => c.country === country && c.code === code,
                        ) || COUNTRY_CODES[0],
                      );
                    }}
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option
                        key={`${c.country}-${c.code}`}
                        value={`${c.country}|${c.code}`}
                      >
                        {c.flag} {c.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <input
                    type="tel"
                    name="phoneNumber"
                    placeholder="12345678"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    onKeyDown={(e) => {
                      if (
                        !/[0-9]/.test(e.key) &&
                        ![
                          "Backspace",
                          "Delete",
                          "Tab",
                          "ArrowLeft",
                          "ArrowRight",
                          "Home",
                          "End",
                        ].includes(e.key) &&
                        !e.ctrlKey &&
                        !e.metaKey
                      ) {
                        e.preventDefault();
                      }
                    }}
                    required
                  />
                </div>
              </div>
              {errors.phoneNumber && (
                <span className="error-text">{errors.phoneNumber}</span>
              )}
            </div>

            <div className="input-group">
              <label>Password</label>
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
              <div className="strength-meter">
                {[1, 2, 3, 4].map((level) => (
                  <div
                    key={level}
                    className={`strength-bar ${passwordStrength >= level ? "active" : ""}`}
                    data-level={passwordStrength}
                  />
                ))}
              </div>
              <span className="strength-text">{getStrengthLabel()}</span>
              {errors.password && (
                <span className="error-text">{errors.password}</span>
              )}
            </div>

            <div className="input-group">
              <label>Confirm Password</label>
              <div className="input-wrapper">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  placeholder="••••••••"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  onKeyDown={handleKeyEvent}
                  onBlur={handleFieldBlur}
                  className={errors.confirmPassword ? "input-error" : ""}
                  required
                />
                {isActiveFor("confirmPassword") && (
                  <div className="caps-lock-warning visible">
                    <ExclamationTriangleIcon className="h-4 w-4" /> Caps
                  </div>
                )}
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? (
                    <EyeSlashIcon className="h-5 w-5" />
                  ) : (
                    <EyeIcon className="h-5 w-5" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <span className="error-text">{errors.confirmPassword}</span>
              )}
            </div>

            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? (
                <span className="animate-pulse">Creating Account...</span>
              ) : (
                "Create Account"
              )}
            </button>

            <div className="social-login-divider">
              <span>Or join with</span>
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
              Already have an account? <Link to="/auth/sign-in">Sign In</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
