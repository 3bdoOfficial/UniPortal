
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthCtx";
import { authService } from "../services/authService";
import {
  validateLettersField,
  validateEmailField,
  validatePhoneField,
} from "../utils/validation";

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
  });

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const validateEditableFields = () => {
    const first = formData.firstName.trim();
    const last = formData.lastName.trim();
    const email = formData.email.trim();
    const phone = formData.phone.trim();

    const firstError = validateLettersField(first, "First name", 50);
    if (firstError) return firstError;

    const lastError = validateLettersField(last, "Last name", 50);
    if (lastError) return lastError;

    const emailError = validateEmailField(email);
    if (emailError) return emailError;

    if (role === "student") {
      const phoneError = validatePhoneField(phone);
      if (phoneError) return phoneError;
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
      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim().toLowerCase(),
        ...(role === "student" ? { phone: formData.phone.trim() } : {}),
      };

      const response = await authService.updateProfile(payload);

      const data = response.data || response;
      const updatedUser = data.user || data;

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
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      email: user?.email || "",
      phone: user?.phone || "",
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

        <div style={styles.activeItem}>▣ My Profile</div>

        {role === "admin" && (
          <Link to="/admin/create-staff" style={styles.sideLink}>
            ＋ Create Staff
          </Link>
        )}

        {user && (
          <button onClick={handleLogout} style={styles.logout}>
            ↪ Logout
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
            <p style={styles.email}>
              {currentUser.email || "Student Email"}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} style={styles.form}>
          {/* Personal Information */}
          <section style={styles.section}>
            <div style={styles.sectionHeader}>
              <h3 style={styles.sectionTitle}>Personal Information</h3>

              {user && !editing && (
                <button
                  type="button"
                  onClick={() => {
                    setFormData({
                      firstName: user.firstName || "",
                      lastName: user.lastName || "",
                      email: user.email || "",
                      phone: user.phone || "",
                    });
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
                  value={editing ? formData.firstName : currentUser.firstName}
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
                  value={editing ? formData.lastName : currentUser.lastName}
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
                  value={editing ? formData.email : currentUser.email}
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
                    value={editing ? formData.phone : currentUser.phone}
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

                <div>
                  <label style={styles.label}>Academic Year</label>
                  <input
                    value={currentUser.academicYear}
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
              </div>
            </section>
          )}

          {role === "admin" && (
            <section style={styles.section}>
              <h3 style={styles.sectionTitle}>
                Administrator Information
              </h3>

              <div style={styles.grid}>
                <div>
                  <label style={styles.label}>Role</label>
                  <input
                    value="Administrator"
                    disabled
                    style={styles.input}
                  />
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

          {error && (
            <p style={{ ...styles.error, ...styles.fullRow }}>{error}</p>
          )}

          {success && (
            <p style={{ ...styles.success, ...styles.fullRow }}>
              {success}
            </p>
          )}

          {user && editing && (
            <div style={{ ...styles.actions, ...styles.fullRow }}>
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
    gap: "20px",
    minHeight: "650px",
    width: "100%",
    boxSizing: "border-box",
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
    flexShrink: 0,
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

  form: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
    gap: "15px",
    alignItems: "stretch",
  },

  fullRow: {
    gridColumn: "1 / -1",
  },

  section: {
    backgroundColor: "#FFFFFF",
    border: "1px solid #C6D6EC",
    borderRadius: "12px",
    padding: "22px",
    marginBottom: 0,
    minWidth: 0,
    height: "100%",
    boxSizing: "border-box",
  },

  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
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
    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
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
    flexWrap: "wrap",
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
