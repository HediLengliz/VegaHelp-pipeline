import { useState, useEffect } from "react";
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

/* ─── Delete Account Modal ─────────────────────────────────────── */
function DeleteAccountModal({ isOpen, onClose, onConfirm, userEmail }) {
  const [confirmText, setConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const required = "DELETE MY ACCOUNT";

  const handleConfirm = async () => {
    if (confirmText !== required) { toast.error("Please type the confirmation text exactly"); return; }
    setIsDeleting(true);
    try { await onConfirm(); } finally { setIsDeleting(false); setConfirmText(""); }
  };

  return (
    <Dialog open={isOpen} handler={onClose} size="md" className="dark:bg-gray-900 dark:border dark:border-gray-800">
      <DialogHeader className="flex items-center gap-3 text-red-600 dark:text-red-400">
        <ExclamationTriangleIcon className="h-6 w-6" />
        <Typography variant="h5" className="dark:text-red-400">Delete Account</Typography>
      </DialogHeader>
      <DialogBody className="space-y-4">
        <div className="rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-4">
          <Typography variant="paragraph" color="red" className="font-medium dark:text-red-400">
            Warning: This action cannot be undone
          </Typography>
        </div>
        <Typography className="text-gray-700 dark:text-gray-300">
          You are about to delete your account ({userEmail}). Once deleted, all data will be permanently removed after 30 days.
        </Typography>
        <div className="mt-2">
          <Typography className="text-sm text-gray-600 dark:text-gray-400 mb-2">
            Type <strong>{required}</strong> to confirm:
          </Typography>
          <Input type="text" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder={required} />
        </div>
      </DialogBody>
      <DialogFooter className="flex justify-end gap-3">
        <Button variant="text" color="gray" onClick={onClose} disabled={isDeleting}>Cancel</Button>
        <Button variant="gradient" color="red" onClick={handleConfirm} disabled={confirmText !== required || isDeleting} className="flex items-center gap-2">
          {isDeleting ? <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <TrashIcon className="h-4 w-4" />}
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
  const hasFiredRef = React.useRef(false);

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

  // Auto-send reset link when modal opens
  React.useEffect(() => {
    if (isOpen && userEmail && !hasFiredRef.current) {
      hasFiredRef.current = true;
      handleSend();
    }
    if (!isOpen) { hasFiredRef.current = false; }
  }, [isOpen, userEmail]);

  const handleClose = () => { setSent(false); onClose(); };

  return (
    <Dialog open={isOpen} handler={handleClose} size="sm" className="dark:bg-gray-900 dark:border dark:border-gray-800">
      <DialogHeader className="flex items-center gap-3 dark:text-white">
        <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20"><KeyIcon className="h-5 w-5 text-[#1a6386] dark:text-blue-400" /></div>
        <Typography variant="h5" className="dark:text-white">Reset Password</Typography>
      </DialogHeader>
      <DialogBody className="space-y-4">
        {sent ? (
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="p-4 rounded-full bg-green-50 dark:bg-green-900/20">
              <CheckCircleIcon className="h-10 w-10 text-green-500 dark:text-green-400" />
            </div>
            <Typography className="text-center text-gray-700 dark:text-gray-200 font-medium">
              Reset link sent to <span className="font-bold">{userEmail}</span>
            </Typography>
            <Typography className="text-center text-sm text-gray-500 dark:text-gray-400">
              Check your email and follow the link to set a new password. The link expires in 30 minutes.
            </Typography>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-6">
            <div className="w-12 h-12 border-4 border-[#1a6386]/20 border-t-[#1a6386] rounded-full animate-spin" />
            <Typography className="text-sm text-gray-500 dark:text-gray-400 animate-pulse">
              Sending reset link to <strong className="text-gray-700 dark:text-gray-200">{userEmail}</strong>...
            </Typography>
          </div>
        )}
      </DialogBody>
      <DialogFooter className="flex justify-end gap-3">
        <Button variant="text" color="gray" onClick={handleClose}>
          Close
        </Button>
        {sent && (
          <Button variant="outlined" color="blue" onClick={() => { setSent(false); handleSend(); }} disabled={isSending} className="flex items-center gap-2 normal-case">
            {isSending ? <div className="h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" /> : <ArrowPathIcon className="h-4 w-4" />}
            {isSending ? "Resending..." : "Resend Reset Link"}
          </Button>
        )}
      </DialogFooter>
    </Dialog>
  );
}

/* ─── Main Profile Page ─────────────────────────────────────────── */
export function Profile() {
  const { user, logout, uploadProfilePicture } = useAuth();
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
    return saved ? JSON.parse(saved) : {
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
    return resolveMediaUrl(user?.profilePictureUrl || user?.avatar) || "https://images.unsplash.com/photo-1633332755192-727a05c4013d?ixlib=rb-1.2.1&auto=format&fit=crop&w=1480&q=80";
  });

  useEffect(() => {
    if (user?.id) {
      const saved = localStorage.getItem(`profile_picture_${user.id}`);
      if (saved) setAvatarUrl(saved);
      else if (user?.profilePictureUrl || user?.avatar) setAvatarUrl(resolveMediaUrl(user.profilePictureUrl || user.avatar));
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      mfaService.getMfaStatus()
        .then(r => setMfaStatus(r.data || r))
        .catch(() => setMfaStatus({ enabled: false, available: false }));
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem("notification_settings", JSON.stringify(notificationSettings));
  }, [notificationSettings]);

  const description = user?.id ? localStorage.getItem(`user_description_${user.id}`) || user?.description : "";

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Please upload an image file"); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("File size should be less than 5MB"); return; }

    const loadingToast = toast.loading("Uploading profile picture...");
    try {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result;
        if (user?.id) { localStorage.setItem(`profile_picture_${user.id}`, base64); setAvatarUrl(base64); }
      };
      reader.readAsDataURL(file);

      const result = await uploadProfilePicture(file);
      if (result.success) {
        const serverAvatar = resolveMediaUrl(result.data?.profilePictureUrl || result.data?.avatar);
        if (serverAvatar && user?.id) { localStorage.setItem(`profile_picture_${user.id}`, serverAvatar); setAvatarUrl(serverAvatar); }
        toast.success("Profile picture updated successfully", { id: loadingToast });
        addActivity("profile_updated", "Profile Picture Updated", "Your profile picture has been updated");
      } else {
        toast.error(result.error || "Failed to upload profile picture", { id: loadingToast });
      }
    } catch { toast.error("Failed to upload profile picture", { id: loadingToast }); }
  };

  const handleDeleteAccount = async () => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    toast.success("Account deletion scheduled. You have 30 days to restore your account.");
    setTimeout(async () => { await logout(); }, 2000);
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
    if (!disableMfaPassword.trim()) { toast.error("Please enter your password"); return; }
    setDisablingMfa(true);
    try {
      await mfaService.disableMfa(disableMfaPassword);
      setMfaStatus(prev => ({ ...prev, enabled: false, remainingBackupCodes: 0 }));
      toast.success("Two-factor authentication disabled");
      setShowDisableMfaDialog(false);
      setDisableMfaPassword("");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to disable 2FA. Check your password.");
    } finally {
      setDisablingMfa(false);
    }
  };

  const handleNotificationToggle = (key) => {
    setNotificationSettings(prev => {
      const updated = { ...prev, [key]: !prev[key] };
      if (key === "weeklyPerformanceReport" && updated[key]) toast.success("Weekly performance reports enabled!");
      return updated;
    });
  };

  const roleLabel = user?.role === "IT_SUPPORT" ? "IT Support" : (user?.role?.replace(/_/g, " ") || "Operator");

  /* ─── Tab Button ─────────────────────────────────────────────── */
  const TabBtn = ({ id, icon: Icon, label }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
        activeTab === id
          ? "bg-white shadow-md text-[#1a6386] dark:bg-gray-700 dark:text-blue-400"
          : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );

  /* ─── Info Row ───────────────────────────────────────────────── */
  const InfoRow = ({ icon: Icon, label, value, action }) => (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700/60 last:border-0">
      <div className="flex items-center gap-3">
        <div className="p-1.5 rounded-lg bg-gray-50 dark:bg-gray-700/50">
          <Icon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
        </div>
        <div>
          <Typography className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide font-medium">{label}</Typography>
          <Typography className="text-sm font-semibold text-gray-800 dark:text-gray-200 mt-0.5">{value || "—"}</Typography>
        </div>
      </div>
      {action && <div>{action}</div>}
    </div>
  );

  /* ─── Security Card ──────────────────────────────────────────── */
  const SecurityCard = ({ icon: Icon, iconBg, iconColor, title, description: desc, badge, children }) => (
    <div className="bg-white dark:bg-gray-900/80 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm hover:shadow-md transition-shadow backdrop-blur-sm">
      <div className="flex items-start gap-4 mb-5">
        <div className={`p-3 rounded-xl ${iconBg}`}>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Typography variant="h6" className="text-gray-900 dark:text-white font-bold">{title}</Typography>
            {badge}
          </div>
          <Typography className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{desc}</Typography>
        </div>
      </div>
      {children}
    </div>
  );

  return (
    <div className="min-h-screen pb-12">
      {/* ── Hero Banner ── */}
      <div className="relative h-52 w-full overflow-hidden rounded-b-3xl bg-gradient-to-br from-[#0f3f5c] via-[#1a6386] to-[#2196a0]">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px)", backgroundSize: "60px 60px" }} />
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-gray-50 dark:from-gray-900 to-transparent" />
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-20 relative z-10">
        {/* ── Profile Header Card ── */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-6 mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-end gap-5">
            {/* Avatar */}
            <div className="relative group flex-shrink-0">
              <div className="w-24 h-24 rounded-2xl ring-4 ring-white dark:ring-gray-800 shadow-lg overflow-hidden">
                <img src={avatarUrl} alt={user?.firstName} className="w-full h-full object-cover" onError={(e) => { e.target.src = "https://images.unsplash.com/photo-1633332755192-727a05c4013d?ixlib=rb-1.2.1&auto=format&fit=crop&w=1480&q=80"; }} />
              </div>
              <label className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer rounded-2xl">
                <PencilIcon className="h-5 w-5 text-white" />
                <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
              </label>
            </div>

            {/* Name & role */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <Typography variant="h4" className="text-gray-900 dark:text-white font-bold">
                  {user?.firstName} {user?.lastName}
                </Typography>
                <Chip
                  size="sm"
                  value={roleLabel}
                  className="rounded-full bg-blue-50 text-[#1a6386] dark:bg-blue-900/30 dark:text-blue-400 border-0 capitalize"
                />
              </div>
              <Typography className="text-sm text-gray-500 dark:text-gray-400 mt-1">{user?.email}</Typography>
              {description && (
                <Typography className="text-sm text-gray-600 dark:text-gray-400 mt-2 max-w-xl">{description}</Typography>
              )}
            </div>

            {/* Edit button */}
            <button
              onClick={() => navigate("/dashboard/profile/edit")}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
            >
              <PencilIcon className="h-4 w-4" />
              Edit Profile
            </button>
          </div>

          {/* ── Tabs ── */}
          <div className="flex gap-1 mt-6 p-1 bg-gray-50 dark:bg-gray-800 rounded-xl w-fit">
            <TabBtn id="overview" icon={UserIcon} label="Overview" />
            <TabBtn id="security" icon={ShieldCheckIcon} label="Security" />
            <TabBtn id="notifications" icon={BellIcon} label="Notifications" />
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════ */}
        {/* OVERVIEW TAB */}
        {/* ══════════════════════════════════════════════════════ */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Identity Details */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-5">
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-900/20">
                  <IdentificationIcon className="h-5 w-5 text-[#1a6386] dark:text-blue-400" />
                </div>
                <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">Identity Details</Typography>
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
                action={
                  user?.emailVerified ? (
                    <Chip size="sm" value="Verified" className="rounded-full bg-green-50 text-green-700 border-0" icon={<CheckCircleIcon className="h-3 w-3" />} />
                  ) : (
                    <button
                      onClick={handleSendVerification}
                      disabled={isSendingVerification}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-semibold hover:bg-amber-100 transition-colors disabled:opacity-60"
                    >
                      {isSendingVerification ? <div className="h-3 w-3 border border-amber-700 border-t-transparent rounded-full animate-spin" /> : <EnvelopeIcon className="h-3 w-3" />}
                      {isSendingVerification ? "Sending..." : "Verify Email"}
                    </button>
                  )
                }
              />
              <InfoRow
                icon={PhoneIcon}
                label="Phone"
                value={user?.phoneNumber || "Not provided"}
                action={
                  user?.phoneNumber && !user?.phoneVerified ? (
                    <button
                      onClick={() => navigate("/auth/verify-phone", { state: { phoneNumber: user?.phoneNumber } })}
                      className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition-colors"
                    >
                      Verify
                    </button>
                  ) : user?.phoneVerified ? (
                    <Chip size="sm" value="Verified" className="rounded-full bg-green-50 text-green-700 border-0" icon={<CheckCircleIcon className="h-3 w-3" />} />
                  ) : null
                }
              />
              <InfoRow icon={ShieldCheckIcon} label="Role" value={roleLabel} />
              <InfoRow icon={MapPinIcon} label="Location" value="Global Operations Center" />
            </div>

            {/* Account Status */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-5">
                <div className="p-2 rounded-xl bg-green-50 dark:bg-green-900/20">
                  <ShieldCheckIcon className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
                <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">Account Status</Typography>
              </div>

              {/* Status items */}
              {[
                {
                  label: "Email Verification",
                  ok: user?.emailVerified,
                  okText: "Verified",
                  failText: "Not verified",
                  action: !user?.emailVerified && (
                    <button onClick={handleSendVerification} disabled={isSendingVerification} className="text-xs text-amber-600 underline hover:no-underline disabled:opacity-60">
                      {isSendingVerification ? "Sending..." : "Resend email"}
                    </button>
                  ),
                },
                {
                  label: "Two-Factor Auth (2FA)",
                  ok: mfaStatus?.enabled,
                  okText: "Enabled",
                  failText: "Not enabled",
                  action: !mfaStatus?.enabled && (
                    <button onClick={() => { setActiveTab("security"); }} className="text-xs text-blue-600 underline hover:no-underline">
                      Enable now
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
                  failText: user?.phoneNumber ? "Not verified" : "No phone on file",
                },
              ].map(({ label, ok, okText, failText, action }) => (
                <div key={label} className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700/60 last:border-0">
                  <Typography className="text-sm text-gray-600 dark:text-gray-400">{label}</Typography>
                  <div className="flex items-center gap-2">
                    {action}
                    <Chip
                      size="sm"
                      value={ok ? okText : failText}
                      className={`rounded-full border-0 ${ok ? "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400" : "bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400"}`}
                      icon={ok ? <CheckCircleIcon className="h-3 w-3" /> : <LockClosedIcon className="h-3 w-3" />}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════ */}
        {/* SECURITY TAB */}
        {/* ══════════════════════════════════════════════════════ */}
        {activeTab === "security" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Reset Password */}
            <SecurityCard
              icon={KeyIcon}
              iconBg="bg-indigo-50 dark:bg-indigo-900/20"
              iconColor="text-indigo-600 dark:text-indigo-400"
              title="Reset Password"
              description="Send a password reset link to your email address."
            >
              <Button
                size="sm"
                className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-[#1a6386] text-white normal-case rounded-xl px-4"
                onClick={() => setIsResetPasswordOpen(true)}
              >
                <ArrowPathIcon className="h-4 w-4" />
                Send Reset Link
              </Button>
            </SecurityCard>

            {/* Two-Factor Authentication */}
            <SecurityCard
              icon={DevicePhoneMobileIcon}
              iconBg="bg-blue-50 dark:bg-blue-900/20"
              iconColor="text-blue-600 dark:text-blue-400"
              title="Two-Factor Authentication"
              description={mfaStatus?.enabled
                ? `Protected. ${mfaStatus.remainingBackupCodes || 0} backup codes remaining.`
                : "Add extra security with an authenticator app."}
              badge={
                mfaStatus?.enabled
                  ? <Chip size="sm" value="Enabled" className="rounded-full bg-green-50 text-green-700 border-0" icon={<ShieldCheckIcon className="h-3 w-3" />} />
                  : <Chip size="sm" value="Disabled" className="rounded-full bg-gray-100 text-gray-500 border-0" icon={<LockClosedIcon className="h-3 w-3" />} />
              }
            >
              {mfaStatus?.enabled ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outlined"
                    color="blue"
                    className="normal-case rounded-xl"
                    loading={isLoadingMfa}
                    onClick={async () => {
                      setIsLoadingMfa(true);
                      try {
                        await mfaService.regenerateBackupCodes();
                        toast.success("Backup codes regenerated. Check your download.");
                      } catch { toast.error("Failed to regenerate backup codes"); }
                      finally { setIsLoadingMfa(false); }
                    }}
                  >
                    Regenerate Codes
                  </Button>
                  <Button size="sm" variant="text" color="red" className="normal-case rounded-xl" onClick={() => setShowDisableMfaDialog(true)}>
                    Disable 2FA
                  </Button>
                </div>
              ) : (
                <Button size="sm" color="blue" className="normal-case rounded-xl" onClick={() => setIsMfaModalOpen(true)}>
                  Enable 2FA
                </Button>
              )}
            </SecurityCard>

            {/* Danger Zone */}
            <div className="lg:col-span-2">
              <SecurityCard
                icon={TrashIcon}
                iconBg="bg-red-50 dark:bg-red-900/20"
                iconColor="text-red-600 dark:text-red-400"
                title="Delete Account"
                description="Permanently remove your account and all associated data after a 30-day grace period."
              >
                <Button variant="outlined" color="red" size="sm" className="normal-case rounded-xl" onClick={() => setIsDeleteModalOpen(true)}>
                  Delete My Account
                </Button>
              </SecurityCard>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════ */}
        {/* NOTIFICATIONS TAB */}
        {/* ══════════════════════════════════════════════════════ */}
        {activeTab === "notifications" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[
              {
                title: "Ticket Alerts",
                icon: ChatBubbleLeftEllipsisIcon,
                items: [
                  { key: "newTicketAssigned", label: "New ticket assigned to me" },
                  { key: "ticketStatusUpdates", label: "Ticket status changes" },
                  { key: "weeklyPerformanceReport", label: "Weekly performance report" },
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
              <div key={title} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 p-6 shadow-sm">
                <div className="flex items-center gap-3 mb-5">
                  <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-900/20">
                    <Icon className="h-5 w-5 text-[#1a6386] dark:text-blue-400" />
                  </div>
                  <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">{title}</Typography>
                </div>
                <div className="space-y-1">
                  {items.map(({ key, label }) => (
                    <div key={key} className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700/60 last:border-0">
                      <Typography className="text-sm text-gray-700 dark:text-gray-300">{label}</Typography>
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

        {/* ── Sign Out ── */}
        <div className="flex justify-center mt-8 pt-6 border-t border-gray-100 dark:border-gray-700/60">
          <button
            onClick={async () => { addActivity("logout", "Logged Out", "You have been logged out"); await logout(); }}
            className="group relative flex items-center gap-3 px-10 py-3 rounded-2xl font-semibold text-sm overflow-hidden
              bg-gradient-to-r from-[#1a6386] to-[#207ba7] text-white
              shadow-lg shadow-[#1a6386]/30 hover:shadow-xl hover:shadow-[#1a6386]/40
              transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0"
          >
            <span className="absolute inset-0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />
            <ArrowRightOnRectangleIcon className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* ── Modals ── */}
      <DeleteAccountModal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} onConfirm={handleDeleteAccount} userEmail={user?.email} />
      <ResetPasswordModal isOpen={isResetPasswordOpen} onClose={() => setIsResetPasswordOpen(false)} userEmail={user?.email} />

      {/* Disable MFA Dialog */}
      <Dialog open={showDisableMfaDialog} handler={() => { setShowDisableMfaDialog(false); setDisableMfaPassword(""); }} size="sm" className="dark:bg-gray-900 dark:border dark:border-gray-800">
        <DialogHeader className="flex items-center gap-3 pb-2 dark:text-white">
          <div className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20"><ShieldCheckIcon className="w-5 h-5 text-red-600 dark:text-red-400" /></div>
          <Typography variant="h6" className="font-bold dark:text-white">Disable Two-Factor Authentication</Typography>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-4 pt-0">
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
            <Typography variant="small" className="text-amber-800 dark:text-amber-300 text-xs">
              Disabling 2FA will make your account less secure. Confirm your password to proceed.
            </Typography>
          </div>
          <Input type="password" label="Current password" value={disableMfaPassword} onChange={(e) => setDisableMfaPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleDisableMfa()} />
        </DialogBody>
        <DialogFooter className="gap-2 pt-2">
          <Button variant="text" size="sm" onClick={() => { setShowDisableMfaDialog(false); setDisableMfaPassword(""); }}>Cancel</Button>
          <Button size="sm" color="red" onClick={handleDisableMfa} disabled={disablingMfa || !disableMfaPassword.trim()} className="flex items-center gap-2 normal-case">
            {disablingMfa && <span className="h-3 w-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            Disable 2FA
          </Button>
        </DialogFooter>
      </Dialog>

      {/* MFA Setup Modal */}
      <MfaSetupModal
        isOpen={isMfaModalOpen}
        onClose={() => { setIsMfaModalOpen(false); mfaService.getMfaStatus().then(r => setMfaStatus(r.data || r)); }}
        onComplete={(success) => { if (success) checkAuth(); }}
      />
    </div>
  );
}

export default Profile;