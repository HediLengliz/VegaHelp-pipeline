import React from "react";
import PropTypes from "prop-types";
import { Link, NavLink } from "react-router-dom";
import { XMarkIcon } from "@heroicons/react/24/outline";
import {
  Avatar,
  Button,
  IconButton,
  Typography,
} from "@material-tailwind/react";
import { useMaterialTailwindController, setOpenSidenav } from "@/context";

import { useAuth } from "@/contexts/AuthContext";

export function Sidenav({ brandImg, brandName, routes }) {
  const [controller, dispatch] = useMaterialTailwindController();
  const { sidenavColor, sidenavType, openSidenav } = controller;
  const { user } = useAuth();
  const userRole = user?.role || 'USER';

  return (
    <aside
      className={`${openSidenav ? "translate-x-0" : "-translate-x-80"
        } fixed inset-0 z-50 h-screen w-72 transition-all duration-300 xl:translate-x-0
        bg-white border-r border-gray-200/80 shadow-sm
        dark:bg-[#0a0f1a] dark:border-gray-800/60 dark:shadow-2xl`}
    >
      {/* Brand */}
      <div className="relative py-6 px-6 flex flex-col items-center justify-center border-b border-gray-100 dark:border-gray-800/60 overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 overflow-hidden">
          {/* Gradient base */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50/80 via-white to-cyan-50/80 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900" />
          
          {/* Floating dots */}
          <div className="absolute inset-0">
            {[...Array(20)].map((_, i) => (
              <div
                key={i}
                className="absolute w-1 h-1 rounded-full bg-[#1a6386]/30 dark:bg-[#207ba7]/40 animate-float"
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                  animationDelay: `${Math.random() * 5}s`,
                  animationDuration: `${4 + Math.random() * 4}s`,
                }}
              />
            ))}
          </div>
          
          {/* Subtle grid pattern */}
          <div 
            className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]"
            style={{
              backgroundImage: `
                linear-gradient(to right, #1a6386 1px, transparent 1px),
                linear-gradient(to bottom, #1a6386 1px, transparent 1px)
              `,
              backgroundSize: '20px 20px'
            }}
          />
        </div>
        
        <div className="relative group">
          {/* Glow effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#1a6386]/30 to-[#207ba7]/30 blur-2xl rounded-full opacity-60 group-hover:opacity-100 transition-opacity duration-500" />
          
          {/* Logo container */}
          <div className="relative p-3 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-200/50 dark:border-gray-700/50 transition-transform duration-300 group-hover:scale-105">
            <img
              src="/veganext.png"
              alt="VegaNext"
              className="h-12 w-auto object-contain"
              style={{ imageRendering: 'crisp-edges' }}
            />
          </div>
        </div>
        
        <Typography variant="small" className="relative mt-3 text-[10px] font-medium text-gray-500 dark:text-gray-400 tracking-wider uppercase">
          IT Operations
        </Typography>
        
        <IconButton
          variant="text"
          color="blue-gray"
          size="sm"
          ripple={false}
          className="absolute right-2 top-2 grid xl:hidden dark:text-gray-400 z-10"
          onClick={() => setOpenSidenav(dispatch, false)}
        >
          <XMarkIcon strokeWidth={2.5} className="h-5 w-5" />
        </IconButton>
      </div>

      {/* Navigation */}
      <div className="m-4 space-y-5 overflow-y-auto scrollbar-thin" style={{ maxHeight: 'calc(100vh - 140px)' }}>
        {routes.map(({ layout, title, pages }, key) => (
          <div key={key}>
            {title && (
              <Typography
                variant="small"
                className="mx-3.5 mt-4 mb-3 font-bold uppercase text-[10px] tracking-[0.15em] text-gray-400 dark:text-gray-600"
              >
                {title}
              </Typography>
            )}
            <ul className="flex flex-col gap-1">
              {pages
                .filter(page => (!page.roles || page.roles.includes(userRole)) && !page.hidden)
                .map(({ icon, name, path }) => (
                  <li key={name}>
                    <NavLink to={`/${layout}${path}`}>
                      {({ isActive }) => (
                        <div
                          className={`relative flex items-center gap-3.5 px-4 py-2.5 rounded-xl cursor-pointer transition-all duration-200 group
                            ${isActive
                              ? "bg-gradient-to-r from-[#1a6386] to-[#207ba7] text-white shadow-lg shadow-[#1a6386]/25 dark:shadow-[#1a6386]/40"
                              : "text-gray-600 hover:bg-gray-100/80 dark:text-gray-400 dark:hover:bg-white/[0.04]"
                            }`}
                        >
                          {isActive && (
                            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-[60%] bg-white rounded-r-full" />
                          )}
                          <div className={`flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-200
                            ${isActive
                              ? "bg-white/20"
                              : "bg-gray-100 dark:bg-white/[0.06] group-hover:bg-[#1a6386]/10 dark:group-hover:bg-[#1a6386]/20"
                            }`}>
                            {React.cloneElement(icon, {
                              className: `w-[18px] h-[18px] transition-colors duration-200
                                ${isActive ? "text-white" : "text-gray-500 dark:text-gray-500 group-hover:text-[#1a6386]"}`
                            })}
                          </div>
                          <span className={`text-[13px] font-medium transition-colors duration-200
                            ${isActive ? "font-semibold text-white" : "group-hover:text-gray-900 dark:group-hover:text-gray-200"}`}>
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
      <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-white dark:from-[#0a0f1a] to-transparent pointer-events-none" />
    </aside>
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
