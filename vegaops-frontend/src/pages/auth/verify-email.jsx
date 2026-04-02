import React, { useState, useEffect } from "react";
import {
  useNavigate,
  useSearchParams,
  useLocation,
  Link,
} from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { AuthLeftPanel } from "../../components/AuthLeftPanel";
import {
  EnvelopeIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ArrowPathIcon,
  ArrowLeftIcon,
} from "@heroicons/react/24/outline";
import "../../styles/SignupModern.css";

export function VerifyEmail() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { verifyEmail, resendVerification } = useAuth();

  const [email, setEmail] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [token, setToken] = useState("");

  useEffect(() => {
    const tokenParam = searchParams.get("token");
    const emailFromState = location.state?.email;

    if (emailFromState) {
      setEmail(emailFromState);
    }

    if (tokenParam) {
      setToken(tokenParam);
      handleVerifyEmail(tokenParam);
    }
  }, [searchParams, location]);

  const handleVerifyEmail = async (verificationToken) => {
    setVerifying(true);
    setMessage({ type: "", text: "" });

    try {
      const result = await verifyEmail(verificationToken);

      if (result.success) {
        setVerified(true);
        setMessage({
          type: "success",
          text: "Email verified successfully! Redirecting...",
        });
        setTimeout(() => {
          navigate("/auth/sign-in");
        }, 3000);
      } else {
        setMessage({
          type: "error",
          text: result.error || "Verification failed. The link may be expired.",
        });
      }
    } catch (error) {
      setMessage({
        type: "error",
        text: "An unexpected error occurred.",
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleResendVerification = async () => {
    if (!email) {
      setMessage({ type: "error", text: "Email is required." });
      return;
    }

    setResending(true);
    setMessage({ type: "", text: "" });

    try {
      const result = await resendVerification(email);
      if (result.success) {
        setMessage({ type: "success", text: "Verification email sent!" });
      } else {
        setMessage({
          type: "error",
          text: result.error || "Failed to resend.",
        });
      }
    } catch (error) {
      setMessage({ type: "error", text: "An unexpected error occurred." });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="modern-signup-container text-white">
      <AuthLeftPanel />

      <div className="right-panel">
        <div className="signup-form">
          <div className="text-center">
            {verified ? (
              <>
                <div className="mb-6 flex justify-center">
                  <CheckCircleIcon className="h-20 w-20 text-green-500" />
                </div>
                <h2>Email Verified!</h2>
                <p className="signup-subtitle mt-2">
                  Your email has been successfully verified. <br />
                  Redirecting you to sign in shortly.
                </p>
                <button
                  onClick={() => navigate("/auth/sign-in")}
                  className="submit-btn mt-8"
                >
                  Go to Sign In
                </button>
              </>
            ) : verifying ? (
              <>
                <div className="mb-6 flex justify-center">
                  <ArrowPathIcon className="text-vn-primary h-20 w-20 animate-spin" />
                </div>
                <h2>Verifying Email</h2>
                <p className="signup-subtitle mt-2">
                  Please wait while we confirm your activation link...
                </p>
              </>
            ) : (
              <>
                <div className="mb-6 flex justify-center">
                  <div className="bg-vn-primary/5 border-vn-primary/10 rounded-full border p-5">
                    <EnvelopeIcon className="text-vn-primary h-16 w-16" />
                  </div>
                </div>
                <h2>Verify Your Email</h2>
                <p className="signup-subtitle mt-2">
                  {email
                    ? `We've sent a confirmation link to ${email}`
                    : "Please check your inbox to activate your account."}
                </p>

                {message.text && (
                  <div
                    className={`mb-6 mt-4 flex items-center gap-2 rounded-lg border p-3 text-sm ${message.type === "error" ? "border-red-100 bg-red-50 text-red-600" : "border-green-100 bg-green-50 text-green-600"}`}
                  >
                    {message.type === "error" ? (
                      <ExclamationTriangleIcon className="h-5 w-5" />
                    ) : (
                      <CheckCircleIcon className="h-5 w-5" />
                    )}
                    <span>{message.text}</span>
                  </div>
                )}

                <div className="bg-slate-50 border-slate-100 mt-8 rounded-xl border p-5 text-left">
                  <p className="text-vn-text-muted mb-4 text-sm leading-relaxed">
                    Check your inbox and click the activation link to finish
                    setting up your account. Link expires in 24 hours.
                  </p>
                  <div className="border-slate-100 flex items-start gap-3 rounded-lg border bg-white p-3 text-xs shadow-sm">
                    <div className="bg-vn-primary/10 rounded p-1.5">💡</div>
                    <p className="text-slate-500 mt-1 italic">
                      If you don't see the email, check your spam or click
                      resend below.
                    </p>
                  </div>
                </div>

                <div className="mt-8 flex flex-col gap-4">
                  {email && (
                    <button
                      onClick={handleResendVerification}
                      disabled={resending}
                      className="auth-link text-vn-primary hover:text-vn-primary-dark flex items-center justify-center gap-2 border-none bg-transparent p-0 font-bold transition-all"
                    >
                      {resending ? (
                        <ArrowPathIcon className="h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowPathIcon className="h-4 w-4" />
                      )}
                      Resend Activation Email
                    </button>
                  )}
                  <Link
                    to="/auth/sign-in"
                    className="submit-btn inline-flex items-center gap-2 no-underline"
                  >
                    <ArrowLeftIcon className="h-5 w-5" /> Back to Sign In
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default VerifyEmail;
