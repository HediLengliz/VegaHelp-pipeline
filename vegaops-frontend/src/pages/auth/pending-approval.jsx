import React from 'react';
import { Link } from 'react-router-dom';
import { AuthLeftPanel } from '../../components/AuthLeftPanel';
import { ClockIcon, ArrowLeftIcon, EnvelopeIcon } from '@heroicons/react/24/outline';
import '../../styles/SignupModern.css';

export default function PendingApproval() {
  return (
    <div className="modern-signup-container text-white">
      <AuthLeftPanel />

      <div className="right-panel">
        <div className="signup-form">
          <div className="text-center">
            {/* Animated clock icon */}
            <div className="flex justify-center mb-6">
              <div className="relative">
                <div className="p-5 bg-amber-500/10 rounded-full border border-amber-500/20">
                  <ClockIcon className="h-16 w-16 text-amber-400" style={{ animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }} />
                </div>
                {/* Orbiting dots */}
                <span className="absolute top-0 right-0 h-3 w-3 rounded-full bg-amber-400 animate-ping" />
              </div>
            </div>

            <h2 className="text-2xl font-bold mb-2">Awaiting Approval</h2>
            <p className="signup-subtitle mt-2">
              Your account has been created and is pending admin review.
            </p>

            <div className="mt-8 p-5 bg-slate-50 rounded-xl border border-slate-100 text-left space-y-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0 h-6 w-6 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 text-xs font-bold">1</div>
                <p className="text-sm text-slate-600">Your registration has been submitted successfully.</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0 h-6 w-6 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 text-xs font-bold">2</div>
                <p className="text-sm text-slate-600">An admin will review your account and grant access.</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0 h-6 w-6 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 text-xs font-bold">3</div>
                <p className="text-sm text-slate-600">You can sign in once your account has been approved.</p>
              </div>
            </div>

            <div className="mt-6 flex items-start gap-3 p-4 bg-blue-50 rounded-xl border border-blue-100 text-left">
              <EnvelopeIcon className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
              <p className="text-sm text-blue-700">
                You&apos;ll receive a notification once your account is approved. In the meantime, please contact your system administrator if you have any questions.
              </p>
            </div>

            <div className="mt-8">
              <Link to="/auth/sign-in" className="submit-btn no-underline inline-flex items-center gap-2">
                <ArrowLeftIcon className="h-5 w-5" /> Back to Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
