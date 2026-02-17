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
} from "@heroicons/react/24/solid";
import { Home, Tickets, Audits, Profile, Identity, Assets, Users, Bitlocker, MyDevice } from "@/pages/dashboard";
import {
  SignIn,
  SignUp,
  ForgotPassword,
  ResetPassword,
  VerifyEmail,
  VerifyPhone
} from "@/pages/auth";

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
        roles: ['USER', 'ADMIN', 'SUPERADMIN', 'IT_SUPPORT'],
      },
      {
        icon: <IdentificationIcon {...icon} />,
        name: "identity",
        path: "/identity",
        element: <Identity />,
        roles: ['ADMIN', 'SUPERADMIN'],
      },
      {
        icon: <CpuChipIcon {...icon} />,
        name: "my device",
        path: "/my-device",
        element: <MyDevice />,
        roles: ['USER', 'ADMIN', 'SUPERADMIN', 'IT_SUPPORT'],
      },
      {
        icon: <ComputerDesktopIcon {...icon} />,
        name: "assets",
        path: "/assets",
        element: <Assets />,
        roles: ['USER', 'ADMIN', 'SUPERADMIN', 'IT_SUPPORT'],
      },
      {
        icon: <TicketIcon {...icon} />,
        name: "tickets",
        path: "/tickets",
        element: <Tickets />,
        roles: ['USER', 'ADMIN', 'SUPERADMIN', 'IT_SUPPORT'],
      },
      {
        icon: <UsersIcon {...icon} />,
        name: "users",
        path: "/users",
        element: <Users />,
        roles: ['SUPERADMIN'],
      },
      {
        icon: <ClipboardDocumentCheckIcon {...icon} />,
        name: "audits",
        path: "/audits",
        element: <Audits />,
        roles: ['ADMIN', 'SUPERADMIN', 'IT_SUPPORT'],
      },
      {
        icon: <LockClosedIcon {...icon} />,
        name: "bitlocker",
        path: "/bitlocker",
        element: <Bitlocker />,
        roles: ['USER', 'ADMIN', 'SUPERADMIN', 'IT_SUPPORT'],
      },
      {
        icon: <UserCircleIcon {...icon} />,
        name: "profile",
        path: "/profile",
        element: <Profile />,
        roles: ['USER', 'ADMIN', 'SUPERADMIN', 'IT_SUPPORT'],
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
      },
      {
        icon: <HomeIcon {...icon} />,
        name: "sign up",
        path: "/sign-up",
        element: <SignUp />,
      },
      {
        icon: <HomeIcon {...icon} />,
        name: "forgot password",
        path: "/forgot-password",
        element: <ForgotPassword />,
      },
      {
        icon: <HomeIcon {...icon} />,
        name: "reset password",
        path: "/reset-password",
        element: <ResetPassword />,
      },
      {
        icon: <HomeIcon {...icon} />,
        name: "verify email",
        path: "/verify-email",
        element: <VerifyEmail />,
      },
      {
        icon: <HomeIcon {...icon} />,
        name: "verify phone",
        path: "/verify-phone",
        element: <VerifyPhone />,
      },
    ],
  },
];

export default routes;

