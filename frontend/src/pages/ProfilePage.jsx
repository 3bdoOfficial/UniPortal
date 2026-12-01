import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthCtx";
import { authService } from "../services/authService";

export default function ProfilePage() {
  const { user, setUser, loading, logoutUser } = useAuth();
  const navigate = useNavigate();

  const role = user?.role || "student";

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    faculty: "",
    department: "",
    academicYear: "",
  });

  // Load all user data when available
  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        email: user.email || "",
        phone: user.phone || "",
        faculty: user.faculty || "",
        department: user.department || "",
        academicYear: user.academicYear || "",
      });
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const validateName = (value, label) => {
    if (!value) return `${label} is required.`;
    if (/\d/.test(value))
      return `${label} cannot contain numbers (letters only).`;
    if (!/^[A-Za-z\u0600-\u06FF\s'-]+$/.test(value)) {
      return `${label} can only contain letters.`;
    }
    if (value.length < 2 || value.length > 50) {
      return `${label} must be between 2 and 50 characters.`;
    }
    return "";
  };

  const validateEditableFields = () => {
    const first = formData.firstName.trim();
    const last = formData.lastName.trim();
    const email = formData.email.trim();
    const phone = formData.phone.trim();

    const firstError = validateName(first, "First name");
    if (firstError) return firstError;

    const lastError = validateName(last, "Last name");
    if (lastError) return lastError;

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return "Please provide a valid email address.";
    }

    if (role === "student") {
      const digits = phone.replace(/\D/g, "");
      if (
        !phone &&
        /^\+?[\d\s()-]+$/.test(phone) &&
        digits.length > 7 &&
        digits.length < 15
      ) {
        return "Please provide a valid phone number (7-15 digits).";
      }
    }

    return "";
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!user) return;

    const validationError = validateEditableFields();
    if (validationError) {
      setError(validationError);
      setSuccess("");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      // Only send editable personal fields (include phone for students only)
      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim().toLowerCase(),
        ...(role === "student" ? { phone: formData.phone.trim() } : {}),
      };

      const response = await authService.updateProfile(payload);

      const data = response.data || response;
      const updatedUser = data.user || data;

      // Preserve academic information if the response does not include it
      const mergedUser = {
        ...user,
        ...updatedUser,
      };

      setUser(mergedUser);
      setEditing(false);
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      email: user.email || "",
      phone: user.phone || "",
      faculty: user.faculty || "",
      department: user.department || "",
      academicYear: user.academicYear || "",
    });

    setEditing(false);
    setError("");
    setSuccess("");
  };

  const handleLogout = () => {
    const currentRole = user?.role;
    logoutUser();
    if (currentRole === "admin") {
      navigate("/admin/login");
    } else if (currentRole === "staff") {
      navigate("/staff/login");
    } else {
      navigate("/login");
    }
  };

  if (loading) {
    return <p style={{ textAlign: "center" }}>Loading profile...</p>;
  }

  // Default values when no user is logged in
  const currentUser = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    studentId: "",
    staffId: "",
    adminId: "",
    faculty: "",
    department: "",
    academicYear: "",
    role: "student",
    ...user,
  };

  const portalTitle =
    role === "admin"
      ? "ADMIN PORTAL"
      : role === "staff"
        ? "STAFF PORTAL"
        : "STUDENT PORTAL";
  const accountBadge =
    role === "admin"
      ? "Admin Account"
      : role === "staff"
        ? "Staff Account"
        : "Student Account";
  const subheadingText =
    role === "admin"
      ? "Manage your administrator account"
      : role === "staff"
        ? "Manage your personal and employment information"
        : "Manage your personal and academic information";

  const fullName =
    [currentUser.firstName, currentUser.lastName].filter(Boolean).join(" ") ||
    "User Name";

  return (
    <div style={styles.page}>
      <aside style={styles.sidebar}>
        <h2 style={styles.logo}>UniPortal</h2>
        <p style={styles.sideTitle}>{portalTitle}</p>

        <div style={styles.activeItem}>▣   My Profile</div>

        {role === "admin" && (
          <Link to="/admin/create-staff" style={styles.sideLink}>
            ＋   Create Staff
          </Link>
        )}

        {user && (
          <button onClick={handleLogout} style={styles.logout}>
            ↪   Logout
          </button>
        )}
      </aside>

      <main style={styles.content}>
        <div style={styles.top}>
          <div>
            <h1 style={styles.heading}>My Profile</h1>
            <p style={styles.subheading}>{subheadingText}</p>
          </div>

          <span style={styles.badge}>{accountBadge}</span>
        </div>

        <div style={styles.profileHeader}>
          <div style={styles.avatar}>
            {(currentUser.firstName || "S").charAt(0).toUpperCase()}
          </div>

          <div>
            <h2 style={styles.name}>{fullName}</h2>
            <p style={styles.email}>{currentUser.email || "Student Email"}</p>
          </div>
        </div>

        <form onSubmit={handleSave}>
          {/* Personal Information */}
          <section style={styles.section}>
            <div style={styles.sectionHeader}>
              <h3 style={styles.sectionTitle}>Personal Information</h3>

              {user && !editing && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(true);
                    setSuccess("");
                    setError("");
                  }}
                  style={styles.editButton}
                >
                  Edit Profile
                </button>
              )}
            </div>

            <div style={styles.grid}>
              <div>
                <label style={styles.label}>First Name</label>
                <input
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  disabled={!editing}
                  placeholder="First Name"
                  style={styles.input}
                />
              </div>

              <div>
                <label style={styles.label}>Last Name</label>
                <input
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  disabled={!editing}
                  placeholder="Last Name"
                  style={styles.input}
                />
              </div>

              <div>
                <label style={styles.label}>Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  disabled={!editing}
                  placeholder="Email Address"
                  style={styles.input}
                />
              </div>

              {role === "student" && (
                <div>
                  <label style={styles.label}>Phone Number</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    disabled={!editing}
                    placeholder="Student Phone"
                    style={styles.input}
                  />
                </div>
              )}
            </div>
          </section>

          {/* Role-specific Information */}
          {role === "student" && (
            <section style={styles.section}>
              <h3 style={styles.sectionTitle}>Academic Information</h3>

              <div style={styles.grid}>
                <div>
                  <label style={styles.label}>Student ID</label>
                  <input
                    value={currentUser.studentId}
                    placeholder="Student ID"
                    disabled
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.label}>Faculty</label>
                  <input
                    value={formData.faculty}
                    placeholder="Faculty Name"
                    disabled
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.label}>Department</label>
                  <input
                    value={formData.department}
                    placeholder="Department Name"
                    disabled
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.label}>Academic Year</label>
                  <input
                    value={formData.academicYear}
                    placeholder="Academic Year"
                    disabled
                    style={styles.input}
                  />
                </div>
              </div>
            </section>
          )}

          {role === "staff" && (
            <section style={styles.section}>
              <h3 style={styles.sectionTitle}>Staff Information</h3>

              <div style={styles.grid}>
                <div>
                  <label style={styles.label}>Staff ID</label>
                  <input
                    value={currentUser.staffId}
                    placeholder="Staff ID"
                    disabled
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.label}>Faculty</label>
                  <input
                    value={currentUser.faculty}
                    placeholder="Faculty Name"
                    disabled
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.label}>Department</label>
                  <input
                    value={currentUser.department}
                    placeholder="Department Name"
                    disabled
                    style={styles.input}
                  />
                </div>
              </div>
            </section>
          )}

          {role === "admin" && (
            <section style={styles.section}>
              <h3 style={styles.sectionTitle}>Administrator Information</h3>

              <div style={styles.grid}>
                <div>
                  <label style={styles.label}>Role</label>
                  <input value="Administrator" disabled style={styles.input} />
                </div>

                {currentUser.adminId && (
                  <div>
                    <label style={styles.label}>Admin ID</label>
                    <input
                      value={currentUser.adminId}
                      disabled
                      style={styles.input}
                    />
                  </div>
                )}
              </div>
            </section>
          )}

          {error && <p style={styles.error}>{error}</p>}
          {success && <p style={styles.success}>{success}</p>}

          {user && editing && (
            <div style={styles.actions}>
              <button type="submit" disabled={saving} style={styles.saveButton}>
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={handleCancel}
                style={styles.cancelButton}
              >
                Cancel
              </button>
            </div>
          )}
        </form>
      </main>
    </div>
  );
}

const styles = {
  page: {
    display: "flex",
    gap: "25px",
    minHeight: "650px",
    color: "#1A3E6C",
    backgroundColor: "#F9F3EB",
    padding: "15px",
    borderRadius: "14px",
  },

  sidebar: {
    width: "210px",
    flexShrink: 0,
    backgroundColor: "#1A3E6C",
    color: "#FFFFFF",
    borderRadius: "12px",
    padding: "25px 15px",
    display: "flex",
    flexDirection: "column",
  },

  logo: {
    margin: "0 0 35px",
    fontSize: "23px",
    color: "#FFFFFF",
  },

  sideTitle: {
    color: "#C6D6EC",
    fontSize: "11px",
    letterSpacing: "1px",
    paddingLeft: "10px",
  },

  activeItem: {
    backgroundColor: "#3D6DA3",
    color: "#FFFFFF",
    padding: "13px 10px",
    borderRadius: "7px",
    fontWeight: "bold",
  },

  sideLink: {
    color: "#FFFFFF",
    textDecoration: "none",
    padding: "13px 10px",
    borderRadius: "7px",
    fontWeight: "600",
    marginTop: "8px",
    border: "1px solid rgba(198,214,236,0.35)",
  },

  logout: {
    marginTop: "auto",
    background: "transparent",
    color: "#FFFFFF",
    border: "1px solid #C6D6EC",
    padding: "11px",
    borderRadius: "7px",
    cursor: "pointer",
  },

  content: {
    flex: 1,
    minWidth: 0,
  },

  top: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    marginBottom: "22px",
  },

  heading: {
    margin: 0,
    fontSize: "27px",
    color: "#1A3E6C",
  },

  subheading: {
    color: "#3D6DA3",
    marginTop: "7px",
  },

  badge: {
    backgroundColor: "#C6D6EC",
    color: "#1A3E6C",
    padding: "8px 12px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "bold",
  },

  profileHeader: {
    display: "flex",
    alignItems: "center",
    gap: "18px",
    backgroundColor: "#FFFFFF",
    border: "1px solid #C6D6EC",
    borderRadius: "12px",
    padding: "22px",
    marginBottom: "20px",
  },

  avatar: {
    width: "65px",
    height: "65px",
    borderRadius: "50%",
    backgroundColor: "#3D6DA3",
    color: "#FFFFFF",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "26px",
    fontWeight: "bold",
  },

  name: {
    margin: 0,
    fontSize: "20px",
    color: "#1A3E6C",
  },

  email: {
    color: "#3D6DA3",
    margin: "6px 0 0",
  },

  section: {
    backgroundColor: "#FFFFFF",
    border: "1px solid #C6D6EC",
    borderRadius: "12px",
    padding: "22px",
    marginBottom: "20px",
  },

  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    marginBottom: "20px",
  },

  sectionTitle: {
    margin: 0,
    fontSize: "18px",
    color: "#1A3E6C",
  },

  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: "18px",
  },

  label: {
    display: "block",
    fontSize: "13px",
    fontWeight: "600",
    color: "#1A3E6C",
    marginBottom: "7px",
  },

  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px",
    border: "1px solid #C6D6EC",
    borderRadius: "7px",
    backgroundColor: "#F9F3EB",
    color: "#1A3E6C",
    fontSize: "14px",
  },

  editButton: {
    backgroundColor: "#1A3E6C",
    color: "#FFFFFF",
    border: "none",
    borderRadius: "7px",
    padding: "10px 14px",
    cursor: "pointer",
  },

  actions: {
    display: "flex",
    gap: "10px",
    marginBottom: "20px",
  },

  saveButton: {
    backgroundColor: "#1A3E6C",
    color: "#FFFFFF",
    border: "none",
    borderRadius: "7px",
    padding: "12px 20px",
    cursor: "pointer",
  },

  cancelButton: {
    backgroundColor: "#C6D6EC",
    color: "#1A3E6C",
    border: "none",
    borderRadius: "7px",
    padding: "12px 20px",
    cursor: "pointer",
  },

  error: {
    color: "#dc2626",
  },

  success: {
    color: "#047857",
    fontWeight: "600",
  },
};
