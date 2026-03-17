import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Input, Textarea, Button, Typography } from "@material-tailwind/react";
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  UserIcon,
  PhoneIcon,
  DocumentTextIcon,
  PencilIcon,
} from "@heroicons/react/24/solid";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { resolveMediaUrl } from "@/utils/media";
import { toast } from "react-hot-toast";

export function ProfileEdit() {
  const { user, uploadProfilePicture, updateProfile, checkAuth } = useAuth();
  const { addActivity } = useNotifications();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    phoneNumber: "",
    description: "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        phoneNumber: user.phoneNumber || "",
        description:
          user.description ||
          (user.id ? localStorage.getItem(`user_description_${user.id}`) : "") ||
          "",
      });

      const saved = user.id ? localStorage.getItem(`profile_picture_${user.id}`) : null;
      setAvatarUrl(
        saved ||
          resolveMediaUrl(user.profilePictureUrl || user.avatar) ||
          "https://images.unsplash.com/photo-1633332755192-727a05c4013d?ixlib=rb-1.2.1&auto=format&fit=crop&w=1480&q=80"
      );
    }
  }, [user]);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Please upload an image file"); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("File size must be under 5 MB"); return; }

    setIsUploadingAvatar(true);
    const loadingToast = toast.loading("Uploading photo...");
    try {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (user?.id) localStorage.setItem(`profile_picture_${user.id}`, reader.result);
        setAvatarUrl(reader.result);
      };
      reader.readAsDataURL(file);

      const result = await uploadProfilePicture(file);
      if (result.success) {
        const serverUrl = resolveMediaUrl(result.data?.profilePictureUrl || result.data?.avatar);
        if (serverUrl && user?.id) { localStorage.setItem(`profile_picture_${user.id}`, serverUrl); setAvatarUrl(serverUrl); }
        toast.success("Photo updated", { id: loadingToast });
      } else {
        toast.error(result.error || "Upload failed", { id: loadingToast });
      }
    } catch {
      toast.error("Upload failed", { id: loadingToast });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSave = async () => {
    if (!formData.firstName.trim()) { toast.error("First name is required"); return; }
    setIsSaving(true);
    try {
      if (user?.id) localStorage.setItem(`user_description_${user.id}`, formData.description);
      const result = await updateProfile(formData);
      if (result.success) {
        addActivity("profile_updated", "Profile Updated", "Your profile information has been updated");
        await checkAuth();
        toast.success("Profile saved successfully");
        navigate("/dashboard/profile");
      } else {
        toast.error(result.error || "Failed to save profile");
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setIsSaving(false);
    }
  };

  const field = (label, icon, children) => (
    <div>
      <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
        {icon}
        {label}
      </label>
      {children}
    </div>
  );

  return (
    <div className="min-h-screen pb-16">
      {/* ── Header bar ── */}
      <div className="sticky top-0 z-20 bg-white/80 dark:bg-gray-900/80 backdrop-blur border-b border-gray-100 dark:border-gray-700 px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => navigate("/dashboard/profile")}
          className="flex items-center gap-2 text-sm font-semibold text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Back to Profile
        </button>
        <Typography variant="h6" className="text-gray-900 dark:text-white font-bold">Edit Profile</Typography>
        <Button
          size="sm"
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-2 normal-case rounded-xl bg-gradient-to-r from-[#1a6386] to-[#2196a0] text-white px-5"
        >
          {isSaving
            ? <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            : <CheckCircleIcon className="h-4 w-4" />}
          {isSaving ? "Saving..." : "Save"}
        </Button>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-8 space-y-6">
        {/* ── Avatar section ── */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 p-6 shadow-sm">
          <Typography variant="h6" className="font-bold text-gray-900 dark:text-white mb-4">Profile Photo</Typography>
          <div className="flex items-center gap-5">
            <div className="relative group flex-shrink-0">
              <div className="w-20 h-20 rounded-2xl ring-4 ring-white dark:ring-gray-800 shadow-md overflow-hidden">
                <img
                  src={avatarUrl}
                  alt="Profile"
                  className="w-full h-full object-cover"
                  onError={(e) => { e.target.src = "https://images.unsplash.com/photo-1633332755192-727a05c4013d?ixlib=rb-1.2.1&auto=format&fit=crop&w=1480&q=80"; }}
                />
              </div>
              {isUploadingAvatar && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-2xl">
                  <div className="h-6 w-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>
            <div>
              <label className="flex items-center gap-2 cursor-pointer px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors w-fit">
                <PencilIcon className="h-4 w-4" />
                Change Photo
                <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
              </label>
              <Typography className="text-xs text-gray-400 mt-2">JPG, PNG or GIF — max 5 MB</Typography>
            </div>
          </div>
        </div>

        {/* ── Personal info ── */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 p-6 shadow-sm space-y-5">
          <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">Personal Information</Typography>

          <div className="grid grid-cols-2 gap-4">
            {field("First Name", <UserIcon className="h-3.5 w-3.5 text-gray-400" />,
              <Input
                type="text"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                placeholder="First name"
                className="dark:text-white"
              />
            )}
            {field("Last Name", <UserIcon className="h-3.5 w-3.5 text-gray-400" />,
              <Input
                type="text"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                placeholder="Last name"
                className="dark:text-white"
              />
            )}
          </div>

          {field("Phone Number", <PhoneIcon className="h-3.5 w-3.5 text-gray-400" />,
            <Input
              type="tel"
              value={formData.phoneNumber}
              onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
              placeholder="+1 (555) 000-0000"
              className="dark:text-white"
            />
          )}

          {field("Bio / Description", <DocumentTextIcon className="h-3.5 w-3.5 text-gray-400" />,
            <>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Tell your team a bit about yourself..."
                rows={4}
                className="dark:text-white"
              />
              <Typography className="text-xs text-gray-400 mt-1">
                Visible on your profile page.
              </Typography>
            </>
          )}
        </div>

        {/* ── Read-only info ── */}
        <div className="bg-gray-50 dark:bg-gray-800/60 rounded-2xl border border-gray-100 dark:border-gray-700 p-6 space-y-3">
          <Typography className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Read-only</Typography>
          {[
            { label: "Email", value: user?.email },
            { label: "Role", value: user?.role?.replace(/_/g, " ") },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between">
              <Typography className="text-sm text-gray-500 dark:text-gray-400">{label}</Typography>
              <Typography className="text-sm font-semibold text-gray-700 dark:text-gray-300">{value || "—"}</Typography>
            </div>
          ))}
          <Typography className="text-xs text-gray-400 pt-1">
            Email and role changes must be requested from an administrator.
          </Typography>
        </div>

        {/* ── Bottom save button ── */}
        <Button
          fullWidth
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center justify-center gap-2 normal-case rounded-2xl py-3.5 bg-gradient-to-r from-[#1a6386] to-[#2196a0] text-white text-sm font-semibold shadow-lg"
        >
          {isSaving
            ? <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            : <CheckCircleIcon className="h-5 w-5" />}
          {isSaving ? "Saving changes..." : "Save Changes"}
        </Button>
      </div>
    </div>
  );
}

export default ProfileEdit;
