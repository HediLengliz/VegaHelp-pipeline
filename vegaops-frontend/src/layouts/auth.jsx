import { Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { authRoutes } from "@/routes";

export function Auth() {
  return (
    <div className="relative min-h-screen w-full">
      <Suspense
        fallback={(
          <div className="flex items-center justify-center py-12 text-gray-500">
            Loading...
          </div>
        )}
      >
        <Routes>
          {authRoutes.map(
            ({ layout, pages }) =>
              layout === "auth" &&
              pages.map(({ path, element }) => (
                <Route exact path={path} element={element} />
              ))
          )}
        </Routes>
      </Suspense>
    </div>
  );
}

Auth.displayName = "/src/layout/Auth.jsx";

export default Auth;
