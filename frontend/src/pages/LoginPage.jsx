import { Link } from "react-router-dom";
import RoleLoginForm from "../components/RoleLoginForm";

export default function LoginPage() {
  return (
    <RoleLoginForm
      title="Login"
      emailLabel="University Email"
      emailPlaceholder="Enter your university email"
      submitLabel="Log in"
      expectedRole="student"
      roleMismatchMessage="Access denied. Please use the Staff or Admin login page for non-student accounts."
      redirectTo="/profile"
      footer={
        <>
          Don&apos;t have an account?
          <br />
          <Link to="/register">Register Now</Link>
        </>
      }
    />
  );
}
