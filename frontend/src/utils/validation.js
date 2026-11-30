// Shared validation helpers matching backend rules

export const validateLettersField = (val, label, maxLen, allowAmpersand = false) => {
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

export const validateEmailField = (val, placeholderExample = "user@uni.edu") => {
  if (!val) return "Email address is required.";
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(val)) {
    return `Please enter a valid email address (e.g. ${placeholderExample}).`;
  }
  return "";
};

export const validatePhoneField = (val) => {
  if (!val) return "Phone number is required.";
  if (!/^\+?[\d\s()-]+$/.test(val)) {
    return "Please enter a valid phone number (optional country code, digits, spaces, or dashes).";
  }
  const digits = val.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) {
    return "Phone number must contain between 7 and 15 digits.";
  }
  return "";
};

export const validatePasswordField = (value) => {
  if (!value) return "Password is required.";
  if (value.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return "Password must include at least one letter and one number.";
  }
  return "";
};

export const validateConfirmPasswordField = (value, password) => {
  if (!value) return "Please confirm your password.";
  if (value !== password) return "Passwords do not match.";
  return "";
};
