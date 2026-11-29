import { Link } from "react-router-dom";
import RoleLoginForm from "../components/RoleLoginForm";

export default function AdminLoginPage() {
  return (
    <RoleLoginForm
      title="Admin Portal"
      subtitle="Login to your administrator account"
      expectedRole="admin"
      roleMismatchMessage="Access denied. This portal is for Admin accounts only."
      redirectTo="/admin/profile"
      footer={
        <>
          Administrator access only. <Link to="/">Back to Home</Link>
        </>
      }
    />
  );
}
