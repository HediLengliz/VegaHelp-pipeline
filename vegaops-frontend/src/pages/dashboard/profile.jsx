import { useState, useEffect, useRef } from "react";
import {
  Typography,
  Button,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Input,
  Chip,
  Switch,
} from "@material-tailwind/react";
import {
  PencilIcon,
  UserIcon,
  ShieldCheckIcon,
  KeyIcon,
  TrashIcon,
  ExclamationTriangleIcon,
  DevicePhoneMobileIcon,
  LockClosedIcon,
  ArrowRightOnRectangleIcon,
  CheckCircleIcon,
  EnvelopeIcon,
  BellIcon,
  ChatBubbleLeftEllipsisIcon,
  PhoneIcon,
  MapPinIcon,
  IdentificationIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/solid";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { authService } from "@/services/authService";
import { mfaService } from "@/services/mfaService";
import { MfaSetupModal } from "@/components/mfa/MfaSetupModal";
import { toast } from "react-hot-toast";
import { useNotifications } from "@/contexts/NotificationContext";
import { resolveMediaUrl } from "@/utils/media";

const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024;
const DEFAULT_AVATAR = "/img/default-avatar.png";
const ACCOUNT_DELETION_DELAY_MS = 2000;

/* ─── Delete Account Modal ─────────────────────────────────────── */
function DeleteAccountModal({ isOpen, onClose, onConfirm, userEmail }) {
  const [confirmText, setConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const required = "DELETE MY ACCOUNT";

  const handleConfirm = async () => {
    if (confirmText !== required) {
      toast.error("Please type the confirmation text exactly");
      return;
    }
    setIsDeleting(true);
    try {
      await onConfirm();
    } finally {
      setIsDeleting(false);
      setConfirmText("");
    }
  };

  return (
    <Dialog
      open={isOpen}
      handler={onClose}
      size="md"
      className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
    >
      <DialogHeader className="flex items-center gap-3 text-red-600 dark:text-red-400">
        <div className="rounded-xl bg-red-50 p-2 dark:bg-red-900/20">
          <ExclamationTriangleIcon className="h-6 w-6" />
        </div>
        <Typography variant="h5" className="dark:text-red-400">
          Delete Account
        </Typography>
      </DialogHeader>
      <DialogBody className="space-y-4">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
          <Typography
            variant="paragraph"
            color="red"
            className="font-medium dark:text-red-400"
          >
            Warning: This action cannot be undone
          </Typography>
        </div>
        <Typography className="text-gray-700 dark:text-gray-300">
          You are about to delete your account ({userEmail}). Once deleted, all
          data will be permanently removed after 30 days.
        </Typography>
        <div className="mt-2">
          <Typography className="mb-2 text-sm text-gray-600 dark:text-gray-400">
            Type <strong className="text-red-500">{required}</strong> to
            confirm:
          </Typography>
          <Input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder={required}
          />
        </div>
      </DialogBody>
      <DialogFooter className="flex justify-end gap-3">
        <Button
          variant="text"
          color="gray"
          onClick={onClose}
          disabled={isDeleting}
        >
          Cancel
        </Button>
        <Button
          variant="gradient"
          color="red"
          onClick={handleConfirm}
          disabled={confirmText !== required || isDeleting}
          className="flex items-center gap-2"
        >
          {isDeleting ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : (
            <TrashIcon className="h-4 w-4" />
          )}
          {isDeleting ? "Deleting..." : "Delete Account"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

/* ─── Reset Password Modal ──────────────────────────────────────── */
function ResetPasswordModal({ isOpen, onClose, userEmail }) {
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);
  const hasFiredRef = useRef(false);

  const handleSend = async () => {
    setIsSending(true);
    try {
      await authService.forgotPassword(userEmail);
      setSent(true);
      toast.success("Password reset email sent! Check your inbox.");
    } catch {
      toast.error("Failed to send reset email. Please try again.");
    } finally {
      setIsSending(false);
    }
  };

  useEffect(() => {
    if (isOpen && userEmail && !hasFiredRef.current) {
      hasFiredRef.current = true;
      handleSend();
    }
    if (!isOpen) {
      hasFiredRef.current = false;
    }
  }, [isOpen, userEmail]);

  const handleClose = () => {
    setSent(false);
    onClose();
  };

  return (
    <Dialog
      open={isOpen}
      handler={handleClose}
      size="sm"
      className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
    >
      <DialogHeader className="flex items-center gap-3 dark:text-white">
        <div className="rounded-xl bg-blue-50 p-2 dark:bg-blue-900/20">
          <KeyIcon className="h-5 w-5 text-[#1a6386] dark:text-blue-400" />
        </div>
        <Typography variant="h5" className="dark:text-white">
          Reset Password
        </Typography>
      </DialogHeader>
      <DialogBody className="space-y-4">
        {sent ? (
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="rounded-full bg-green-50 p-4 dark:bg-green-900/20">
              <CheckCircleIcon className="h-10 w-10 text-green-500 dark:text-green-400" />
            </div>
            <Typography className="text-center font-medium text-gray-700 dark:text-gray-200">
              Reset link sent to <span className="font-bold">{userEmail}</span>
            </Typography>
            <Typography className="text-center text-sm text-gray-500 dark:text-gray-400">
              Check your email and follow the link to set a new password. The
              link expires in 30 minutes.
            </Typography>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-6">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#1a6386]/20 border-t-[#1a6386]" />
            <Typography className="animate-pulse text-sm text-gray-500 dark:text-gray-400">
              Sending reset link to{" "}
              <strong className="text-gray-700 dark:text-gray-200">
                {userEmail}
              </strong>
              ...
            </Typography>
          </div>
        )}
      </DialogBody>
      <DialogFooter className="flex justify-end gap-3">
        <Button variant="text" color="gray" onClick={handleClose}>
          Close
        </Button>
        {sent && (
          <Button
            variant="outlined"
            color="blue"
            onClick={() => {
              setSent(false);
              handleSend();
            }}
            disabled={isSending}
            className="flex items-center gap-2 normal-case"
          >
            {isSending ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
            ) : (
              <ArrowPathIcon className="h-4 w-4" />
            )}
            {isSending ? "Resending..." : "Resend Reset Link"}
          </Button>
        )}
      </DialogFooter>
    </Dialog>
  );
}

/* ─── Main Profile Page ─────────────────────────────────────────── */
export function Profile() {
  const { user, logout, uploadProfilePicture, checkAuth } = useAuth();
  const { addActivity } = useNotifications();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("overview");
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isMfaModalOpen, setIsMfaModalOpen] = useState(false);
  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false);
  const [mfaStatus, setMfaStatus] = useState(null);
  const [isLoadingMfa, setIsLoadingMfa] = useState(false);
  const [showDisableMfaDialog, setShowDisableMfaDialog] = useState(false);
  const [disableMfaPassword, setDisableMfaPassword] = useState("");
  const [disablingMfa, setDisablingMfa] = useState(false);
  const [isSendingVerification, setIsSendingVerification] = useState(false);
  const [notificationSettings, setNotificationSettings] = useState(() => {
    const saved = localStorage.getItem("notification_settings");
    return saved
      ? JSON.parse(saved)
      : {
          ticketStatusUpdates: true,
          newTicketAssigned: true,
          weeklyPerformanceReport: false,
          emailNotifications: true,
          pushNotifications: true,
        };
  });

  const [avatarUrl, setAvatarUrl] = useState(() => {
    if (user?.id) {
      const saved = localStorage.getItem(`profile_picture_${user.id}`);
      if (saved) return saved;
    }
    return (
      resolveMediaUrl(user?.profilePictureUrl || user?.avatar) || DEFAULT_AVATAR
    );
  });

  useEffect(() => {
    if (user?.id) {
      const saved = localStorage.getItem(`profile_picture_${user.id}`);
      if (saved) setAvatarUrl(saved);
      else if (user?.profilePictureUrl || user?.avatar)
        setAvatarUrl(resolveMediaUrl(user.profilePictureUrl || user.avatar));
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      mfaService
        .getMfaStatus()
        .then((r) => setMfaStatus(r.data || r))
        .catch(() => setMfaStatus({ enabled: false, available: false }));
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem(
      "notification_settings",
      JSON.stringify(notificationSettings),
    );
  }, [notificationSettings]);

  useEffect(() => {
    const needsRefresh =
      user &&
      (!user.emailVerified || (user.phoneNumber && !user.phoneVerified));
    if (!needsRefresh) return;
    const interval = setInterval(() => {
      checkAuth();
    }, 10000);
    return () => clearInterval(interval);
  }, [user?.emailVerified, user?.phoneVerified, user?.phoneNumber, checkAuth]);

  const description = user?.id
    ? localStorage.getItem(`user_description_${user.id}`) || user?.description
    : "";

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }
    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      toast.error("File size should be less than 5MB");
      return;
    }

    const loadingToast = toast.loading("Uploading profile picture...");
    try {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result;
        if (user?.id) {
          localStorage.setItem(`profile_picture_${user.id}`, base64);
          setAvatarUrl(base64);
        }
      };
      reader.readAsDataURL(file);

      const result = await uploadProfilePicture(file);
      if (result.success) {
        const serverAvatar = resolveMediaUrl(
          result.data?.profilePictureUrl || result.data?.avatar,
        );
        if (serverAvatar && user?.id) {
          localStorage.setItem(`profile_picture_${user.id}`, serverAvatar);
          setAvatarUrl(serverAvatar);
        }
        toast.success("Profile picture updated successfully", {
          id: loadingToast,
        });
        addActivity(
          "profile_updated",
          "Profile Picture Updated",
          "Your profile picture has been updated",
        );
      } else {
        toast.error(result.error || "Failed to upload profile picture", {
          id: loadingToast,
        });
      }
    } catch {
      toast.error("Failed to upload profile picture", { id: loadingToast });
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await authService.deleteAccount();
      toast.success(
        "Account deletion scheduled. You have 30 days to restore your account.",
      );
      setTimeout(() => logout(), ACCOUNT_DELETION_DELAY_MS);
    } catch {
      toast.error(
        "Account deletion is not available yet. Please contact support.",
      );
    }
  };

  const handleSendVerification = async () => {
    if (!user?.email) return;
    setIsSendingVerification(true);
    try {
      await authService.resendVerification(user.email);
      toast.success("Verification email sent! Check your inbox.");
    } catch {
      toast.error("Failed to send verification email.");
    } finally {
      setIsSendingVerification(false);
    }
  };

  const handleDisableMfa = async () => {
    if (!disableMfaPassword.trim()) {
      toast.error("Please enter your password");
      return;
    }
    setDisablingMfa(true);
    try {
      await mfaService.disableMfa(disableMfaPassword);
      setMfaStatus((prev) => ({
        ...prev,
        enabled: false,
        remainingBackupCodes: 0,
      }));
      toast.success("Two-factor authentication disabled");
      setShowDisableMfaDialog(false);
      setDisableMfaPassword("");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Failed to disable 2FA. Check your password.",
      );
    } finally {
      setDisablingMfa(false);
    }
  };

  const handleNotificationToggle = (key) => {
    setNotificationSettings((prev) => {
      const updated = { ...prev, [key]: !prev[key] };
      if (key === "weeklyPerformanceReport" && updated[key])
        toast.success("Weekly performance reports enabled!");
      return updated;
    });
  };

  const roleLabel =
    user?.role === "IT_SUPPORT"
      ? "IT Support"
      : user?.role?.replace(/_/g, " ") || "Operator";

  const InfoRow = ({ icon: Icon, label, value, action }) => (
    <div className="flex items-center justify-between border-b border-gray-100 py-3 last:border-0 dark:border-gray-800">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-gray-50 p-2 dark:bg-gray-800">
          <Icon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
        </div>
        <div>
          <Typography className="text-[11px] font-medium uppercase tracking-wider text-gray-400 dark:text-gray-500">
            {label}
          </Typography>
          <Typography className="mt-0.5 text-sm font-semibold text-gray-800 dark:text-gray-200">
            {value || "—"}
          </Typography>
        </div>
      </div>
      {action && <div>{action}</div>}
    </div>
  );

  const SecurityCard = ({
    icon: Icon,
    iconBg,
    iconColor,
    title,
    description: desc,
    badge,
    children,
  }) => (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-5 flex items-start gap-4">
        <div className={`rounded-xl p-3 ${iconBg}`}>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Typography
              variant="h6"
              className="font-bold text-gray-900 dark:text-white"
            >
              {title}
            </Typography>
            {badge}
          </div>
          <Typography className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
            {desc}
          </Typography>
        </div>
      </div>
      {children}
    </div>
  );

  const tabs = [
    { id: "overview", icon: UserIcon, label: "Overview" },
    { id: "security", icon: ShieldCheckIcon, label: "Security" },
    { id: "notifications", icon: BellIcon, label: "Notifications" },
  ];

  return (
    <div className="min-h-screen pb-12">
      {/* ── Hero Banner ── */}
      <div className="relative h-48 w-full overflow-hidden rounded-b-3xl bg-gradient-to-br from-[#0f3f5c] via-[#1a6386] to-[#2196a0]">
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-gray-50 to-transparent dark:from-gray-900" />
      </div>

      <div className="relative z-10 mx-auto -mt-20 max-w-5xl px-4 sm:px-6">
        {/* ══════════════════════════════════════════════════════════ */}
        {/* HORIZONTAL PROFILE CARD                                   */}
        {/* ══════════════════════════════════════════════════════════ */}
        <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
            {/* Avatar */}
            <div className="group relative flex-shrink-0">
              <div className="h-24 w-24 overflow-hidden rounded-2xl bg-gray-100 shadow-md ring-4 ring-white dark:bg-gray-800 dark:ring-gray-800">
                <img
                  src={avatarUrl}
                  alt={user?.firstName}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.target.src = DEFAULT_AVATAR;
                  }}
                />
              </div>
              <label className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-2xl bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                <PencilIcon className="h-5 w-5 text-white" />
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={handleFileUpload}
                />
              </label>
            </div>

            {/* Info */}
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <Typography
                variant="h4"
                className="font-bold text-gray-900 dark:text-white"
              >
                {user?.firstName} {user?.lastName}
              </Typography>
              <Typography className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                {user?.email}
              </Typography>
              {description && (
                <Typography className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                  {description}
                </Typography>
              )}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <Chip
                  size="sm"
                  value={roleLabel}
                  className="rounded-full border-0 bg-blue-50 capitalize text-[#1a6386] dark:bg-blue-900/30 dark:text-blue-400"
                />
                {/* Verification badges */}
                {user?.emailVerified && (
                  <Chip
                    size="sm"
                    value="Email Verified"
                    icon={<CheckCircleIcon className="h-3 w-3" />}
                    className="rounded-full border-0 bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400"
                  />
                )}
                {mfaStatus?.enabled && (
                  <Chip
                    size="sm"
                    value="2FA Active"
                    icon={<ShieldCheckIcon className="h-3 w-3" />}
                    className="rounded-full border-0 bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400"
                  />
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-shrink-0 items-center gap-2">
              <button
                onClick={() => navigate("/dashboard/profile/edit")}
                className="flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                <PencilIcon className="h-4 w-4" />
                Edit Profile
              </button>
              <button
                onClick={async () => {
                  addActivity(
                    "logout",
                    "Logged Out",
                    "You have been logged out",
                  );
                  await logout();
                }}
                className="flex items-center gap-2 rounded-xl bg-[#1a6386] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#155270]"
              >
                <ArrowRightOnRectangleIcon className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="mb-6 flex w-fit gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-900">
          {tabs.map(({ id, icon: TIcon, label }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors ${
                activeTab === id
                  ? "bg-[#1a6386] text-white"
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
              }`}
            >
              <TIcon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {/* ════════════════════════════════════════════════════════ */}
        {/* OVERVIEW TAB                                             */}
        {/* ════════════════════════════════════════════════════════ */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Identity Details */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-2 dark:bg-blue-900/20">
                  <IdentificationIcon className="h-5 w-5 text-[#1a6386] dark:text-blue-400" />
                </div>
                <Typography
                  variant="h6"
                  className="font-bold text-gray-900 dark:text-white"
                >
                  Identity Details
                </Typography>
              </div>
              <InfoRow
                icon={UserIcon}
                label="Full Name"
                value={`${user?.firstName || ""} ${user?.lastName || ""}`.trim()}
              />
              <InfoRow
                icon={EnvelopeIcon}
                label="Email Address"
                value={user?.email}
              />
              <InfoRow
                icon={PhoneIcon}
                label="Phone"
                value={user?.phoneNumber || "Not provided"}
              />
              <InfoRow icon={ShieldCheckIcon} label="Role" value={roleLabel} />
              <InfoRow
                icon={MapPinIcon}
                label="Location"
                value={user?.location || "Not specified"}
              />
            </div>

            {/* Account Status */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-green-50 p-2 dark:bg-green-900/20">
                  <ShieldCheckIcon className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
                <Typography
                  variant="h6"
                  className="font-bold text-gray-900 dark:text-white"
                >
                  Account Status
                </Typography>
              </div>
              {[
                {
                  label: "Email Verification",
                  ok: user?.emailVerified,
                  okText: "Verified",
                  failText: "Not verified",
                  action: !user?.emailVerified && (
                    <button
                      onClick={handleSendVerification}
                      disabled={isSendingVerification}
                      className="rounded-lg bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 transition-colors hover:bg-amber-100 disabled:opacity-60 dark:bg-amber-900/20 dark:text-amber-400 dark:hover:bg-amber-900/30"
                    >
                      {isSendingVerification
                        ? "Sending..."
                        : "Send Verification"}
                    </button>
                  ),
                },
                {
                  label: "Two-Factor Auth (2FA)",
                  ok: mfaStatus?.enabled,
                  okText: "Enabled",
                  failText: "Not enabled",
                  action: !mfaStatus?.enabled && (
                    <button
                      onClick={() => setActiveTab("security")}
                      className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-semibold text-[#1a6386] transition-colors hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:hover:bg-blue-900/30"
                    >
                      Enable
                    </button>
                  ),
                },
                {
                  label: "Account Active",
                  ok: user?.enabled !== false,
                  okText: "Active",
                  failText: "Inactive",
                },
                {
                  label: "Phone Verified",
                  ok: user?.phoneVerified,
                  okText: "Verified",
                  failText: user?.phoneNumber
                    ? "Not verified"
                    : "No phone on file",
                  action: user?.phoneNumber && !user?.phoneVerified && (
                    <button
                      onClick={() =>
                        navigate("/auth/verify-phone", {
                          state: { phoneNumber: user?.phoneNumber },
                        })
                      }
                      className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-semibold text-[#1a6386] transition-colors hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:hover:bg-blue-900/30"
                    >
                      Verify
                    </button>
                  ),
                },
              ].map(({ label, ok, okText, failText, action }) => (
                <div
                  key={label}
                  className="flex items-center justify-between border-b border-gray-100 py-3 last:border-0 dark:border-gray-800"
                >
                  <Typography className="text-sm text-gray-600 dark:text-gray-400">
                    {label}
                  </Typography>
                  <div className="flex items-center gap-2">
                    {action}
                    <Chip
                      size="sm"
                      value={ok ? okText : failText}
                      className={`rounded-full border-0 ${ok ? "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400" : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"}`}
                      icon={
                        ok ? (
                          <CheckCircleIcon className="h-3 w-3" />
                        ) : (
                          <LockClosedIcon className="h-3 w-3" />
                        )
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════ */}
        {/* SECURITY TAB                                             */}
        {/* ════════════════════════════════════════════════════════ */}
        {activeTab === "security" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SecurityCard
              icon={KeyIcon}
              iconBg="bg-indigo-50 dark:bg-indigo-900/20"
              iconColor="text-indigo-600 dark:text-indigo-400"
              title="Reset Password"
              description="Send a password reset link to your email address."
            >
              <Button
                size="sm"
                className="flex items-center gap-2 rounded-xl bg-[#1a6386] px-4 normal-case text-white"
                onClick={() => setIsResetPasswordOpen(true)}
              >
                <ArrowPathIcon className="h-4 w-4" />
                Send Reset Link
              </Button>
            </SecurityCard>

            <SecurityCard
              icon={DevicePhoneMobileIcon}
              iconBg="bg-blue-50 dark:bg-blue-900/20"
              iconColor="text-blue-600 dark:text-blue-400"
              title="Two-Factor Authentication"
              description={
                mfaStatus?.enabled
                  ? `Protected. ${mfaStatus.remainingBackupCodes || 0} backup codes remaining.`
                  : "Add extra security with an authenticator app."
              }
              badge={
                mfaStatus?.enabled ? (
                  <Chip
                    size="sm"
                    value="Enabled"
                    className="rounded-full border-0 bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400"
                    icon={<ShieldCheckIcon className="h-3 w-3" />}
                  />
                ) : (
                  <Chip
                    size="sm"
                    value="Disabled"
                    className="rounded-full border-0 bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                    icon={<LockClosedIcon className="h-3 w-3" />}
                  />
                )
              }
            >
              {mfaStatus?.enabled ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outlined"
                    color="blue"
                    className="rounded-xl normal-case"
                    loading={isLoadingMfa}
                    onClick={async () => {
                      setIsLoadingMfa(true);
                      try {
                        await mfaService.regenerateBackupCodes();
                        toast.success(
                          "Backup codes regenerated. Check your download.",
                        );
                      } catch {
                        toast.error("Failed to regenerate backup codes");
                      } finally {
                        setIsLoadingMfa(false);
                      }
                    }}
                  >
                    Regenerate Codes
                  </Button>
                  <Button
                    size="sm"
                    variant="text"
                    color="red"
                    className="rounded-xl normal-case"
                    onClick={() => setShowDisableMfaDialog(true)}
                  >
                    Disable 2FA
                  </Button>
                </div>
              ) : (
                <Button
                  size="sm"
                  className="rounded-xl bg-[#1a6386] normal-case text-white"
                  onClick={() => setIsMfaModalOpen(true)}
                >
                  Enable 2FA
                </Button>
              )}
            </SecurityCard>

            <div className="lg:col-span-2">
              <SecurityCard
                icon={TrashIcon}
                iconBg="bg-red-50 dark:bg-red-900/20"
                iconColor="text-red-600 dark:text-red-400"
                title="Delete Account"
                description="Permanently remove your account and all associated data after a 30-day grace period."
              >
                <Button
                  variant="outlined"
                  color="red"
                  size="sm"
                  className="rounded-xl normal-case"
                  onClick={() => setIsDeleteModalOpen(true)}
                >
                  Delete My Account
                </Button>
              </SecurityCard>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════ */}
        {/* NOTIFICATIONS TAB                                        */}
        {/* ════════════════════════════════════════════════════════ */}
        {activeTab === "notifications" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {[
              {
                title: "Ticket Alerts",
                icon: ChatBubbleLeftEllipsisIcon,
                items: [
                  {
                    key: "newTicketAssigned",
                    label: "New ticket assigned to me",
                  },
                  {
                    key: "ticketStatusUpdates",
                    label: "Ticket status changes",
                  },
                  {
                    key: "weeklyPerformanceReport",
                    label: "Weekly performance report",
                  },
                ],
              },
              {
                title: "Delivery Channels",
                icon: BellIcon,
                items: [
                  { key: "emailNotifications", label: "Email notifications" },
                  { key: "pushNotifications", label: "Push notifications" },
                ],
              },
            ].map(({ title, icon: Icon, items }) => (
              <div
                key={title}
                className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900"
              >
                <div className="mb-5 flex items-center gap-3">
                  <div className="rounded-xl bg-blue-50 p-2 dark:bg-blue-900/20">
                    <Icon className="h-5 w-5 text-[#1a6386] dark:text-blue-400" />
                  </div>
                  <Typography
                    variant="h6"
                    className="font-bold text-gray-900 dark:text-white"
                  >
                    {title}
                  </Typography>
                </div>
                <div className="space-y-1">
                  {items.map(({ key, label }) => (
                    <div
                      key={key}
                      className="flex items-center justify-between border-b border-gray-100 py-3 last:border-0 dark:border-gray-800"
                    >
                      <Typography className="text-sm text-gray-700 dark:text-gray-300">
                        {label}
                      </Typography>
                      <Switch
                        id={key}
                        checked={notificationSettings[key] ?? false}
                        onChange={() => handleNotificationToggle(key)}
                        color="blue"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Modals ── */}
      {isDeleteModalOpen && (
        <DeleteAccountModal
          isOpen
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={handleDeleteAccount}
          userEmail={user?.email}
        />
      )}
      {isResetPasswordOpen && (
        <ResetPasswordModal
          isOpen
          onClose={() => setIsResetPasswordOpen(false)}
          userEmail={user?.email}
        />
      )}
      {showDisableMfaDialog && (
        <Dialog
          open
          handler={() => {
            setShowDisableMfaDialog(false);
            setDisableMfaPassword("");
          }}
          size="sm"
          className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
        >
          <DialogHeader className="flex items-center gap-3 pb-2 dark:text-white">
            <div className="rounded-lg bg-red-50 p-2 dark:bg-red-900/20">
              <ShieldCheckIcon className="h-5 w-5 text-red-600 dark:text-red-400" />
            </div>
            <Typography variant="h6" className="font-bold dark:text-white">
              Disable Two-Factor Authentication
            </Typography>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-4 pt-0">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-900/20">
              <Typography
                variant="small"
                className="text-xs text-amber-800 dark:text-amber-300"
              >
                Disabling 2FA will make your account less secure. Confirm your
                password to proceed.
              </Typography>
            </div>
            <Input
              type="password"
              label="Current password"
              value={disableMfaPassword}
              onChange={(e) => setDisableMfaPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleDisableMfa()}
            />
          </DialogBody>
          <DialogFooter className="gap-2 pt-2">
            <Button
              variant="text"
              size="sm"
              onClick={() => {
                setShowDisableMfaDialog(false);
                setDisableMfaPassword("");
              }}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              color="red"
              onClick={handleDisableMfa}
              disabled={disablingMfa || !disableMfaPassword.trim()}
              className="flex items-center gap-2 normal-case"
            >
              {disablingMfa && (
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              )}
              Disable 2FA
            </Button>
          </DialogFooter>
        </Dialog>
      )}
      {isMfaModalOpen && (
        <MfaSetupModal
          isOpen
          onClose={() => {
            setIsMfaModalOpen(false);
            mfaService.getMfaStatus().then((r) => setMfaStatus(r.data || r));
          }}
          onComplete={(success) => {
            if (success) checkAuth();
          }}
        />
      )}
    </div>
  );
}

export default Profile;
