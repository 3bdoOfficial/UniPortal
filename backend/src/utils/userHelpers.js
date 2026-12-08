export const NAME_RE = /^[A-Za-z\u0600-\u06FF\s'-]+$/;
export const ACADEMIC_TEXT_RE = /^[A-Za-z\u0600-\u06FF\s&'-]+$/;
export const EMAIL_RE = /^\S+@\S+\.\S+$/;
export const PHONE_RE = /^\+?[\d\s()-]+$/;
export const STUDENT_ID_RE = /^\d{7}$/;

/**
 * Validates that a phone string has valid characters and 7-15 digits.
 */
export const isValidPhone = (val) => {
  if (typeof val !== "string" || !PHONE_RE.test(val)) return false;
  const digits = val.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
};

/**
 * Validates a required letters-only text field within length bounds.
 */
export const validateLettersText = (
  value,
  label,
  maxLen,
  allowAmpersand = false,
) => {
  const val = typeof value === "string" ? value.trim() : "";
  if (!val) return `${label} is required.`;
  if (/\d/.test(val)) return `${label} cannot contain numbers (letters only).`;
  const pattern = allowAmpersand ? ACADEMIC_TEXT_RE : NAME_RE;
  if (!pattern.test(val)) return `${label} can only contain letters.`;
  if (val.length < 2 || val.length > maxLen) {
    return `${label} must be between 2 and ${maxLen} characters.`;
  }
  return "";
};

/**
 * Validates common personal & credential fields shared across account creation flows.
 */
export const validateBaseAccountFields = ({
  firstName,
  lastName,
  email,
  password,
}) => {
  const errors = {};

  const firstNameErr = validateLettersText(firstName, "First name", 50);
  if (firstNameErr) errors.firstName = firstNameErr;

  const lastNameErr = validateLettersText(lastName, "Last name", 50);
  if (lastNameErr) errors.lastName = lastNameErr;

  const cleanEmail = typeof email === "string" ? email.trim() : "";
  if (!cleanEmail) {
    errors.email = "Email address is required.";
  } else if (!EMAIL_RE.test(cleanEmail)) {
    errors.email = "Please provide a valid email address.";
  }
  if (!password) errors.password = "Password is required.";

  return errors;
};

/**
 * Validates password confirmation, minimum length, and letter+number complexity.
 */
export const validatePassword = (password, confirmPassword) => {
  if (typeof password !== "string" || password.length < 8) {
    return {
      message: "Password must be at least 8 characters.",
      errors: { password: "Password must be at least 8 characters." },
    };
  }

  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return {
      message: "Password must include at least one letter and one number.",
      errors: {
        password: "Password must include at least one letter and one number.",
      },
    };
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    return {
      message: "Passwords do not match.",
      errors: { confirmPassword: "Passwords do not match." },
    };
  }

  return null;
};

/**
 * Formats a hydrated User/Student/Staff/Admin document into a safe API payload.
 */
export const formatUser = (user) => {
  const base = {
    id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl || "",
  };

  if (user.role === "student") {
    return {
      ...base,
      studentId: user.studentId,
      faculty: user.faculty,
      department: user.department,
      academicYear: user.academicYear,
      phone: user.phone,
    };
  }

  if (user.role === "staff") {
    return {
      ...base,
      staffId: user.staffId,
    };
  }

  if (user.role === "admin" && user.adminId) {
    return {
      ...base,
      adminId: user.adminId,
    };
  }

  return base;
};
