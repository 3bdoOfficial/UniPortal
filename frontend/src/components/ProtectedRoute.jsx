import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthCtx";

const getDefaultLoginPath = (allowedRoles) => {
  if (allowedRoles?.length === 1) {
    if (allowedRoles[0] === "admin") return "/admin/login";
    if (allowedRoles[0] === "staff") return "/staff/login";
  }
  return "/login";
};

export default function ProtectedRoute({
  children,
  allowedRoles,
  redirectTo,
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <p style={{ padding: "2rem", fontWeight: "600" }}>
        Loading user session...
      </p>
    );
  }

  // خاصية replace تستبدل سجل التاريخ في المتصفح حتى لا يعلق زر الرجوع للخلف (Back Button) في حلقة مفرغة!
  if (!user) {
    return (
      <Navigate to={redirectTo || getDefaultLoginPath(allowedRoles)} replace />
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/profile" replace />;
  }

  return children;
}
