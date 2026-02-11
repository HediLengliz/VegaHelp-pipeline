import { Routes, Route, Navigate } from "react-router-dom";
import { Cog6ToothIcon } from "@heroicons/react/24/solid";
import { IconButton } from "@material-tailwind/react";
import {
  Sidenav,
  DashboardNavbar,
  Configurator,
  Footer,
  AiChatWidget,
} from "@/widgets/layout";
import routes from "@/routes";
import { useMaterialTailwindController, setOpenConfigurator } from "@/context";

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
        </div>
        <div className="text-gray-500 dark:text-gray-600 px-6 py-4 border-t border-gray-100 dark:border-gray-800/50">
          <Footer />
        </div>
      </div>
      <AiChatWidget />
    </div>
  );

}

Dashboard.displayName = "/src/layout/dashboard.jsx";

export default Dashboard;
