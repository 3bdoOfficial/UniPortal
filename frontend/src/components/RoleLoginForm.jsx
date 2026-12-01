import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authService } from "../services/authService";
import { useAuth } from "../context/AuthCtx";
import AuthSplitShell from "./AuthSplitShell";

export default function RoleLoginForm({
  title = "Login",
  subtitle,
  emailLabel = "University Email",
  emailPlaceholder = "Enter your university email",
  submitLabel = "Log in",
  expectedRole,
  roleMismatchMessage,
  redirectTo = "/profile",
  footer,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginUser } = useAuth();

  const registeredEmail = location.state?.email || "";
  const registeredSuccess = location.state?.registered || false;

  const [formData, setFormData] = useState({
    email: registeredEmail,
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHint, setShowForgotHint] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await authService.login(formData);
      const data = response.data || response;

      const token = data.token;
      const user = data.user;

      if (!token || !user) {
        throw new Error("Invalid login response from server");
      }

      if (expectedRole && user.role !== expectedRole) {
        setError(
          roleMismatchMessage ||
            `Access denied. This portal is for ${expectedRole} accounts only.`,
        );
        return;
      }

      loginUser(token, user);
      navigate(
        typeof redirectTo === "function" ? redirectTo(user) : redirectTo,
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Login failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell>
      <div style={styles.formContainer}>
        <h1 style={styles.title}>{title}</h1>
        {subtitle && <p style={styles.subtitle}>{subtitle}</p>}

        {registeredSuccess && (
          <div style={styles.successBox}>
            ✓ Account created successfully! Enter your password to log in.
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div>
            <label htmlFor="login-email" style={styles.label}>
              {emailLabel}
            </label>
            <input
              id="login-email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder={emailPlaceholder}
              required
              className="uni-auth-input"
            />
          </div>

          <div>
            <label htmlFor="login-password" style={styles.label}>
              Password
            </label>
            <div style={styles.passwordWrap}>
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                required
                className="uni-auth-input"
                style={{ paddingRight: "3.75rem" }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                style={styles.eyeBtn}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <div style={styles.forgotRow}>
              <button
                type="button"
                onClick={() => setShowForgotHint((prev) => !prev)}
                style={styles.forgotLink}
              >
                Forgot Password?
              </button>
            </div>

            {showForgotHint && (
              <p style={styles.hintText}>
                Please contact University IT Support to reset your password.
              </p>
            )}
          </div>

          {error && <div style={styles.error}>{error}</div>}

          <button
            type="submit"
            disabled={loading}
            className="uni-auth-submit"
          >
            {loading ? "Logging in..." : submitLabel}
          </button>
        </form>

        {footer && (
          <div className="uni-auth-footer" style={styles.footer}>
            {footer}
          </div>
        )}
      </div>
    </AuthSplitShell>
  );
}

const styles = {
  formContainer: {
    width: "100%",
    maxWidth: "330px",
    margin: "auto",
  },
  title: {
    margin: "0 0 1.35rem",
    textAlign: "center",
    fontSize: "2rem",
    fontWeight: "800",
    color: "#1A3E6C",
    letterSpacing: "-0.01em",
  },
  subtitle: {
    margin: "-0.9rem 0 1.4rem",
    textAlign: "center",
    fontSize: "0.92rem",
    color: "#3D6DA3",
    fontWeight: "500",
  },
  successBox: {
    backgroundColor: "#ecfdf5",
    border: "1px solid #10b981",
    color: "#065f46",
    borderRadius: "10px",
    padding: "0.65rem 0.9rem",
    fontSize: "0.85rem",
    fontWeight: "600",
    marginBottom: "1rem",
    textAlign: "center",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "1.05rem",
  },
  label: {
    display: "block",
    color: "#1A3E6C",
    fontSize: "0.88rem",
    fontWeight: "700",
    marginBottom: "0.4rem",
    paddingLeft: "0.35rem",
  },
  passwordWrap: {
    position: "relative",
  },
  eyeBtn: {
    position: "absolute",
    right: "14px",
    top: "50%",
    transform: "translateY(-50%)",
    background: "transparent",
    border: "none",
    color: "#3D6DA3",
    fontSize: "0.78rem",
    fontWeight: "700",
    cursor: "pointer",
  },
  forgotRow: {
    display: "flex",
    justifyContent: "flex-end",
    marginTop: "0.4rem",
    paddingRight: "0.35rem",
  },
  forgotLink: {
    background: "transparent",
    border: "none",
    padding: 0,
    color: "#3D6DA3",
    fontSize: "0.8rem",
    fontWeight: "600",
    textDecoration: "underline",
    cursor: "pointer",
  },
  hintText: {
    margin: "0.4rem 0 0",
    fontSize: "0.78rem",
    color: "#3D6DA3",
    textAlign: "right",
  },
  error: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#991b1b",
    borderRadius: "10px",
    padding: "0.65rem 0.9rem",
    fontSize: "0.85rem",
    fontWeight: "600",
  },
  footer: {
    textAlign: "center",
    marginTop: "1.25rem",
    color: "#3D6DA3",
    fontSize: "0.88rem",
    lineHeight: 1.5,
  },
};
