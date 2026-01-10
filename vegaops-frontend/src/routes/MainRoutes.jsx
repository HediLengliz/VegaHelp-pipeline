import { lazy } from 'react';

// project imports
import Loadable from 'components/Loadable';
import DashboardLayout from 'layout/Dashboard';

// Dashboard
const DashboardDefault = Loadable(lazy(() => import('../pages/dashboard/default')));

// Identity Management
const UserLookup = Loadable(lazy(() => import('../pages/identity/UserLookup')));
const ADUnlock = Loadable(lazy(() => import('../pages/identity/ADUnlock')));

const MainRoutes = {
  path: '/',
  element: <DashboardLayout />,
  children: [
    {
      path: '/',
      element: <DashboardDefault />
    },
    {
      path: 'dashboard',
      element: <DashboardDefault />
    },
    // Identity Management
    {
      path: 'identity/user-lookup',
      element: <UserLookup />
    },
    {
      path: 'identity/ad-unlock',
      element: <ADUnlock />
    }
  ]
};

export default MainRoutes;
