import { Suspense, useState, useRef, useCallback } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import {
  Sidenav,
  DashboardNavbar,
  Footer,
  AiChatWidget,
} from "@/widgets/layout";
import routes from "@/routes";
import { useMaterialTailwindController } from "@/context";
import { useNotifications } from "@/contexts/NotificationContext";
import { useAuth } from "@/contexts/AuthContext";
import notificationService from "@/services/notificationService";
import {
  XMarkIcon,
  ExclamationTriangleIcon,
  EnvelopeIcon,
  ArrowRightOnRectangleIcon,
  PaperClipIcon,
  PaperAirplaneIcon,
  ShieldExclamationIcon,
} from "@heroicons/react/24/solid";
import { toast } from "react-hot-toast";

/* ─── Contact Admin Mail Modal ──────────────────────────────────────────── */
function ContactAdminMailModal({ open, onClose }) {
  const { user } = useAuth();
  const fileInputRef = useRef(null);
  const [form, setForm] = useState({
    subject: "Session Terminated — Restore Access Request",
    description: "",
  });
  const [files, setFiles] = useState([]);
  const [sending, setSending] = useState(false);

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    setFiles(prev => [...prev, ...selected].slice(0, 5));
  };

  const removeFile = (idx) => setFiles(prev => prev.filter((_, i) => i !== idx));

  const handleSend = useCallback(async () => {
    if (!form.description.trim()) {
      toast.error("Please add a description");
      return;
    }
    setSending(true);
    try {
      const senderName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email || "A user";
      const fileNames = files.map(f => f.name).join(", ");
      await notificationService.sendNotification({
        type: "SESSION_RESTORE_REQUEST",
        recipientRole: "ADMIN",
        subject: form.subject,
        content: `${senderName} (${user?.email || ""}) has requested session restoration.\n\n${form.description}${fileNames ? `\n\nAttachments: ${fileNames}` : ""}`,
        priority: "high",
        metadata: {
          requesterId: user?.id,
          requesterEmail: user?.email,
          navigateTo: "/dashboard/identity",
        },
      });
      await notificationService.sendEmail({
        to: "admins",
        subject: `[VegaOps] ${form.subject}`,
        body: `${senderName} (${user?.email}) is requesting session restoration.\n\n${form.description}${fileNames ? `\nAttachments: ${fileNames}` : ""}`,
        priority: "high",
      });
      toast.success("Message sent to admin team");
      onClose();
    } catch (err) {
      toast.error("Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  }, [form, files, user, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[600] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 flex items-center justify-between border-b border-gray-100 dark:border-gray-800 bg-indigo-50 dark:bg-indigo-950/30">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center">
              <EnvelopeIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <p className="font-semibold text-sm text-gray-900 dark:text-white">Contact Admin</p>
              <p className="text-[10px] text-gray-500 dark:text-gray-400">Request session restoration</p>
            </div>
          </div>
          <button onClick={onClose} disabled={sending} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-5 space-y-4">
          {/* To */}
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">To</p>
            <div className="px-3 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs text-gray-600 dark:text-gray-300 flex items-center gap-2">
              <span className="px-1.5 py-0.5 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 rounded text-[10px] font-semibold">All Admins</span>
              <span className="text-gray-400">admin@vegaops.internal</span>
            </div>
          </div>

          {/* Subject */}
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Subject</p>
            <input
              value={form.subject}
              onChange={e => setForm(p => ({ ...p, subject: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/50 transition"
            />
          </div>

          {/* Description */}
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Description</p>
            <textarea
              value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              rows={4}
              placeholder="Explain why your session was terminated and request restoration..."
              className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/50 transition resize-none"
            />
          </div>

          {/* Attachments */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Attachments</p>
              <button onClick={() => fileInputRef.current?.click()} className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline">+ Add file</button>
            </div>
            <input ref={fileInputRef} type="file" multiple accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.txt" className="hidden" onChange={handleFileChange} />
            {files.length === 0 ? (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-3 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl text-xs text-gray-400 dark:text-gray-500 hover:border-indigo-400 hover:text-indigo-500 transition-colors flex items-center justify-center gap-2"
              >
                <PaperClipIcon className="w-3.5 h-3.5" />
                Click to attach files (images, PDF, docs)
              </button>
            ) : (
              <div className="space-y-1.5">
                {files.map((f, i) => (
                  <div key={i} className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                    <span className="text-xs text-gray-600 dark:text-gray-300 truncate flex-1 mr-2">{f.name}</span>
                    <span className="text-[10px] text-gray-400">{(f.size / 1024).toFixed(1)}KB</span>
                    <button onClick={() => removeFile(i)} className="ml-2 text-gray-400 hover:text-red-500 transition-colors"><XMarkIcon className="w-3.5 h-3.5" /></button>
                  </div>
                ))}
                <button onClick={() => fileInputRef.current?.click()} className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline">+ Add another</button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end gap-2">
          <button onClick={onClose} disabled={sending} className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors">
            Cancel
          </button>
          <button
            onClick={handleSend}
            disabled={sending || !form.description.trim()}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition-colors"
          >
            <PaperAirplaneIcon className="w-3.5 h-3.5" />
            {sending ? "Sending…" : "Send Message"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Session Terminated Banner ─────────────────────────────────────────── */
function SessionTerminatedBanner() {
  const { sessionTerminatedEvent, clearSessionTerminated } = useNotifications();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [contactOpen, setContactOpen] = useState(false);

  if (!sessionTerminatedEvent) return null;

  return (
    <>
      <div className="fixed inset-0 z-[500] flex items-end justify-center p-6 pointer-events-none">
        <div className="pointer-events-auto w-full max-w-lg rounded-2xl bg-white dark:bg-gray-900 border border-red-200 dark:border-red-900/50 shadow-2xl overflow-hidden animate-slide-up">
          {/* Red accent top */}
          <div className="h-1 w-full bg-gradient-to-r from-red-500 to-rose-600" />

          <div className="px-5 py-5">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                <ShieldExclamationIcon className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-gray-900 dark:text-white text-sm">Sessions Terminated by Administrator</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Your active sessions have been terminated by an admin. You can still browse, but you may need to re-authenticate for secure actions. Contact your admin to restore full access.
                </p>

                <div className="mt-4 flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => setContactOpen(true)}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                  >
                    <EnvelopeIcon className="w-3.5 h-3.5" />
                    Contact Admin
                  </button>
                  <button
                    onClick={() => { logout(); clearSessionTerminated(); }}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-red-600 hover:bg-red-700 text-white transition-colors"
                  >
                    <ArrowRightOnRectangleIcon className="w-3.5 h-3.5" />
                    Logout
                  </button>
                  <button
                    onClick={clearSessionTerminated}
                    className="px-4 py-2 text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ContactAdminMailModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </>
  );
}

/* ─── Dashboard Layout ──────────────────────────────────────────────────── */
export function Dashboard() {
  const [controller, dispatch] = useMaterialTailwindController();
  const { sidenavType } = controller;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-gray-900 dark:bg-[#030712] dark:text-gray-100 transition-colors duration-300">
      <Sidenav
        routes={routes}
        brandImg={
          sidenavType === "dark" ? "/img/logo-ct.png" : "/img/logo-ct-dark.png"
        }
      />
      <div className="xl:ml-72 flex flex-col min-h-screen transition-all duration-300">
        <DashboardNavbar />
        <div className="flex-grow p-4 md:p-6 lg:p-8">
          <Suspense
            fallback={(
              <div className="flex items-center justify-center py-12 text-gray-500 dark:text-gray-400">
                Loading...
              </div>
            )}
          >
            <Routes>
              {routes.map(
                ({ layout, pages }) =>
                  layout === "dashboard" &&
                  pages.map(({ path, element }) => (
                    <Route key={path} exact path={path} element={element} />
                  ))
              )}
              <Route path="/" element={<Navigate to="/dashboard/home" replace />} />
            </Routes>
          </Suspense>
        </div>
        <div className="text-gray-500 dark:text-gray-600 px-6 py-4 border-t border-gray-100 dark:border-gray-800/50">
          <Footer />
        </div>
      </div>
      <AiChatWidget />
      <SessionTerminatedBanner />
    </div>
  );

}

Dashboard.displayName = "/src/layout/dashboard.jsx";

export default Dashboard;
