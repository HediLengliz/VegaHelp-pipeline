import React from "react";
import { Link } from "react-router-dom";
import { AuthLeftPanel } from "../../components/AuthLeftPanel";
import {
  ClockIcon,
  ArrowLeftIcon,
  EnvelopeIcon,
} from "@heroicons/react/24/outline";
import "../../styles/SignupModern.css";

export default function PendingApproval() {
  return (
    <div className="modern-signup-container text-white">
      <AuthLeftPanel />

      <div className="right-panel">
        <div className="signup-form">
          <div className="text-center">
            {/* Animated clock icon */}
            <div className="mb-6 flex justify-center">
              <div className="relative">
                <div className="rounded-full border border-amber-500/20 bg-amber-500/10 p-5">
                  <ClockIcon
                    className="h-16 w-16 text-amber-400"
                    style={{
                      animation:
                        "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
                    }}
                  />
                </div>
                {/* Orbiting dots */}
                <span className="absolute right-0 top-0 h-3 w-3 animate-ping rounded-full bg-amber-400" />
              </div>
            </div>

            <h2 className="mb-2 text-2xl font-bold">Awaiting Approval</h2>
            <p className="signup-subtitle mt-2">
              Your account has been created and is pending admin review.
            </p>

            <div className="bg-slate-50 border-slate-100 mt-8 space-y-4 rounded-xl border p-5 text-left">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-600">
                  1
                </div>
                <p className="text-slate-600 text-sm">
                  Your registration has been submitted successfully.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-600">
                  2
                </div>
                <p className="text-slate-600 text-sm">
                  An admin will review your account and grant access.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-600">
                  3
                </div>
                <p className="text-slate-600 text-sm">
                  You can sign in once your account has been approved.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-left">
              <EnvelopeIcon className="mt-0.5 h-5 w-5 shrink-0 text-blue-500" />
              <p className="text-sm text-blue-700">
                You&apos;ll receive a notification once your account is
                approved. In the meantime, please contact your system
                administrator if you have any questions.
              </p>
            </div>

            <div className="mt-8">
              <Link
                to="/auth/sign-in"
                className="submit-btn inline-flex items-center gap-2 no-underline"
              >
                <ArrowLeftIcon className="h-5 w-5" /> Back to Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
