import { useState } from "react";
import { Link } from "react-router-dom";
import { adminService } from "../services/adminService";
import {
  validateLettersField,
  validateEmailField,
  validatePasswordField,
  validateConfirmPasswordField,
} from "../utils/validation";

const INITIAL_FORM = {
  firstName: "",
  lastName: "",
  staffId: "",
  email: "",
  password: "",
  confirmPassword: "",
};

export default function CreateStaffPage() {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const validateField = (name, value, allValues = formData) => {
    const val = typeof value === "string" ? value.trim() : "";

    switch (name) {
      case "firstName":
        return validateLettersField(val, "First name", 50);
      case "lastName":
        return validateLettersField(val, "Last name", 50);
      case "staffId":
        if (!val) return "Staff ID is required.";
        if (val.length < 2) return "Staff ID must be at least 2 characters.";
        return "";
      case "email":
        return validateEmailField(val, "staff@uni.edu");
      case "password":
        return validatePasswordField(value);
      case "confirmPassword":
        return validateConfirmPasswordField(value, allValues.password);
      default:
        return "";
    }
  };

  const validateForm = () => {
    const newErrors = {};
    Object.keys(formData).forEach((key) => {
      const error = validateField(key, formData[key], formData);
      if (error) newErrors[key] = error;
    });
    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const updatedForm = { ...formData, [name]: value };
    setFormData(updatedForm);

    if (touched[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, value, updatedForm),
      }));
    }

    if (name === "password" && touched.confirmPassword) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: validateField(
          "confirmPassword",
          formData.confirmPassword,
          updatedForm,
        ),
      }));
    }

    if (serverError) setServerError("");
    if (successMessage) setSuccessMessage("");
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, value, formData),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    setSuccessMessage("");

    const allTouched = Object.keys(formData).reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    setTouched(allTouched);

    const formErrors = validateForm();
    setErrors(formErrors);

    const errorKeys = Object.keys(formErrors);
    if (errorKeys.length > 0) {
      const firstField = document.getElementById(errorKeys[0]);
      if (firstField) firstField.focus();
      return;
    }

    setLoading(true);

    try {
      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        staffId: formData.staffId.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      };

      const response = await adminService.createStaff(payload);
      const createdEmail = response?.user?.email || payload.email;

      setSuccessMessage(
        `Staff account created successfully for ${createdEmail}.`,
      );
      setFormData(INITIAL_FORM);
      setTouched({});
      setErrors({});
    } catch (err) {
      const responseData = err.response?.data;
      if (responseData?.errors) {
        setErrors((prev) => ({ ...prev, ...responseData.errors }));
      }
      setServerError(
        responseData?.message ||
          responseData?.error ||
          err.message ||
          "Failed to create staff account. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <h2 style={styles.title}>Create Staff Account</h2>
          <p style={styles.subtitle}>
            Administrator panel for provisioning new university staff members
          </p>
        </div>

        {serverError && (
          <div style={styles.alertError} role="alert">
            <span style={{ fontWeight: "700" }}>⚠️ Error: </span>
            {serverError}
          </div>
        )}

        {successMessage && (
          <div style={styles.alertSuccess} role="alert">
            <span style={{ fontWeight: "700" }}>✓ Success: </span>
            {successMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate style={styles.form}>
          <div style={styles.row}>
            <div style={styles.col}>
              <label htmlFor="firstName" style={styles.label}>
                First Name <span style={styles.required}>*</span>
              </label>
              <input
                id="firstName"
                name="firstName"
                type="text"
                value={formData.firstName}
                onChange={handleChange}
                onBlur={handleBlur}
                style={{
                  ...styles.input,
                  ...(touched.firstName && errors.firstName
                    ? styles.inputError
                    : {}),
                }}
                disabled={loading}
              />
              {touched.firstName && errors.firstName && (
                <span style={styles.errorText}>{errors.firstName}</span>
              )}
            </div>

            <div style={styles.col}>
              <label htmlFor="lastName" style={styles.label}>
                Last Name <span style={styles.required}>*</span>
              </label>
              <input
                id="lastName"
                name="lastName"
                type="text"
                value={formData.lastName}
                onChange={handleChange}
                onBlur={handleBlur}
                style={{
                  ...styles.input,
                  ...(touched.lastName && errors.lastName
                    ? styles.inputError
                    : {}),
                }}
                disabled={loading}
              />
              {touched.lastName && errors.lastName && (
                <span style={styles.errorText}>{errors.lastName}</span>
              )}
            </div>
          </div>

          <div style={styles.formGroup}>
            <label htmlFor="staffId" style={styles.label}>
              Staff ID <span style={styles.required}>*</span>
            </label>
            <input
              id="staffId"
              name="staffId"
              type="text"
              value={formData.staffId}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="e.g. STF-101"
              style={{
                ...styles.input,
                ...(touched.staffId && errors.staffId ? styles.inputError : {}),
              }}
              disabled={loading}
            />
            {touched.staffId && errors.staffId && (
              <span style={styles.errorText}>{errors.staffId}</span>
            )}
          </div>

          <div style={styles.formGroup}>
            <label htmlFor="email" style={styles.label}>
              Email <span style={styles.required}>*</span>
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="e.g. staff@uni.edu"
              autoComplete="email"
              style={{
                ...styles.input,
                ...(touched.email && errors.email ? styles.inputError : {}),
              }}
              disabled={loading}
            />
            {touched.email && errors.email && (
              <span style={styles.errorText}>{errors.email}</span>
            )}
          </div>

          <div style={styles.formGroup}>
            <label htmlFor="password" style={styles.label}>
              Password <span style={styles.required}>*</span>
            </label>
            <div style={styles.passwordWrapper}>
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                style={{
                  ...styles.input,
                  paddingRight: "70px",
                  ...(touched.password && errors.password
                    ? styles.inputError
                    : {}),
                }}
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                style={styles.toggleBtn}
                tabIndex="-1"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            {touched.password && errors.password ? (
              <span style={styles.errorText}>{errors.password}</span>
            ) : (
              <span style={styles.helperText}>
                Must be at least 8 characters with at least one letter and one
                number.
              </span>
            )}
          </div>

          <div style={styles.formGroup}>
            <label htmlFor="confirmPassword" style={styles.label}>
              Confirm Password <span style={styles.required}>*</span>
            </label>
            <div style={styles.passwordWrapper}>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                value={formData.confirmPassword}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Re-enter password"
                autoComplete="new-password"
                style={{
                  ...styles.input,
                  paddingRight: "70px",
                  ...(touched.confirmPassword && errors.confirmPassword
                    ? styles.inputError
                    : {}),
                }}
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                style={styles.toggleBtn}
                tabIndex="-1"
              >
                {showConfirmPassword ? "Hide" : "Show"}
              </button>
            </div>
            {touched.confirmPassword && errors.confirmPassword && (
              <span style={styles.errorText}>{errors.confirmPassword}</span>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              ...styles.submitBtn,
              ...(loading ? styles.submitBtnDisabled : {}),
            }}
          >
            {loading ? "Creating Staff Account..." : "Create Staff Account"}
          </button>
        </form>

        <div style={styles.footer}>
          <Link to="/admin/profile" style={styles.link}>
            ← Back to Admin Profile
          </Link>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "1rem 0",
    backgroundColor: "#F9F3EB",
    borderRadius: "14px",
  },

  card: {
    width: "100%",
    maxWidth: "520px",
    backgroundColor: "#FFFFFF",
    borderRadius: "12px",
    boxShadow: "0 10px 25px -5px rgba(26,62,108,0.08)",
    border: "1px solid #C6D6EC",
    padding: "2.25rem 2rem",
    boxSizing: "border-box",
  },

  header: {
    marginBottom: "1.75rem",
    textAlign: "center",
  },

  title: {
    fontSize: "1.65rem",
    fontWeight: "700",
    color: "#1A3E6C",
    margin: "0 0 0.5rem 0",
  },

  subtitle: {
    fontSize: "0.925rem",
    color: "#3D6DA3",
    margin: 0,
    lineHeight: "1.4",
  },

  alertError: {
    backgroundColor: "#fef2f2",
    color: "#b91c1c",
    border: "1px solid #fecaca",
    borderRadius: "8px",
    padding: "0.75rem 1rem",
    marginBottom: "1.25rem",
    fontSize: "0.875rem",
    lineHeight: "1.4",
  },

  alertSuccess: {
    backgroundColor: "#EAF1FA",
    color: "#1A3E6C",
    border: "1px solid #C6D6EC",
    borderRadius: "8px",
    padding: "0.75rem 1rem",
    marginBottom: "1.25rem",
    fontSize: "0.875rem",
    lineHeight: "1.4",
  },

  form: {
    display: "flex",
    flexDirection: "column",
    gap: "1.25rem",
  },

  row: {
    display: "flex",
    gap: "1rem",
    flexWrap: "wrap",
  },

  col: {
    flex: "1 1 200px",
    display: "flex",
    flexDirection: "column",
  },

  formGroup: {
    display: "flex",
    flexDirection: "column",
  },

  label: {
    fontSize: "0.875rem",
    fontWeight: "600",
    color: "#1A3E6C",
    marginBottom: "0.4rem",
  },

  required: {
    color: "#dc2626",
  },

  input: {
    width: "100%",
    padding: "0.65rem 0.85rem",
    borderRadius: "7px",
    border: "1.5px solid #C6D6EC",
    fontSize: "0.95rem",
    color: "#1A3E6C",
    backgroundColor: "#F9F3EB",
    boxSizing: "border-box",
    transition: "border-color 0.15s ease, box-shadow 0.15s ease",
    outline: "none",
  },

  inputError: {
    borderColor: "#ef4444",
    backgroundColor: "#fffafa",
  },

  errorText: {
    color: "#dc2626",
    fontSize: "0.8rem",
    marginTop: "0.35rem",
    fontWeight: "500",
  },

  helperText: {
    color: "#3D6DA3",
    fontSize: "0.775rem",
    marginTop: "0.35rem",
  },

  passwordWrapper: {
    position: "relative",
    display: "flex",
    alignItems: "center",
  },

  toggleBtn: {
    position: "absolute",
    right: "10px",
    background: "none",
    border: "none",
    color: "#3D6DA3",
    fontSize: "0.8rem",
    fontWeight: "600",
    cursor: "pointer",
    padding: "0.25rem 0.5rem",
  },

  submitBtn: {
    marginTop: "0.5rem",
    padding: "0.8rem 1rem",
    backgroundColor: "#1A3E6C",
    color: "#FFFFFF",
    border: "none",
    borderRadius: "7px",
    fontSize: "1rem",
    fontWeight: "600",
    cursor: "pointer",
    transition: "background-color 0.2s ease, transform 0.1s ease",
  },

  submitBtnDisabled: {
    backgroundColor: "#C6D6EC",
    color: "#1A3E6C",
    cursor: "not-allowed",
  },

  footer: {
    marginTop: "1.5rem",
    textAlign: "center",
    fontSize: "0.875rem",
    color: "#3D6DA3",
    borderTop: "1px solid #C6D6EC",
    paddingTop: "1.25rem",
  },

  link: {
    color: "#1A3E6C",
    fontWeight: "600",
    textDecoration: "none",
  },
};
