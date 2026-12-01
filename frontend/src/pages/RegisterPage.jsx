import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authService } from "../services/authService";
import { useAuth } from "../context/AuthCtx";
import AuthSplitShell from "../components/AuthSplitShell";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { loginUser } = useAuth();

  // Form input states
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    studentId: "",
    email: "",
    phone: "",
    faculty: "",
    department: "",
    academicYear: "",
    password: "",
    confirmPassword: "",
  });

  // Validation error states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Submission & UI states
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Shared text validation helper (checks numbers before length so digits always show a clear message)
  const validateLettersField = (val, label, maxLen, allowAmpersand = false) => {
    if (!val) return `${label} is required.`;
    if (/\d/.test(val)) return `${label} cannot contain numbers (letters only).`;
    const pattern = allowAmpersand
      ? /^[A-Za-z\u0600-\u06FF\s&'-]+$/
      : /^[A-Za-z\u0600-\u06FF\s'-]+$/;
    if (!pattern.test(val)) return `${label} can only contain letters.`;
    if (val.length < 2) return `${label} must be at least 2 characters.`;
    if (val.length > maxLen) return `${label} cannot exceed ${maxLen} characters.`;
    return "";
  };

  // Field validation logic
  const validateField = (name, value, allValues = formData) => {
    const val = typeof value === "string" ? value.trim() : "";

    switch (name) {
      case "firstName":
        return validateLettersField(val, "First name", 50);

      case "lastName":
        return validateLettersField(val, "Last name", 50);

      case "studentId":
        if (!val) return "Student ID is required.";
        if (!/^\d+$/.test(val)) {
          return "Student ID must contain numbers only.";
        }
        if (val.length !== 7) {
          return "Student ID must be exactly 7 digits.";
        }
        return "";

      case "email": {
        if (!val) return "Email address is required.";
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(val)) {
          return "Please enter a valid email address (e.g. student@uni.edu).";
        }
        return "";
      }

      case "phone": {
        if (!val) return "Phone number is required.";
        if (!/^\+?[\d\s()-]+$/.test(val)) {
          return "Please enter a valid phone number (optional country code, digits, spaces, or dashes).";
        }
        const digits = val.replace(/\D/g, "");
        if (digits.length < 7 || digits.length > 15) {
          return "Phone number must contain between 7 and 15 digits.";
        }
        return "";
      }

      case "faculty":
        return validateLettersField(val, "Faculty", 100, true);

      case "department":
        return validateLettersField(val, "Department", 100, true);

      case "academicYear": {
        const validYears = [
          "First Year",
          "Second Year",
          "Third Year",
          "Fourth Year",
        ];
        if (!val) return "Academic year is required.";
        if (!validYears.includes(val)) {
          return "Please select a valid academic year.";
        }
        return "";
      }

      case "password":
        if (!value) return "Password is required.";
        if (value.length < 8) return "Password must be at least 8 characters.";
        if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
          return "Password must include at least one letter and one number.";
        }
        return "";

      case "confirmPassword":
        if (!value) return "Please confirm your password.";
        if (value !== allValues.password) return "Passwords do not match.";
        return "";

      default:
        return "";
    }
  };

  // Validate entire form
  const validateForm = () => {
    const newErrors = {};
    Object.keys(formData).forEach((key) => {
      const error = validateField(key, formData[key], formData);
      if (error) {
        newErrors[key] = error;
      }
    });
    return newErrors;
  };

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    // For studentId, allow typing numbers only and max 7 digits
    if (name === "studentId") {
      if (value !== "" && !/^\d*$/.test(value)) return;
      if (value.length > 7) return;
    }

    const updatedForm = { ...formData, [name]: value };
    setFormData(updatedForm);

    // If the field was already touched, re-validate dynamically
    if (touched[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, value, updatedForm),
      }));
    }

    // If typing in password, recheck confirmPassword if it was touched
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
  };

  // Mark field as touched on blur and run validation
  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, value, formData),
    }));
  };

  // Handle Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    setSuccessMessage("");

    // Mark all fields as touched
    const allTouched = Object.keys(formData).reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    setTouched(allTouched);

    const formErrors = validateForm();
    setErrors(formErrors);

    // If any validation errors exist, focus the first error field
    const errorKeys = Object.keys(formErrors);
    if (errorKeys.length > 0) {
      const firstField = document.getElementById(errorKeys[0]);
      if (firstField) firstField.focus();
      return;
    }

    setLoading(true);

    try {
      const fullName = `${formData.firstName.trim()} ${formData.lastName.trim()}`;
      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        fullName,
        studentId: formData.studentId.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        faculty: formData.faculty.trim(),
        department: formData.department.trim(),
        academicYear: formData.academicYear,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      };

      const response = await authService.register(payload);

      setSuccessMessage("Account created successfully! Redirecting...");

      if (response?.token && response?.user && loginUser) {
        loginUser(response.token, response.user);
        setTimeout(() => {
          navigate("/profile");
        }, 1200);
      } else {
        setTimeout(() => {
          navigate("/login", {
            state: {
              registered: true,
              email: formData.email.trim(),
            },
          });
        }, 1500);
      }
    } catch (err) {
      const responseData = err.response?.data;
      if (responseData?.errors) {
        setErrors((prev) => ({ ...prev, ...responseData.errors }));
      }

      if (!err.response) {
        setServerError(
          "All validations passed! (Note: Backend server is currently offline, API call is ready for when the server is connected).",
        );
      } else {
        setServerError(
          responseData?.message ||
            responseData?.error ||
            err.message ||
            "Failed to create account. Please check your network or try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const fieldClass = (name) =>
    `uni-auth-input uni-auth-input--compact${
      touched[name] && errors[name] ? " uni-auth-input--error" : ""
    }`;

  return (
    <AuthSplitShell
      cardMaxWidth="1060px"
      leftFlex="1 1 42%"
      rightFlex="1 1 58%"
      rightPadding="2rem 2.25rem 1.35rem 1.65rem"
    >
      <div style={styles.formContainer}>
        <h1 style={styles.title}>Create Account</h1>
        <p style={styles.subtitle}>
          Register your student profile to access campus services.
        </p>

        {serverError && (
          <div
            style={{
              ...styles.alertError,
              ...(serverError.includes("All validations passed")
                ? styles.alertInfo
                : {}),
            }}
            role="alert"
          >
            <strong>
              {serverError.includes("All validations passed")
                ? "ℹ️ Info: "
                : "⚠️ Error: "}
            </strong>
            {serverError}
          </div>
        )}

        {successMessage && (
          <div style={styles.alertSuccess} role="alert">
            <strong>✓ Success: </strong>
            {successMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate style={styles.form}>
          {/* Row 1: First Name & Last Name */}
          <div className="uni-reg-grid">
            <div>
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
                placeholder="First name"
                className={fieldClass("firstName")}
                disabled={loading}
              />
              {touched.firstName && errors.firstName && (
                <span style={styles.errorText}>{errors.firstName}</span>
              )}
            </div>

            <div>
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
                placeholder="Last name"
                className={fieldClass("lastName")}
                disabled={loading}
              />
              {touched.lastName && errors.lastName && (
                <span style={styles.errorText}>{errors.lastName}</span>
              )}
            </div>
          </div>

          {/* Row 2: Student ID & Phone */}
          <div className="uni-reg-grid">
            <div>
              <label htmlFor="studentId" style={styles.label}>
                Student ID <span style={styles.required}>*</span>
              </label>
              <input
                id="studentId"
                name="studentId"
                type="text"
                inputMode="numeric"
                maxLength={7}
                value={formData.studentId}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="e.g. 2427257"
                className={fieldClass("studentId")}
                disabled={loading}
              />
              {touched.studentId && errors.studentId ? (
                <span style={styles.errorText}>{errors.studentId}</span>
              ) : (
                <span style={styles.helperText}>
                  7 digits ({formData.studentId.length}/7)
                </span>
              )}
            </div>

            <div>
              <label htmlFor="phone" style={styles.label}>
                Phone Number <span style={styles.required}>*</span>
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="e.g. +20 100 123 4567"
                autoComplete="tel"
                className={fieldClass("phone")}
                disabled={loading}
              />
              {touched.phone && errors.phone && (
                <span style={styles.errorText}>{errors.phone}</span>
              )}
            </div>
          </div>

          {/* Row 3: University Email & Academic Year */}
          <div className="uni-reg-grid">
            <div>
              <label htmlFor="email" style={styles.label}>
                University Email <span style={styles.required}>*</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="student@uni.edu"
                autoComplete="email"
                className={fieldClass("email")}
                disabled={loading}
              />
              {touched.email && errors.email && (
                <span style={styles.errorText}>{errors.email}</span>
              )}
            </div>

            <div>
              <label htmlFor="academicYear" style={styles.label}>
                Academic Year <span style={styles.required}>*</span>
              </label>
              <select
                id="academicYear"
                name="academicYear"
                value={formData.academicYear}
                onChange={handleChange}
                onBlur={handleBlur}
                className={fieldClass("academicYear")}
                disabled={loading}
              >
                <option value="">Select Year</option>
                <option value="First Year">First Year</option>
                <option value="Second Year">Second Year</option>
                <option value="Third Year">Third Year</option>
                <option value="Fourth Year">Fourth Year</option>
              </select>
              {touched.academicYear && errors.academicYear && (
                <span style={styles.errorText}>{errors.academicYear}</span>
              )}
            </div>
          </div>

          {/* Row 4: Faculty & Department */}
          <div className="uni-reg-grid">
            <div>
              <label htmlFor="faculty" style={styles.label}>
                Faculty <span style={styles.required}>*</span>
              </label>
              <input
                id="faculty"
                name="faculty"
                type="text"
                value={formData.faculty}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="e.g. Computer Science"
                className={fieldClass("faculty")}
                disabled={loading}
              />
              {touched.faculty && errors.faculty && (
                <span style={styles.errorText}>{errors.faculty}</span>
              )}
            </div>

            <div>
              <label htmlFor="department" style={styles.label}>
                Department <span style={styles.required}>*</span>
              </label>
              <input
                id="department"
                name="department"
                type="text"
                value={formData.department}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="e.g. Software Engineering"
                className={fieldClass("department")}
                disabled={loading}
              />
              {touched.department && errors.department && (
                <span style={styles.errorText}>{errors.department}</span>
              )}
            </div>
          </div>

          {/* Row 5: Password & Confirm Password */}
          <div className="uni-reg-grid">
            <div>
              <label htmlFor="password" style={styles.label}>
                Password <span style={styles.required}>*</span>
              </label>
              <div style={styles.passwordWrap}>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Min 8 chars (letter + num)"
                  autoComplete="new-password"
                  className={fieldClass("password")}
                  style={{ paddingRight: "3.4rem" }}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={styles.eyeBtn}
                  tabIndex="-1"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              {touched.password && errors.password && (
                <span style={styles.errorText}>{errors.password}</span>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" style={styles.label}>
                Confirm Password <span style={styles.required}>*</span>
              </label>
              <div style={styles.passwordWrap}>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  className={fieldClass("confirmPassword")}
                  style={{ paddingRight: "3.4rem" }}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  style={styles.eyeBtn}
                  tabIndex="-1"
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>
              </div>
              {touched.confirmPassword && errors.confirmPassword && (
                <span style={styles.errorText}>{errors.confirmPassword}</span>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="uni-auth-submit"
            style={{ marginTop: "0.3rem" }}
          >
            {loading ? "Creating Account..." : "Register"}
          </button>
        </form>

        <div className="uni-auth-footer" style={styles.footer}>
          Already registered? <Link to="/login">Sign in to your account</Link>
        </div>
      </div>
    </AuthSplitShell>
  );
}

const styles = {
  formContainer: {
    width: "100%",
    margin: "auto",
  },
  title: {
    margin: "0 0 0.3rem",
    textAlign: "center",
    fontSize: "1.75rem",
    fontWeight: "800",
    color: "#1A3E6C",
    letterSpacing: "-0.01em",
  },
  subtitle: {
    margin: "0 0 1.15rem",
    textAlign: "center",
    fontSize: "0.88rem",
    color: "#3D6DA3",
    fontWeight: "500",
  },
  alertError: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#991b1b",
    borderRadius: "10px",
    padding: "0.6rem 0.9rem",
    fontSize: "0.84rem",
    marginBottom: "0.9rem",
  },
  alertInfo: {
    backgroundColor: "#eff6ff",
    border: "1px solid #bfdbfe",
    color: "#1e40af",
  },
  alertSuccess: {
    backgroundColor: "#ecfdf5",
    border: "1px solid #10b981",
    color: "#065f46",
    borderRadius: "10px",
    padding: "0.6rem 0.9rem",
    fontSize: "0.84rem",
    marginBottom: "0.9rem",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
  },
  label: {
    display: "block",
    color: "#1A3E6C",
    fontSize: "0.8rem",
    fontWeight: "700",
    marginBottom: "0.28rem",
    paddingLeft: "0.45rem",
  },
  required: {
    color: "#dc2626",
  },
  passwordWrap: {
    position: "relative",
  },
  eyeBtn: {
    position: "absolute",
    right: "12px",
    top: "50%",
    transform: "translateY(-50%)",
    background: "transparent",
    border: "none",
    color: "#3D6DA3",
    fontSize: "0.75rem",
    fontWeight: "700",
    cursor: "pointer",
  },
  errorText: {
    display: "block",
    color: "#dc2626",
    fontSize: "0.75rem",
    fontWeight: "600",
    marginTop: "0.22rem",
    paddingLeft: "0.45rem",
  },
  helperText: {
    display: "block",
    color: "#64748b",
    fontSize: "0.74rem",
    marginTop: "0.22rem",
    paddingLeft: "0.45rem",
  },
  footer: {
    textAlign: "center",
    marginTop: "0.95rem",
    color: "#3D6DA3",
    fontSize: "0.86rem",
  },
};
