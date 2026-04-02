import { lazy } from "react";
import {
  HomeIcon,
  TicketIcon,
  ClipboardDocumentCheckIcon,
  UserCircleIcon,
  IdentificationIcon,
  ComputerDesktopIcon,
  UsersIcon,
  LockClosedIcon,
  CpuChipIcon,
  BuildingOfficeIcon,
  QuestionMarkCircleIcon,
  LinkIcon,
} from "@heroicons/react/24/solid";

const lazyWithPreload = (importFn) => {
  const Component = lazy(importFn);
  Component.preload = importFn;
  return Component;
};

const Home = lazyWithPreload(() => import("@/pages/dashboard/home.jsx"));
const Tickets = lazyWithPreload(() => import("@/pages/dashboard/tickets.jsx"));
const TicketCreate = lazyWithPreload(
  () => import("@/pages/dashboard/ticket-create.jsx"),
);
const TicketDetail = lazyWithPreload(
  () => import("@/pages/dashboard/ticket-detail.jsx"),
);
const TicketAudits = lazyWithPreload(
  () => import("@/pages/dashboard/ticket-audits.jsx"),
);
const TicketCompliance = lazyWithPreload(
  () => import("@/pages/dashboard/ticket-compliance.jsx"),
);
const TicketCompliancePick = lazyWithPreload(
  () => import("@/pages/dashboard/ticket-compliance-pick.jsx"),
);
const Audits = lazyWithPreload(() => import("@/pages/dashboard/audits.jsx"));
const Profile = lazyWithPreload(() => import("@/pages/dashboard/profile.jsx"));
const Identity = lazyWithPreload(
  () => import("@/pages/dashboard/identity.jsx"),
);
const Assets = lazyWithPreload(() => import("@/pages/dashboard/assets.jsx"));
const AssetsActive = lazyWithPreload(
  () => import("@/pages/dashboard/assets-active.jsx"),
);
const AssetsInactive = lazyWithPreload(
  () => import("@/pages/dashboard/assets-inactive.jsx"),
);
const AssetCreate = lazyWithPreload(
  () => import("@/pages/dashboard/asset-create.jsx"),
);
const AssetDetail = lazyWithPreload(
  () => import("@/pages/dashboard/asset-detail.jsx"),
);
const AssetHardware = lazyWithPreload(
  () => import("@/pages/dashboard/asset-hardware.jsx"),
);
const AssetEdit = lazyWithPreload(
  () => import("@/pages/dashboard/asset-edit.jsx"),
);
const Users = lazyWithPreload(() => import("@/pages/dashboard/users.jsx"));
const UserApprovals = lazyWithPreload(
  () => import("@/pages/dashboard/user-approvals.jsx"),
);
const Bitlocker = lazyWithPreload(
  () => import("@/pages/dashboard/bitlocker.jsx"),
);
const MyDevice = lazyWithPreload(
  () => import("@/pages/dashboard/my-device.jsx"),
);
const Companies = lazyWithPreload(
  () => import("@/pages/dashboard/companies.jsx"),
);
const CompanyDetail = lazyWithPreload(
  () => import("@/pages/dashboard/company-detail.jsx"),
);
const UserDetail = lazyWithPreload(
  () => import("@/pages/dashboard/user-detail.jsx"),
);
const MsUserEdit = lazyWithPreload(
  () => import("@/pages/dashboard/ms-user-edit.jsx"),
);
const IdentityResetPassword = lazyWithPreload(
  () => import("@/pages/dashboard/identity-reset-password.jsx"),
);
const TicketEdit = lazyWithPreload(
  () => import("@/pages/dashboard/ticket-edit.jsx"),
);
const Support = lazyWithPreload(() => import("@/pages/dashboard/support.jsx"));
const ProfileEdit = lazyWithPreload(
  () => import("@/pages/dashboard/profile-edit.jsx"),
);
const SuperOpsSync = lazyWithPreload(
  () => import("@/pages/dashboard/superops-sync.jsx"),
);

const SignIn = lazyWithPreload(() => import("@/pages/auth/sign-in.jsx"));
const SignUp = lazyWithPreload(() => import("@/pages/auth/sign-up.jsx"));
const ForgotPassword = lazyWithPreload(
  () => import("@/pages/auth/forgot-password.jsx"),
);
const ResetPassword = lazyWithPreload(
  () => import("@/pages/auth/reset-password.jsx"),
);
const VerifyEmail = lazyWithPreload(
  () => import("@/pages/auth/verify-email.jsx"),
);
const VerifyPhone = lazyWithPreload(
  () => import("@/pages/auth/verify-phone.jsx"),
);
const PendingApproval = lazyWithPreload(
  () => import("@/pages/auth/pending-approval.jsx"),
);

const icon = {
  className: "w-5 h-5 text-inherit",
};

export const routes = [
  {
    layout: "dashboard",
    pages: [
      {
        icon: <HomeIcon {...icon} />,
        name: "dashboard",
        path: "/home",
        element: <Home />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT", "USER"],
        prefetch: Home.preload,
      },
      {
        icon: <IdentificationIcon {...icon} />,
        name: "identity",
        path: "/identity",
        element: <Identity />,
        roles: ["ADMIN", "SUPERADMIN"],
        prefetch: Identity.preload,
      },
      {
        icon: <CpuChipIcon {...icon} />,
        name: "my device",
        path: "/my-device",
        element: <MyDevice />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT", "USER"],
        hidden: false,
        prefetch: MyDevice.preload,
      },
      {
        icon: <ComputerDesktopIcon {...icon} />,
        name: "assets",
        path: "/assets",
        element: <Assets />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        prefetch: Assets.preload,
      },
      {
        icon: <ComputerDesktopIcon {...icon} />,
        name: "assets active",
        path: "/assets/active",
        element: <AssetsActive />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        hidden: true,
      },
      {
        icon: <ComputerDesktopIcon {...icon} />,
        name: "assets inactive",
        path: "/assets/inactive",
        element: <AssetsInactive />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        hidden: true,
      },
      {
        icon: <ComputerDesktopIcon {...icon} />,
        name: "asset create",
        path: "/assets/create",
        element: <AssetCreate />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        hidden: true,
      },
      {
        icon: <ComputerDesktopIcon {...icon} />,
        name: "asset detail",
        path: "/assets/:id",
        element: <AssetDetail />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        hidden: true,
      },
      {
        icon: <ComputerDesktopIcon {...icon} />,
        name: "asset hardware",
        path: "/assets/:id/hardware",
        element: <AssetHardware />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        hidden: true,
      },
      {
        icon: <ComputerDesktopIcon {...icon} />,
        name: "asset edit",
        path: "/assets/:id/edit",
        element: <AssetEdit />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        hidden: true,
      },
      {
        icon: <TicketIcon {...icon} />,
        name: "tickets",
        path: "/tickets",
        element: <Tickets />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT", "USER"],
        prefetch: Tickets.preload,
      },
      {
        icon: <TicketIcon {...icon} />,
        name: "create ticket",
        path: "/tickets/create",
        element: <TicketCreate />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT", "USER"],
        hidden: true,
      },
      {
        icon: <TicketIcon {...icon} />,
        name: "ticket detail",
        path: "/tickets/:id",
        element: <TicketDetail />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT", "USER"],
        hidden: true,
      },
      {
        icon: <TicketIcon {...icon} />,
        name: "ticket edit",
        path: "/tickets/:id/edit",
        element: <TicketEdit />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        hidden: true,
      },
      {
        icon: <TicketIcon {...icon} />,
        name: "ticket audits",
        path: "/tickets/:id/audits",
        element: <TicketAudits />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        hidden: true,
      },
      {
        icon: <TicketIcon {...icon} />,
        name: "ticket compliance",
        path: "/tickets/compliance",
        element: <TicketCompliance />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        hidden: true,
      },
      {
        icon: <TicketIcon {...icon} />,
        name: "ticket compliance pick",
        path: "/tickets/compliance/pick",
        element: <TicketCompliancePick />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        hidden: true,
      },
      {
        icon: <UsersIcon {...icon} />,
        name: "users",
        path: "/users",
        element: <Users />,
        roles: ["SUPERADMIN"],
        prefetch: Users.preload,
      },
      {
        icon: <UsersIcon {...icon} />,
        name: "approvals",
        path: "/user-approvals",
        element: <UserApprovals />,
        roles: ["ADMIN", "SUPERADMIN"],
        prefetch: UserApprovals.preload,
      },
      {
        icon: <ClipboardDocumentCheckIcon {...icon} />,
        name: "audits",
        path: "/audits",
        element: <Audits />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        prefetch: Audits.preload,
      },
      {
        icon: <LockClosedIcon {...icon} />,
        name: "bitlocker",
        path: "/bitlocker",
        element: <Bitlocker />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        prefetch: Bitlocker.preload,
      },
      {
        icon: <BuildingOfficeIcon {...icon} />,
        name: "companies",
        path: "/companies",
        element: <Companies />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        prefetch: Companies.preload,
      },
      {
        icon: <BuildingOfficeIcon {...icon} />,
        name: "company detail",
        path: "/companies/:id",
        element: <CompanyDetail />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        hidden: true,
      },
      {
        icon: <QuestionMarkCircleIcon {...icon} />,
        name: "support",
        path: "/support",
        element: <Support />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT", "USER"],
        prefetch: Support.preload,
      },
      {
        icon: <LinkIcon {...icon} />,
        name: "superops sync",
        path: "/superops-sync",
        element: <SuperOpsSync />,
        roles: ["ADMIN", "SUPERADMIN"],
        hidden: true,
        prefetch: SuperOpsSync.preload,
      },
      {
        icon: <UserCircleIcon {...icon} />,
        name: "profile",
        path: "/profile",
        element: <Profile />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        hidden: true,
        prefetch: Profile.preload,
      },
      {
        icon: <UserCircleIcon {...icon} />,
        name: "profile edit",
        path: "/profile/edit",
        element: <ProfileEdit />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        hidden: true,
      },
      {
        icon: <UserCircleIcon {...icon} />,
        name: "user detail",
        path: "/user/:userId",
        element: <UserDetail />,
        roles: ["ADMIN", "SUPERADMIN", "IT_SUPPORT"],
        hidden: true,
      },
      {
        icon: <IdentificationIcon {...icon} />,
        name: "ms user edit",
        path: "/identity/ms-user/:userId/edit",
        element: <MsUserEdit />,
        roles: ["ADMIN", "SUPERADMIN"],
        hidden: true,
      },
      {
        icon: <IdentificationIcon {...icon} />,
        name: "identity reset password",
        path: "/identity/reset-password",
        element: <IdentityResetPassword />,
        roles: ["ADMIN", "SUPERADMIN"],
        hidden: true,
      },
    ],
  },
];

export const authRoutes = [
  {
    title: "auth pages",
    layout: "auth",
    pages: [
      {
        icon: <HomeIcon {...icon} />, // Placeholder or specific icon
        name: "sign in",
        path: "/sign-in",
        element: <SignIn />,
        prefetch: SignIn.preload,
      },
      {
        icon: <HomeIcon {...icon} />,
        name: "sign up",
        path: "/sign-up",
        element: <SignUp />,
        prefetch: SignUp.preload,
      },
      {
        icon: <HomeIcon {...icon} />,
        name: "forgot password",
        path: "/forgot-password",
        element: <ForgotPassword />,
        prefetch: ForgotPassword.preload,
      },
      {
        icon: <HomeIcon {...icon} />,
        name: "reset password",
        path: "/reset-password",
        element: <ResetPassword />,
        prefetch: ResetPassword.preload,
      },
      {
        icon: <HomeIcon {...icon} />,
        name: "verify email",
        path: "/verify-email",
        element: <VerifyEmail />,
        prefetch: VerifyEmail.preload,
      },
      {
        icon: <HomeIcon {...icon} />,
        name: "verify phone",
        path: "/verify-phone",
        element: <VerifyPhone />,
        prefetch: VerifyPhone.preload,
      },
      {
        icon: <HomeIcon {...icon} />,
        name: "pending approval",
        path: "/pending-approval",
        element: <PendingApproval />,
        prefetch: PendingApproval.preload,
      },
    ],
  },
];

export default routes;
