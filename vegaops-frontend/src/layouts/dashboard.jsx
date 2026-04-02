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
    setFiles((prev) => [...prev, ...selected].slice(0, 5));
  };

  const removeFile = (idx) =>
    setFiles((prev) => prev.filter((_, i) => i !== idx));

  const handleSend = useCallback(async () => {
    if (!form.description.trim()) {
      toast.error("Please add a description");
      return;
    }
    setSending(true);
    try {
      const senderName =
        [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
        user?.email ||
        "A user";
      const fileNames = files.map((f) => f.name).join(", ");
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
    <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900">
        {/* Header */}
        <div className="dark:bg-indigo-950/30 flex items-center justify-between border-b border-gray-100 bg-indigo-50 px-5 py-4 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-900/50">
              <EnvelopeIcon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                Contact Admin
              </p>
              <p className="text-[10px] text-gray-500 dark:text-gray-400">
                Request session restoration
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={sending}
            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-200"
          >
            <XMarkIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-5 py-5">
          {/* To */}
          <div>
            <p className="mb-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
              To
            </p>
            <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
              <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                All Admins
              </span>
              <span className="text-gray-400">admin@vegaops.internal</span>
            </div>
          </div>

          {/* Subject */}
          <div>
            <p className="mb-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
              Subject
            </p>
            <input
              value={form.subject}
              onChange={(e) =>
                setForm((p) => ({ ...p, subject: e.target.value }))
              }
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 transition focus:outline-none focus:ring-2 focus:ring-indigo-400/50 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>

          {/* Description */}
          <div>
            <p className="mb-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
              Description
            </p>
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm((p) => ({ ...p, description: e.target.value }))
              }
              rows={4}
              placeholder="Explain why your session was terminated and request restoration..."
              className="w-full resize-none rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 transition focus:outline-none focus:ring-2 focus:ring-indigo-400/50 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>

          {/* Attachments */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Attachments
              </p>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="text-[10px] text-indigo-600 hover:underline dark:text-indigo-400"
              >
                + Add file
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.txt"
              className="hidden"
              onChange={handleFileChange}
            />
            {files.length === 0 ? (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-200 py-3 text-xs text-gray-400 transition-colors hover:border-indigo-400 hover:text-indigo-500 dark:border-gray-700 dark:text-gray-500"
              >
                <PaperClipIcon className="h-3.5 w-3.5" />
                Click to attach files (images, PDF, docs)
              </button>
            ) : (
              <div className="space-y-1.5">
                {files.map((f, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 dark:border-gray-700 dark:bg-gray-800"
                  >
                    <span className="mr-2 flex-1 truncate text-xs text-gray-600 dark:text-gray-300">
                      {f.name}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      {(f.size / 1024).toFixed(1)}KB
                    </span>
                    <button
                      onClick={() => removeFile(i)}
                      className="ml-2 text-gray-400 transition-colors hover:text-red-500"
                    >
                      <XMarkIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[10px] text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  + Add another
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-gray-100 px-5 py-4 dark:border-gray-800">
          <button
            onClick={onClose}
            disabled={sending}
            className="px-4 py-2 text-xs font-medium text-gray-600 transition-colors hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
          >
            Cancel
          </button>
          <button
            onClick={handleSend}
            disabled={sending || !form.description.trim()}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
          >
            <PaperAirplaneIcon className="h-3.5 w-3.5" />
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
      <div className="pointer-events-none fixed inset-0 z-[500] flex items-end justify-center p-6">
        <div className="pointer-events-auto w-full max-w-lg animate-slide-up overflow-hidden rounded-2xl border border-red-200 bg-white shadow-2xl dark:border-red-900/50 dark:bg-gray-900">
          {/* Red accent top */}
          <div className="to-rose-600 h-1 w-full bg-gradient-to-r from-red-500" />

          <div className="px-5 py-5">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 dark:bg-red-900/30">
                <ShieldExclamationIcon className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-gray-900 dark:text-white">
                  Sessions Terminated by Administrator
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Your active sessions have been terminated by an admin. You can
                  still browse, but you may need to re-authenticate for secure
                  actions. Contact your admin to restore full access.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setContactOpen(true)}
                    className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
                  >
                    <EnvelopeIcon className="h-3.5 w-3.5" />
                    Contact Admin
                  </button>
                  <button
                    onClick={() => {
                      logout();
                      clearSessionTerminated();
                    }}
                    className="flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700"
                  >
                    <ArrowRightOnRectangleIcon className="h-3.5 w-3.5" />
                    Logout
                  </button>
                  <button
                    onClick={clearSessionTerminated}
                    className="px-4 py-2 text-xs font-medium text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ContactAdminMailModal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
      />
    </>
  );
}

/* ─── Dashboard Layout ──────────────────────────────────────────────────── */
export function Dashboard() {
  const [controller, dispatch] = useMaterialTailwindController();
  const { sidenavType } = controller;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-gray-900 transition-colors duration-300 dark:bg-[#030712] dark:text-gray-100">
      <Sidenav
        routes={routes}
        brandImg={
          sidenavType === "dark" ? "/img/logo-ct.png" : "/img/logo-ct-dark.png"
        }
      />
      <div className="flex min-h-screen flex-col transition-all duration-300 xl:ml-72">
        <DashboardNavbar />
        <div className="flex-grow p-4 md:p-6 lg:p-8">
          <Suspense
            fallback={
              <div className="flex items-center justify-center py-12 text-gray-500 dark:text-gray-400">
                Loading...
              </div>
            }
          >
            <Routes>
              {routes.map(
                ({ layout, pages }) =>
                  layout === "dashboard" &&
                  pages.map(({ path, element }) => (
                    <Route key={path} exact path={path} element={element} />
                  )),
              )}
              <Route
                path="/"
                element={<Navigate to="/dashboard/home" replace />}
              />
            </Routes>
          </Suspense>
        </div>
        <div className="border-t border-gray-100 px-6 py-4 text-gray-500 dark:border-gray-800/50 dark:text-gray-600">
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
