import { Link } from "react-router-dom";
import RoleLoginForm from "../components/RoleLoginForm";

export default function LoginPage() {
  return (
    <RoleLoginForm
      title="Welcome Back"
      subtitle="Login to your student account"
      expectedRole="student"
      roleMismatchMessage="Access denied. Please use the Staff or Admin login page for non-student accounts."
      redirectTo="/profile"
      footer={
        <>
          Don&apos;t have an account? <Link to="/register">Register</Link>
        </>
      }
    />
  );
}
