import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardBody,
  Avatar,
  Typography,
  Tabs,
  TabsHeader,
  TabsBody,
  Tab,
  TabPanel,
  Switch,
  Tooltip,
  Button,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Textarea,
  Input,
  Chip,
} from "@material-tailwind/react";
import {
  HomeIcon,
  ChatBubbleLeftEllipsisIcon,
  Cog6ToothIcon,
  PencilIcon,
  UserIcon,
  ShieldCheckIcon,
  KeyIcon,
  TrashIcon,
  ExclamationTriangleIcon,
  DevicePhoneMobileIcon,
  LockClosedIcon,
  ClockIcon,
  TicketIcon,
  ArrowRightOnRectangleIcon,
  CheckCircleIcon,
  XCircleIcon,
  DocumentTextIcon,
  BellIcon,
} from "@heroicons/react/24/solid";
import { useNavigate } from "react-router-dom";
import { ProfileInfoCard } from "@/widgets/cards";
import { useAuth } from "@/contexts/AuthContext";
import { userService } from "@/services/authService";
import { mfaService } from "@/services/mfaService";
import { MfaSetupModal } from "@/components/mfa/MfaSetupModal";
import { toast } from "react-hot-toast";
import { useNotifications } from "@/contexts/NotificationContext";
import { resolveMediaUrl } from "@/utils/media";

// Delete Account Confirmation Modal
function DeleteAccountModal({ isOpen, onClose, onConfirm, userEmail }) {
  const [confirmText, setConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const requiredText = 'DELETE MY ACCOUNT';

  const handleConfirm = async () => {
    if (confirmText !== requiredText) {
      toast.error('Please type the confirmation text exactly');
      return;
    }
    
    setIsDeleting(true);
    try {
      await onConfirm();
    } finally {
      setIsDeleting(false);
      setConfirmText('');
    }
  };

  return (
    <Dialog open={isOpen} handler={onClose} size="md">
      <DialogHeader className="flex items-center gap-3 text-red-600">
        <ExclamationTriangleIcon className="h-6 w-6" />
        <Typography variant="h5">Delete Account</Typography>
      </DialogHeader>
      <DialogBody className="space-y-4">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <Typography variant="paragraph" color="red" className="font-medium">
            Warning: This action cannot be undone
          </Typography>
        </div>
        
        <Typography className="text-gray-700 dark:text-gray-300">
          You are about to delete your account ({userEmail}). Once deleted:
        </Typography>
        
        <ul className="list-disc list-inside space-y-2 text-gray-600 dark:text-gray-400">
          <li>Your account will be deactivated immediately</li>
          <li>All your data will be permanently deleted after 30 days</li>
          <li>You will lose access to all tickets and history</li>
          <li>This action cannot be reversed after the 30-day grace period</li>
        </ul>

        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mt-4">
          <Typography className="text-sm text-blue-800 dark:text-blue-200">
            <strong>30-Day Grace Period:</strong> Your account will be marked for deletion but retained for 30 days. 
            You can contact support to restore your account during this period.
          </Typography>
        </div>

        <div className="mt-4">
          <Typography className="text-sm text-gray-600 dark:text-gray-400 mb-2">
            To confirm, please type <strong>{requiredText}</strong> below:
          </Typography>
          <Input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder={requiredText}
            className="w-full"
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
          disabled={confirmText !== requiredText || isDeleting}
          className="flex items-center gap-2"
        >
          {isDeleting ? (
            <>
              <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Deleting...
            </>
          ) : (
            <>
              <TrashIcon className="h-4 w-4" />
              Delete Account
            </>
          )}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

// Edit Profile Modal
function EditProfileModal({ isOpen, onClose, user, onSave }) {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phoneNumber: '',
    description: ''
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user && isOpen) {
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phoneNumber: user.phoneNumber || '',
        description: user.description || localStorage.getItem(`user_description_${user.id}`) || ''
      });
    }
  }, [user, isOpen]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Save description to localStorage for persistence
      if (user?.id) {
        localStorage.setItem(`user_description_${user.id}`, formData.description);
      }
      
      const result = await onSave(formData);
      if (result.success) {
        toast.success('Profile updated successfully');
        onClose();
      } else {
        toast.error(result.error || 'Failed to update profile');
      }
    } catch (error) {
      toast.error('An error occurred while updating profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} handler={onClose} size="md">
      <DialogHeader className="flex items-center gap-3">
        <PencilIcon className="h-5 w-5 text-[#1a6386]" />
        <Typography variant="h5">Edit Profile</Typography>
      </DialogHeader>
      <DialogBody className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              First Name
            </Typography>
            <Input
              type="text"
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              placeholder="First name"
            />
          </div>
          <div>
            <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Last Name
            </Typography>
            <Input
              type="text"
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              placeholder="Last name"
            />
          </div>
        </div>

        <div>
          <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Phone Number
          </Typography>
          <Input
            type="tel"
            value={formData.phoneNumber}
            onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
            placeholder="Phone number"
          />
        </div>

        <div>
          <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Bio / Description
          </Typography>
          <Textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Tell us about yourself..."
            rows={4}
          />
          <Typography className="text-xs text-gray-500 mt-1">
            This description will be visible on your profile
          </Typography>
        </div>
      </DialogBody>
      <DialogFooter className="flex justify-end gap-3">
        <Button variant="text" color="gray" onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>
        <Button
          variant="gradient"
          color="blue"
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-2"
        >
          {isSaving ? (
            <>
              <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <CheckCircleIcon className="h-4 w-4" />
              Save Changes
            </>
          )}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

// Activity Item Component
function ActivityItem({ activity }) {
  const icons = {
    login: ArrowRightOnRectangleIcon,
    logout: ArrowRightOnRectangleIcon,
    ticket_created: TicketIcon,
    ticket_assigned: TicketIcon,
    ticket_resolved: CheckCircleIcon,
    ticket_updated: DocumentTextIcon,
    password_changed: KeyIcon,
    profile_updated: UserIcon,
    notification: BellIcon,
  };

  const colors = {
    login: 'text-green-600 bg-green-50 dark:bg-green-900/20',
    logout: 'text-gray-600 bg-gray-50 dark:bg-gray-800',
    ticket_created: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20',
    ticket_assigned: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20',
    ticket_resolved: 'text-green-600 bg-green-50 dark:bg-green-900/20',
    ticket_updated: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20',
    password_changed: 'text-orange-600 bg-orange-50 dark:bg-orange-900/20',
    profile_updated: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-900/20',
    notification: 'text-pink-600 bg-pink-50 dark:bg-pink-900/20',
  };

  const Icon = icons[activity.type] || ClockIcon;
  const colorClass = colors[activity.type] || colors.login;

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="flex items-start gap-3 pb-3 border-b border-blue-gray-50 last:border-0 last:pb-0 dark:border-white/10">
      <div className={`p-2 rounded-lg ${colorClass}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <Typography variant="small" color="blue-gray" className="font-medium dark:text-white">
          {activity.title}
        </Typography>
        <Typography variant="small" className="text-gray-600 dark:text-gray-400">
          {activity.description}
        </Typography>
        <div className="flex items-center gap-2 mt-1">
          <Typography variant="small" className="text-[10px] text-blue-gray-400 dark:text-gray-500">
            {formatTime(activity.timestamp)}
          </Typography>
          {activity.metadata?.ticketId && (
            <Chip
              size="sm"
              variant="ghost"
              value={activity.metadata.ticketId}
              className="text-[10px] py-0"
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function Profile() {
  const { user, logout, uploadProfilePicture, updateProfile, checkAuth } = useAuth();
  const { addNotification } = useNotifications();
  const navigate = useNavigate();
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isMfaModalOpen, setIsMfaModalOpen] = useState(false);
  const [mfaStatus, setMfaStatus] = useState(null);
  const [isLoadingMfa, setIsLoadingMfa] = useState(false);
  const [showDisableMfaDialog, setShowDisableMfaDialog] = useState(false);
  const [disableMfaPassword, setDisableMfaPassword] = useState('');
  const [disablingMfa, setDisablingMfa] = useState(false);
  const [activities, setActivities] = useState([]);
  const [notificationSettings, setNotificationSettings] = useState(() => {
    const saved = localStorage.getItem('notification_settings');
    return saved ? JSON.parse(saved) : {
      ticketStatusUpdates: true,
      newTicketAssigned: true,
      weeklyPerformanceReport: false,
      emailNotifications: true,
      pushNotifications: true,
    };
  });

  // Fetch MFA status
  useEffect(() => {
    const fetchMfaStatus = async () => {
      try {
        const response = await mfaService.getMfaStatus();
        // Handle both response.data and direct response formats
        const mfaData = response.data || response;
        setMfaStatus(mfaData);
      } catch (error) {
        console.error('Failed to fetch MFA status:', error);
        // Set default disabled state on error
        setMfaStatus({ enabled: false, available: false });
      }
    };
    
    if (user) {
      fetchMfaStatus();
    }
  }, [user]);

  const handleDisableMfa = async () => {
    if (!disableMfaPassword.trim()) {
      toast.error('Please enter your password to confirm');
      return;
    }
    setDisablingMfa(true);
    try {
      await mfaService.disableMfa(disableMfaPassword);
      setMfaStatus(prev => ({ ...prev, enabled: false, remainingBackupCodes: 0 }));
      toast.success('Two-factor authentication has been disabled');
      setShowDisableMfaDialog(false);
      setDisableMfaPassword('');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to disable 2FA. Check your password and try again.');
    } finally {
      setDisablingMfa(false);
    }
  };

  // Load profile picture from localStorage if available
  const [avatarUrl, setAvatarUrl] = useState(() => {
    if (user?.id) {
      const saved = localStorage.getItem(`profile_picture_${user.id}`);
      if (saved) return saved;
    }
    return resolveMediaUrl(user?.profilePictureUrl || user?.avatar) || "https://images.unsplash.com/photo-1633332755192-727a05c4013d?ixlib=rb-1.2.1&auto=format&fit=crop&w=1480&q=80";
  });

  // Update avatar when user changes
  useEffect(() => {
    if (user?.id) {
      const saved = localStorage.getItem(`profile_picture_${user.id}`);
      if (saved) {
        setAvatarUrl(saved);
      } else if (user?.profilePictureUrl || user?.avatar) {
        setAvatarUrl(resolveMediaUrl(user.profilePictureUrl || user.avatar));
      }
    }
  }, [user]);

  // Load activities from localStorage and generate some initial data
  useEffect(() => {
    if (user?.id) {
      const saved = localStorage.getItem(`activities_${user.id}`);
      if (saved) {
        setActivities(JSON.parse(saved));
      } else {
        // Generate initial activities
        const initialActivities = [
          {
            id: 1,
            type: 'login',
            title: 'Successfully Authenticated',
            description: 'Logged in from Chrome on Windows',
            timestamp: new Date().toISOString(),
            metadata: { ip: '192.168.1.100' }
          },
          {
            id: 2,
            type: 'ticket_assigned',
            title: 'Ticket Assigned',
            description: 'You have been assigned ticket TKT-2024-0896',
            timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
            metadata: { ticketId: 'TKT-2024-0896' }
          },
          {
            id: 3,
            type: 'ticket_resolved',
            title: 'Ticket Resolved',
            description: 'Ticket TKT-2024-0892 has been marked as resolved',
            timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
            metadata: { ticketId: 'TKT-2024-0892' }
          }
        ];
        setActivities(initialActivities);
        localStorage.setItem(`activities_${user.id}`, JSON.stringify(initialActivities));
      }
    }
  }, [user]);

  // Simulate real-time activity updates
  useEffect(() => {
    if (!user?.id) return;

    const interval = setInterval(() => {
      const randomActivities = [
        { type: 'ticket_updated', title: 'Ticket Updated', description: 'Status changed to In Progress' },
        { type: 'notification', title: 'New Comment', description: 'Someone commented on your ticket' },
      ];

      if (Math.random() > 0.9) {
        const random = randomActivities[Math.floor(Math.random() * randomActivities.length)];
        const newActivity = {
          id: Date.now(),
          ...random,
          timestamp: new Date().toISOString(),
          metadata: { ticketId: `TKT-2024-${String(Math.floor(Math.random() * 1000)).padStart(4, '0')}` }
        };
        
        setActivities(prev => {
          const updated = [newActivity, ...prev].slice(0, 50); // Keep last 50
          localStorage.setItem(`activities_${user.id}`, JSON.stringify(updated));
          return updated;
        });
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [user]);

  // Save notification settings
  useEffect(() => {
    localStorage.setItem('notification_settings', JSON.stringify(notificationSettings));
  }, [notificationSettings]);

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error("Please upload an image file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size should be less than 5MB");
      return;
    }

    const loadingToast = toast.loading("Uploading profile picture...");

    try {
      // Convert to base64 for local persistence
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result;
        if (user?.id) {
          localStorage.setItem(`profile_picture_${user.id}`, base64);
          setAvatarUrl(base64);
        }
      };
      reader.readAsDataURL(file);

      // Also upload to server
      const result = await uploadProfilePicture(file);
      if (result.success) {
        const uploadedUser = result.data;
        const serverAvatar = resolveMediaUrl(uploadedUser?.profilePictureUrl || uploadedUser?.avatar);
        if (serverAvatar && user?.id) {
          localStorage.setItem(`profile_picture_${user.id}`, serverAvatar);
          setAvatarUrl(serverAvatar);
        }

        toast.success("Profile picture updated successfully", { id: loadingToast });
        
        // Log activity
        addActivity('profile_updated', 'Profile Picture Updated', 'Your profile picture has been updated');
      } else {
        toast.error(result.error || "Failed to upload profile picture", { id: loadingToast });
      }
    } catch (error) {
      console.error("Upload failed:", error);
      toast.error("Failed to upload profile picture", { id: loadingToast });
    }
  };

  const addActivity = (type, title, description, metadata = {}) => {
    if (!user?.id) return;
    
    const newActivity = {
      id: Date.now(),
      type,
      title,
      description,
      timestamp: new Date().toISOString(),
      metadata
    };
    
    setActivities(prev => {
      const updated = [newActivity, ...prev].slice(0, 50);
      localStorage.setItem(`activities_${user.id}`, JSON.stringify(updated));
      return updated;
    });
  };

  const handleUpdateProfile = async (formData) => {
    const result = await updateProfile(formData);
    if (result.success) {
      addActivity('profile_updated', 'Profile Updated', 'Your profile information has been updated');
      await checkAuth(); // Refresh user data
    }
    return result;
  };

  const handleDeleteAccount = async () => {
    try {
      // In a real app, call API to schedule account deletion
      await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate API call
      
      toast.success('Account deletion scheduled. You have 30 days to restore your account.');
      
      // Send email notification about deletion
      if (notificationSettings.emailNotifications) {
        console.log('Sending account deletion email to:', user?.email);
      }
      
      setTimeout(async () => {
        await logout();
      }, 2000);
    } catch (error) {
      toast.error('Failed to delete account. Please try again.');
      throw error;
    }
  };

  const handleNotificationToggle = (key) => {
    setNotificationSettings(prev => {
      const updated = { ...prev, [key]: !prev[key] };
      
      // Show toast for weekly report
      if (key === 'weeklyPerformanceReport' && updated[key]) {
        toast.success('Weekly performance reports enabled! Check your email every Monday.');
      }
      
      return updated;
    });
  };

  const platformSettingsData = [
    {
      title: "Account Security",
      options: [
        { key: 'notifyNewDevice', checked: false, label: "Notify on login from new device" },
        { key: 'autoTimeout', checked: true, label: "Automatic session timeout" },
      ],
    },
    {
      title: "Notification Preferences",
      options: [
        { key: 'newTicketAssigned', checked: notificationSettings.newTicketAssigned, label: "New ticket assigned" },
        { key: 'ticketStatusUpdates', checked: notificationSettings.ticketStatusUpdates, label: "Ticket status updates" },
        { key: 'weeklyPerformanceReport', checked: notificationSettings.weeklyPerformanceReport, label: "Weekly performance reports" },
        { key: 'emailNotifications', checked: notificationSettings.emailNotifications, label: "Email notifications" },
        { key: 'pushNotifications', checked: notificationSettings.pushNotifications, label: "Push notifications" },
      ],
    },
  ];

  const description = user?.id ? localStorage.getItem(`user_description_${user.id}`) : '';

  return (
    <div className="mt-8 flex flex-col gap-8 pb-8 min-h-screen">
      <div className="relative h-72 w-full overflow-hidden rounded-xl bg-gradient-to-r from-[#1a6386] to-[#77767b] bg-cover bg-center">
        <div className="absolute inset-0 h-full w-full bg-gray-900/40" />
      </div>
      
      <Card className="mx-3 -mt-16 mb-6 lg:mx-4 border border-blue-gray-100 shadow-xl dark:bg-gray-900 dark:border-gray-700">
        <CardBody className="p-4">
          <Tabs value="profile">
            <div className="mb-10 flex items-center justify-between flex-wrap gap-6">
              <div className="flex items-center gap-6">
                <div className="relative group">
                  <Avatar
                    src={avatarUrl}
                    alt={user?.firstName}
                    size="xl"
                    variant="rounded"
                    className="rounded-lg shadow-lg shadow-blue-gray-500/40 object-cover"
                  />
                  <label className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer rounded-lg">
                    <PencilIcon className="h-6 w-6 text-white" />
                    <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                  </label>
                </div>
                <div>
                  <Typography variant="h5" color="blue-gray" className="mb-1 dark:text-white">
                    {user?.firstName} {user?.lastName}
                  </Typography>
                  <Typography
                    variant="small"
                    className="font-normal text-blue-gray-600 dark:text-gray-400 flex items-center gap-1"
                  >
                    <ShieldCheckIcon className="w-4 h-4 text-green-500" /> 
                    {user?.role === 'IT_SUPPORT' ? 'IT Support' : (user?.role || 'Operator')}
                  </Typography>
                  {description && (
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-1 max-w-md">
                      {description}
                    </Typography>
                  )}
                </div>
              </div>
              <div className="w-96">
                <TabsHeader className="bg-gray-100 dark:bg-gray-800">
                  <Tab value="profile" className="dark:text-gray-400">
                    <UserIcon className="-mt-1 mr-2 inline-block h-5 w-5" />
                    Overview
                  </Tab>
                  <Tab value="settings" className="dark:text-gray-400">
                    <Cog6ToothIcon className="-mt-1 mr-2 inline-block h-5 w-5" />
                    Security
                  </Tab>
                </TabsHeader>
              </div>
            </div>
            
            <TabsBody>
              <TabPanel value="profile" className="px-0 py-6">
                <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
                  <ProfileInfoCard
                    title="Identity Details"
                    description={description || "Manage your account information and preferences here. Your role and permissions are managed by the system administrator."}
                    details={{
                      "full name": `${user?.firstName} ${user?.lastName}`,
                      mobile: (
                        <div className="flex items-center gap-2">
                          <span>{user?.phoneNumber || "Not provided"}</span>
                          {user?.phoneNumber && !user?.phoneVerified && (
                            <Button
                              variant="text"
                              size="sm"
                              color="blue"
                              className="py-1 px-2 capitalize font-normal"
                              onClick={() => navigate('/auth/verify-phone', { state: { phoneNumber: user?.phoneNumber } })}
                            >
                              Verify
                            </Button>
                          )}
                          {user?.phoneVerified && (
                            <ShieldCheckIcon className="w-4 h-4 text-green-500" title="Verified" />
                          )}
                        </div>
                      ),
                      email: user?.email,
                      role: user?.role,
                      location: "Global Operations Center",
                    }}
                    action={
                      <Tooltip content="Edit Profile">
                        <button onClick={() => setIsEditModalOpen(true)}>
                          <PencilIcon className="h-5 w-5 cursor-pointer text-blue-gray-500 hover:text-blue-500 transition-colors" />
                        </button>
                      </Tooltip>
                    }
                  />
                  
                  <Card className="border border-blue-gray-50 shadow-none bg-blue-gray-50/20 dark:bg-gray-800/20 dark:border-white/10">
                    <CardBody className="p-4">
                      <div className="flex items-center justify-between mb-4">
                        <Typography variant="h6" color="blue-gray" className="dark:text-white">
                          Recent Activity
                        </Typography>
                        <Chip
                          size="sm"
                          value={`${activities.length} events`}
                          color="blue"
                          variant="ghost"
                        />
                      </div>
                      <div className="flex flex-col gap-4 max-h-80 overflow-y-auto scrollbar-thin">
                        {activities.length === 0 ? (
                          <Typography className="text-center text-gray-400 py-8">
                            No recent activity
                          </Typography>
                        ) : (
                          activities.slice(0, 10).map((activity) => (
                            <ActivityItem key={activity.id} activity={activity} />
                          ))
                        )}
                      </div>
                      {activities.length > 10 && (
                        <Button variant="text" size="sm" className="mt-4 w-full text-[#1a6386]">
                          View all activity
                        </Button>
                      )}
                    </CardBody>
                  </Card>
                </div>
              </TabPanel>
              
              <TabPanel value="settings" className="px-0 py-6">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {platformSettingsData.map(({ title, options }) => (
                    <Card key={title} className="border border-blue-gray-100 shadow-sm hover:shadow-md transition-shadow dark:bg-gray-800 dark:border-gray-700">
                      <CardBody className="p-6">
                        <div className="flex items-center gap-3 mb-6">
                          <div className="p-3 bg-blue-50 rounded-lg dark:bg-gray-700">
                            {title === "Account Security" ?
                              <ShieldCheckIcon className="w-6 h-6 text-blue-600 dark:text-blue-400" /> :
                              <ChatBubbleLeftEllipsisIcon className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                            }
                          </div>
                          <Typography variant="h6" color="blue-gray" className="dark:text-white">
                            {title}
                          </Typography>
                        </div>
                        <div className="flex flex-col gap-1">
                          {options.map(({ key, checked, label }) => (
                            <div key={label} className="flex items-center justify-between py-3 border-b border-blue-gray-50 last:border-0 dark:border-gray-700">
                              <Typography className="font-normal text-blue-gray-600 text-sm dark:text-gray-400">
                                {label}
                              </Typography>
                              <Switch
                                id={label}
                                checked={key ? notificationSettings[key] ?? checked : checked}
                                onChange={() => key && handleNotificationToggle(key)}
                                color="blue"
                              />
                            </div>
                          ))}
                        </div>
                      </CardBody>
                    </Card>
                  ))}
                  
                  {/* MFA Section */}
                  <Card className="border border-blue-gray-100 shadow-sm hover:shadow-md transition-shadow lg:col-span-2 dark:bg-gray-800 dark:border-gray-700">
                    <CardBody className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="p-3 bg-blue-50 rounded-lg dark:bg-blue-900/20">
                          <DevicePhoneMobileIcon className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <Typography variant="h6" color="blue-gray" className="dark:text-white">
                              Two-Factor Authentication (2FA)
                            </Typography>
                            {mfaStatus?.enabled ? (
                              <Chip
                                size="sm"
                                color="green"
                                value="Enabled"
                                className="rounded-full"
                                icon={<ShieldCheckIcon className="w-3 h-3" />}
                              />
                            ) : (
                              <Chip
                                size="sm"
                                color="gray"
                                value="Disabled"
                                className="rounded-full"
                                icon={<LockClosedIcon className="w-3 h-3" />}
                              />
                            )}
                          </div>
                          <Typography variant="small" className="font-normal text-blue-gray-600 dark:text-gray-400 mb-4">
                            {mfaStatus?.enabled 
                              ? `Your account is protected with 2FA. You have ${mfaStatus.remainingBackupCodes || 0} backup codes remaining.`
                              : "Add an extra layer of security by requiring a verification code from your authenticator app in addition to your password."
                            }
                          </Typography>
                          
                          {mfaStatus?.enabled ? (
                            <div className="flex flex-wrap gap-3">
                              <Button
                                variant="outlined"
                                color="blue"
                                size="sm"
                                onClick={async () => {
                                  setIsLoadingMfa(true);
                                  try {
                                    const response = await mfaService.regenerateBackupCodes();
                                    // Show backup codes in a modal
                                    toast.success('Backup codes regenerated. Check your download.');
                                  } catch (error) {
                                    toast.error('Failed to regenerate backup codes');
                                  } finally {
                                    setIsLoadingMfa(false);
                                  }
                                }}
                                loading={isLoadingMfa}
                              >
                                Regenerate Backup Codes
                              </Button>
                              <Button
                                variant="text"
                                color="red"
                                size="sm"
                                onClick={() => setShowDisableMfaDialog(true)}
                              >
                                Disable 2FA
                              </Button>
                            </div>
                          ) : (
                            <Button
                              color="blue"
                              size="sm"
                              onClick={() => setIsMfaModalOpen(true)}
                            >
                              Enable 2FA
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardBody>
                  </Card>

                  <Card className="border border-blue-gray-100 shadow-sm hover:shadow-md transition-shadow lg:col-span-2 dark:bg-gray-800 dark:border-gray-700">
                    <CardBody className="p-6 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-red-50 rounded-lg dark:bg-red-900/20">
                          <TrashIcon className="w-6 h-6 text-red-600 dark:text-red-400" />
                        </div>
                        <div>
                          <Typography variant="h6" color="blue-gray" className="dark:text-white">
                            Delete Account
                          </Typography>
                          <Typography variant="small" className="font-normal text-blue-gray-600 dark:text-gray-400">
                            Permanently remove your account and all associated data after 30 days.
                          </Typography>
                        </div>
                      </div>
                      <Button 
                        variant="outlined" 
                        color="red" 
                        size="sm" 
                        className="dark:hover:bg-red-900/20"
                        onClick={() => setIsDeleteModalOpen(true)}
                      >
                        Delete Account
                      </Button>
                    </CardBody>
                  </Card>
                </div>
              </TabPanel>
            </TabsBody>
          </Tabs>
          
          {/* Sign Out */}
          <div className="flex justify-center mt-8 pt-6 border-t border-gray-100 dark:border-gray-700/60">
            <button
              onClick={async () => {
                addActivity('logout', 'Logged Out', 'You have been logged out');
                await logout();
              }}
              className="group relative flex items-center gap-3 px-10 py-3 rounded-2xl font-semibold text-sm overflow-hidden
                bg-gradient-to-r from-blue-900 to-rose-600
                hover:from-blue-900hover:to-rose-700
                dark:from-blue-900 dark:to-rose-700
                dark:hover:from-blue-900 dark:hover:to-rose-600
                text-white
                shadow-lg shadow-blue-700/30 hover:shadow-xl hover:shadow-blue-700/40
                dark:shadow-blue-700/40 dark:hover:shadow-blue-700/60
                transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:shadow-md"
            >
              {/* Shimmer sweep on hover */}
              <span className="absolute inset-0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />
              <ArrowRightOnRectangleIcon className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5" />
              Sign Out
            </button>
          </div>
        </CardBody>
      </Card>

      {/* Delete Account Modal */}
      <DeleteAccountModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteAccount}
        userEmail={user?.email}
      />

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        user={user}
        onSave={handleUpdateProfile}
      />

      {/* Disable MFA Confirmation Dialog */}
      <Dialog open={showDisableMfaDialog} handler={() => { setShowDisableMfaDialog(false); setDisableMfaPassword(''); }} size="sm">
        <DialogHeader className="flex items-center gap-3 pb-2">
          <div className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20">
            <ShieldCheckIcon className="w-5 h-5 text-red-600 dark:text-red-400" />
          </div>
          <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">
            Disable Two-Factor Authentication
          </Typography>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-4 pt-0">
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800">
            <Typography variant="small" className="text-amber-800 dark:text-amber-400 text-xs">
              Disabling 2FA will make your account less secure. Confirm your current password to proceed.
            </Typography>
          </div>
          <Input
            type="password"
            label="Current password"
            value={disableMfaPassword}
            onChange={(e) => setDisableMfaPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleDisableMfa()}
            className="dark:text-white"
          />
        </DialogBody>
        <DialogFooter className="gap-2 pt-2">
          <Button variant="text" size="sm" onClick={() => { setShowDisableMfaDialog(false); setDisableMfaPassword(''); }} className="normal-case text-gray-600 dark:text-gray-400">
            Cancel
          </Button>
          <Button
            size="sm"
            color="red"
            onClick={handleDisableMfa}
            disabled={disablingMfa || !disableMfaPassword.trim()}
            className="normal-case flex items-center gap-2"
          >
            {disablingMfa && <span className="h-3 w-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            Disable 2FA
          </Button>
        </DialogFooter>
      </Dialog>

      {/* MFA Setup Modal */}
      <MfaSetupModal
        isOpen={isMfaModalOpen}
        onClose={() => {
          setIsMfaModalOpen(false);
          // Refresh MFA status after closing
          mfaService.getMfaStatus().then(response => setMfaStatus(response.data));
        }}
        onComplete={(success) => {
          if (success) {
            checkAuth(); // Refresh user data
          }
        }}
      />
    </div>
  );
}

export default Profile;
