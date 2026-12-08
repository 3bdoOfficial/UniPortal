import { Link } from "react-router-dom";
import RoleLoginForm from "../components/RoleLoginForm";

export default function StaffLoginPage() {
  return (
    <RoleLoginForm
      title="Staff Portal"
      subtitle="Login to your staff account"
      expectedRole="staff"
      roleMismatchMessage="Access denied. This portal is for Staff accounts only."
      redirectTo="/staff/dashboard"
      footer={
        <>
          Staff accounts are created by an Administrator.{" "}
          <Link to="/login">Student Login</Link>
        </>
      }
    />
  );
}
