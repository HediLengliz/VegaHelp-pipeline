import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Typography, Button, Checkbox } from "@material-tailwind/react";
import {
  ArrowLeftIcon,
  KeyIcon,
  ClipboardDocumentIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/solid";
import { identityService } from "@/services/identityService";
import { toast } from "react-hot-toast";

export function IdentityResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const userId = searchParams.get("userId");
  const username = searchParams.get("username") || searchParams.get("email") || userId;
  const displayName = searchParams.get("displayName") || username;

  const [requirePasswordChange, setRequirePasswordChange] = useState(true);
  const [loading, setLoading] = useState(false);
  const [generatedPassword, setGeneratedPassword] = useState(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);

  const handleReset = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await identityService.resetPassword({
        userId,
        userIdentifier: username,
        generateTemporaryPassword: true,
        requireChange: requirePasswordChange,
        reason: "Password reset via management console",
      });
      setGeneratedPassword(result?.temporaryPassword || null);
      toast.success(`Password reset for ${username}`);
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || "Password reset failed.";
      const isNotLinked =
        msg.toLowerCase().includes("no azure ad link") ||
        msg.toLowerCase().includes("link ad account");
      setError(
        isNotLinked
          ? `${username} is not linked to Azure AD. Go back and use "Link AD Account" first.`
          : msg
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!generatedPassword) return;
    navigator.clipboard.writeText(generatedPassword).then(() => {
      setCopied(true);
      toast.success("Password copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
      <div className="max-w-lg mx-auto">
        {/* Back */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 mb-6 transition-colors"
        >
          <ArrowLeftIcon className="w-4 h-4" />
          Back to Identity
        </button>

        {/* Card */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-purple-600 to-violet-600 px-6 py-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <KeyIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <Typography variant="h5" className="text-white font-semibold">
                Reset Password
              </Typography>
              <Typography className="text-purple-100 text-sm">
                Azure AD — {displayName}
              </Typography>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {!generatedPassword ? (
              <>
                {/* User info */}
                <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                  <Typography className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">
                    Target User
                  </Typography>
                  <Typography className="text-gray-900 dark:text-gray-100 font-medium">
                    {displayName}
                  </Typography>
                  {username !== displayName && (
                    <Typography className="text-sm text-gray-500 dark:text-gray-400">
                      {username}
                    </Typography>
                  )}
                </div>

                {/* Options */}
                <div className="space-y-3">
                  <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Options
                  </Typography>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <Checkbox
                      checked={requirePasswordChange}
                      onChange={(e) => setRequirePasswordChange(e.target.checked)}
                      color="purple"
                      className="mt-0.5"
                    />
                    <div>
                      <Typography className="text-sm font-medium text-gray-800 dark:text-gray-200">
                        Require password change on next login
                      </Typography>
                      <Typography className="text-xs text-gray-500 dark:text-gray-400">
                        User must set a new password when they next sign in
                      </Typography>
                    </div>
                  </label>
                </div>

                {/* Info box */}
                <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-xl p-4">
                  <Typography className="text-sm text-purple-700 dark:text-purple-300">
                    A secure temporary password will be generated and shown to you once. Provide it to the user via a secure channel.
                  </Typography>
                </div>

                {/* Error */}
                {error && (
                  <div className="flex items-start gap-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
                    <ExclamationTriangleIcon className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                    <Typography className="text-sm text-red-700 dark:text-red-300">
                      {error}
                    </Typography>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <Button
                    variant="outlined"
                    color="gray"
                    onClick={() => navigate(-1)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    color="purple"
                    onClick={handleReset}
                    loading={loading ? true : undefined}
                    disabled={loading}
                    className="flex-1 flex items-center justify-center gap-2"
                  >
                    <KeyIcon className="w-4 h-4" />
                    Generate Password
                  </Button>
                </div>
              </>
            ) : (
              <>
                {/* Success state */}
                <div className="text-center py-2">
                  <div className="w-14 h-14 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-3">
                    <CheckCircleIcon className="w-8 h-8 text-green-500" />
                  </div>
                  <Typography variant="h6" className="text-gray-900 dark:text-gray-100 mb-1">
                    Password Reset
                  </Typography>
                  <Typography className="text-sm text-gray-500 dark:text-gray-400">
                    Temporary password for <strong>{displayName}</strong>
                  </Typography>
                </div>

                {/* Password display */}
                <div className="bg-gray-100 dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                  <code className="text-xl font-mono text-purple-600 dark:text-purple-400 break-all tracking-widest">
                    {generatedPassword}
                  </code>
                </div>

                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-3">
                  <Typography className="text-sm text-amber-700 dark:text-amber-300">
                    Copy this password now — it will not be shown again.
                  </Typography>
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outlined"
                    color="purple"
                    onClick={handleCopy}
                    className="flex-1 flex items-center justify-center gap-2"
                  >
                    {copied ? (
                      <CheckCircleIcon className="w-4 h-4" />
                    ) : (
                      <ClipboardDocumentIcon className="w-4 h-4" />
                    )}
                    {copied ? "Copied!" : "Copy Password"}
                  </Button>
                  <Button
                    color="purple"
                    onClick={() => navigate(-1)}
                    className="flex-1"
                  >
                    Done
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default IdentityResetPassword;