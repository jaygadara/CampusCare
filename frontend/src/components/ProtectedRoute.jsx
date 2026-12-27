import { Navigate } from "react-router-dom";

function ProtectedRoute({ user, allowedRoles, children }) {
  const token = sessionStorage.getItem("campuscare_token");

  if (!user || !token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallbackPath =
      user.role === "Super Admin" ? "/super-admin/dashboard" : "/dashboard";
    return <Navigate to={fallbackPath} replace />;
  }

  return children;
}

export default ProtectedRoute;
