import React, { useState } from "react";
import PropTypes from "prop-types";
import { NavLink } from "react-router-dom";
import {
  XMarkIcon,
  ExclamationTriangleIcon,
  EnvelopeIcon,
} from "@heroicons/react/24/outline";
import { IconButton, Typography } from "@material-tailwind/react";
import { useMaterialTailwindController, setOpenSidenav } from "@/context";

import { useAuth } from "@/contexts/AuthContext";

// Fixed random positions so they don't re-randomize on every render
const DOTS = Array.from({ length: 12 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  top: `${(i * 53 + 7) % 100}%`,
  delay: `${(i * 0.4) % 5}s`,
  duration: `${4 + (i % 4)}s`,
}));

export function Sidenav({ brandImg, brandName, routes }) {
  const [controller, dispatch] = useMaterialTailwindController();
  const { sidenavType, openSidenav } = controller;
  const { user } = useAuth();
  const userRole = user?.role || "USER";

  const isEmailVerified = user?.emailVerified !== false;
  const [showEmailWarning, setShowEmailWarning] = useState(false);

  // Paths accessible even when email is unverified
  const ALLOWED_PATHS = ["/home", "/profile"];

  const handleNavClick = (e, path) => {
    if (!isEmailVerified && !ALLOWED_PATHS.includes(path)) {
      e.preventDefault();
      setShowEmailWarning(true);
    }
  };

  return (
    <>
      {/* Mobile backdrop overlay */}
      {openSidenav && (
        <div
          className="fixed inset-0 z-40 bg-black/40 xl:hidden"
          onClick={() => setOpenSidenav(dispatch, false)}
        />
      )}

      <aside
        className={`${
          openSidenav ? "translate-x-0" : "-translate-x-80"
        } fixed inset-y-0 left-0 z-50 h-screen w-72 border-r border-gray-200/80 bg-white
          shadow-sm transition-transform duration-300 dark:border-gray-800/60
          dark:bg-[#0a0f1a] dark:shadow-2xl xl:translate-x-0`}
      >
        {/* Brand */}
        <div className="relative flex flex-col items-center justify-center overflow-hidden border-b border-gray-100 px-6 py-5 dark:border-gray-800/60">
          {/* Static Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50/80 via-white to-cyan-50/80 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900" />

          {/* Floating dots (fixed positions, no Math.random) */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {DOTS.map((dot, i) => (
              <div
                key={i}
                className="animate-float absolute h-1 w-1 rounded-full bg-[#1a6386]/25 dark:bg-[#207ba7]/35"
                style={{
                  left: dot.left,
                  top: dot.top,
                  animationDelay: dot.delay,
                  animationDuration: dot.duration,
                }}
              />
            ))}
          </div>

          {/* Logo */}
          <div className="relative z-10 flex flex-col items-center">
            <div className="rounded-xl border border-gray-100 bg-white p-2.5 shadow-md dark:border-gray-700 dark:bg-gray-800">
              <img
                src="/veganext.png"
                alt="VegaNext"
                width="160"
                height="43"
                className="block h-11 w-auto"
                style={{ imageRendering: "auto" }}
              />
            </div>
            <Typography
              variant="small"
              className="mt-2.5 text-[10px] font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400"
            >
              IT Operations
            </Typography>
          </div>

          <IconButton
            variant="text"
            color="blue-gray"
            size="sm"
            ripple={false}
            className="absolute right-2 top-2 z-10 grid dark:text-gray-400 xl:hidden"
            onClick={() => setOpenSidenav(dispatch, false)}
          >
            <XMarkIcon strokeWidth={2.5} className="h-5 w-5" />
          </IconButton>
        </div>

        {/* Navigation */}
        <div
          className="scrollbar-thin m-4 space-y-5 overflow-y-auto"
          style={{ maxHeight: "calc(100vh - 140px)" }}
        >
          {routes.map(({ layout, title, pages }, key) => (
            <div key={key}>
              {title && (
                <Typography
                  variant="small"
                  className="mx-3.5 mb-3 mt-4 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 dark:text-gray-600"
                >
                  {title}
                </Typography>
              )}
              <ul className="flex flex-col gap-1">
                {pages
                  .filter(
                    (page) =>
                      (!page.roles || page.roles.includes(userRole)) &&
                      !page.hidden,
                  )
                  .map(({ icon, name, path, prefetch }) => (
                    <li key={name}>
                      <NavLink
                        to={`/${layout}${path}`}
                        onMouseEnter={() => prefetch && prefetch()}
                        onClick={(e) => handleNavClick(e, path)}
                      >
                        {({ isActive }) => (
                          <div
                            className={`group relative flex cursor-pointer items-center gap-3.5 rounded-xl px-4 py-2.5 transition-all duration-200
                            ${
                              isActive
                                ? "bg-gradient-to-r from-[#1a6386] to-[#207ba7] text-white shadow-lg shadow-[#1a6386]/25 dark:shadow-[#1a6386]/40"
                                : "text-gray-600 hover:bg-gray-100/80 dark:text-gray-400 dark:hover:bg-white/[0.04]"
                            }`}
                          >
                            {isActive && (
                              <div className="absolute left-0 top-1/2 h-[60%] w-[3px] -translate-y-1/2 rounded-r-full bg-white" />
                            )}
                            <div
                              className={`flex h-8 w-8 items-center justify-center rounded-lg transition-all duration-200
                            ${
                              isActive
                                ? "bg-white/20"
                                : "bg-gray-100 group-hover:bg-[#1a6386]/10 dark:bg-white/[0.06] dark:group-hover:bg-[#1a6386]/20"
                            }`}
                            >
                              {React.cloneElement(icon, {
                                className: `w-[18px] h-[18px] transition-colors duration-200
                                ${isActive ? "text-white" : "text-gray-500 dark:text-gray-500 group-hover:text-[#1a6386]"}`,
                              })}
                            </div>
                            <span
                              className={`text-[13px] font-medium transition-colors duration-200
                            ${isActive ? "font-semibold text-white" : "group-hover:text-gray-900 dark:group-hover:text-gray-200"}`}
                            >
                              {name}
                            </span>
                          </div>
                        )}
                      </NavLink>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom gradient fade */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent dark:from-[#0a0f1a]" />
      </aside>

      {/* Email verification warning modal */}
      {showEmailWarning && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setShowEmailWarning(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-900/30">
                <ExclamationTriangleIcon className="h-7 w-7 text-amber-500" />
              </div>
              <div>
                <Typography
                  variant="h6"
                  className="font-bold text-gray-900 dark:text-white"
                >
                  Email Verification Required
                </Typography>
                <Typography
                  variant="small"
                  className="mt-2 leading-relaxed text-gray-500 dark:text-gray-400"
                >
                  You need to verify your email address before accessing this
                  feature. Please check your inbox for the verification link.
                </Typography>
              </div>
              <div className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-xs text-amber-600 dark:bg-amber-900/20 dark:text-amber-400">
                <EnvelopeIcon className="h-4 w-4 shrink-0" />
                <span>Check your email inbox for the verification link</span>
              </div>
              <button
                onClick={() => setShowEmailWarning(false)}
                className="w-full rounded-xl bg-[#1a6386] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#165370]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

Sidenav.defaultProps = {
  brandImg: "/img/logo-ct.png",
  brandName: "VegaNext",
};

Sidenav.propTypes = {
  brandImg: PropTypes.string,
  brandName: PropTypes.string,
  routes: PropTypes.arrayOf(PropTypes.object).isRequired,
};

Sidenav.displayName = "/src/widgets/layout/sidnave.jsx";

export default Sidenav;
