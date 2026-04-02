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
  const username =
    searchParams.get("username") || searchParams.get("email") || userId;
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
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Password reset failed.";
      const isNotLinked =
        msg.toLowerCase().includes("no azure ad link") ||
        msg.toLowerCase().includes("link ad account");
      setError(
        isNotLinked
          ? `${username} is not linked to Azure AD. Go back and use "Link AD Account" first.`
          : msg,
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
    <div className="dark:bg-gray-950 min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-lg">
        {/* Back */}
        <button
          onClick={() => navigate(-1)}
          className="mb-6 flex items-center gap-2 text-sm text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Back to Identity
        </button>

        {/* Card */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          {/* Header */}
          <div className="to-violet-600 flex items-center gap-3 bg-gradient-to-r from-purple-600 px-6 py-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
              <KeyIcon className="h-5 w-5 text-white" />
            </div>
            <div>
              <Typography variant="h5" className="font-semibold text-white">
                Reset Password
              </Typography>
              <Typography className="text-sm text-purple-100">
                Azure AD — {displayName}
              </Typography>
            </div>
          </div>

          <div className="space-y-6 p-6">
            {!generatedPassword ? (
              <>
                {/* User info */}
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                  <Typography className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Target User
                  </Typography>
                  <Typography className="font-medium text-gray-900 dark:text-gray-100">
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
                  <label className="flex cursor-pointer items-start gap-3">
                    <Checkbox
                      checked={requirePasswordChange}
                      onChange={(e) =>
                        setRequirePasswordChange(e.target.checked)
                      }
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
                <div className="rounded-xl border border-purple-200 bg-purple-50 p-4 dark:border-purple-800 dark:bg-purple-900/20">
                  <Typography className="text-sm text-purple-700 dark:text-purple-300">
                    A secure temporary password will be generated and shown to
                    you once. Provide it to the user via a secure channel.
                  </Typography>
                </div>

                {/* Error */}
                {error && (
                  <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
                    <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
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
                    className="flex flex-1 items-center justify-center gap-2"
                  >
                    <KeyIcon className="h-4 w-4" />
                    Generate Password
                  </Button>
                </div>
              </>
            ) : (
              <>
                {/* Success state */}
                <div className="py-2 text-center">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
                    <CheckCircleIcon className="h-8 w-8 text-green-500" />
                  </div>
                  <Typography
                    variant="h6"
                    className="mb-1 text-gray-900 dark:text-gray-100"
                  >
                    Password Reset
                  </Typography>
                  <Typography className="text-sm text-gray-500 dark:text-gray-400">
                    Temporary password for <strong>{displayName}</strong>
                  </Typography>
                </div>

                {/* Password display */}
                <div className="rounded-xl border border-gray-200 bg-gray-100 p-4 dark:border-gray-700 dark:bg-gray-800">
                  <code className="font-mono break-all text-xl tracking-widest text-purple-600 dark:text-purple-400">
                    {generatedPassword}
                  </code>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-900/20">
                  <Typography className="text-sm text-amber-700 dark:text-amber-300">
                    Copy this password now — it will not be shown again.
                  </Typography>
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outlined"
                    color="purple"
                    onClick={handleCopy}
                    className="flex flex-1 items-center justify-center gap-2"
                  >
                    {copied ? (
                      <CheckCircleIcon className="h-4 w-4" />
                    ) : (
                      <ClipboardDocumentIcon className="h-4 w-4" />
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
