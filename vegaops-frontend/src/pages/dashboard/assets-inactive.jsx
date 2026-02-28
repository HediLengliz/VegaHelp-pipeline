import { Navigate } from "react-router-dom";

export function AssetsInactive() {
    return <Navigate to="/dashboard/assets/active?filter=inactive" replace />;
}

export default AssetsInactive;