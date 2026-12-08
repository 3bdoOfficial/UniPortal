import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { User, Student } from "../models/index.js";
import { JWT_SECRET, JWT_EXPIRES_IN } from "../config/env.js";
import {
  deleteCloudinaryAssets,
  deleteImageByUrl,
  uploadImageBufferToCloudinary,
} from "../services/cloudinary.service.js";
import {
  EMAIL_RE,
  STUDENT_ID_RE,
  isValidPhone,
  validateLettersText,
  validateBaseAccountFields,
  validatePassword,
  formatUser,
} from "../utils/userHelpers.js";

const signToken = (user) =>
  jwt.sign(
    {
      id: user._id,
      role: user.role,
      tokenVersion: user.tokenVersion ?? 0,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN || "7d" },
  );

// POST /api/auth/register (Student registration only)
export const register = async (req, res, next) => {
  try {
    const {
      firstName,
      lastName,
      studentId,
      email,
      password,
      confirmPassword,
      phone,
      faculty,
      department,
      academicYear,
    } = req.body;

    // 1. التحقق من الحقول المطلوبة وصيغة الأسماء والكلية والقسم
    const errors = validateBaseAccountFields({
      firstName,
      lastName,
      email,
      password,
    });

    if (!phone?.trim()) {
      errors.phone = "Phone number is required.";
    } else if (!isValidPhone(phone.trim())) {
      errors.phone =
        "Please provide a valid phone number (7-15 digits, optional country code).";
    }

    if (!studentId?.trim()) {
      errors.studentId = "Student ID is required.";
    } else if (!STUDENT_ID_RE.test(studentId.trim())) {
      errors.studentId = "Student ID must be exactly 7 digits.";
    }

    const facultyErr = validateLettersText(faculty, "Faculty", 100, true);
    if (facultyErr) errors.faculty = facultyErr;

    const departmentErr = validateLettersText(
      department,
      "Department",
      100,
      true,
    );
    if (departmentErr) errors.department = departmentErr;

    if (!academicYear?.trim())
      errors.academicYear = "Academic year is required.";

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors,
      });
    }

    // 2. التحقق من تطابق كلمتي المرور وطول كلمة المرور
    const passwordErr = validatePassword(password, confirmPassword);
    if (passwordErr) {
      return res.status(400).json({
        success: false,
        ...passwordErr,
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanStudentId = studentId.trim();

    // 4. التحقق من عدم تكرار البريد الإلكتروني
    const emailExists = await User.findOne({ email: cleanEmail });
    if (emailExists) {
      return res.status(409).json({
        success: false,
        message: "This email address is already registered.",
        errors: { email: "This email address is already registered." },
      });
    }

    // 5. التحقق من عدم تكرار الرقم الجامعي
    const studentIdExists = await Student.findOne({
      studentId: cleanStudentId,
    });
    if (studentIdExists) {
      return res.status(409).json({
        success: false,
        message: "This Student ID is already registered.",
        errors: { studentId: "This Student ID is already registered." },
      });
    }

    // 6. تشفير كلمة المرور بشكل صريح قبل الحفظ
    const hashedPassword = await bcrypt.hash(password, 10);

    // 7. إنشاء حساب الطالب في قاعدة البيانات
    const user = await Student.create({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      studentId: cleanStudentId,
      email: cleanEmail,
      phone: phone.trim(),
      faculty: faculty.trim(),
      department: department.trim(),
      academicYear: academicYear.trim(),
      password: hashedPassword,
    });

    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      token,
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide an email and password",
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = signToken(user);

    return res.json({
      success: true,
      message: "Logged in successfully",
      token,
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/logout
export const logout = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { tokenVersion: 1 },
    });

    return res.json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/profile
export const getProfile = async (req, res) => {
  return res.json({
    success: true,
    user: formatUser(req.user),
  });
};

// PUT /api/auth/profile
// مسموح بتعديل البيانات الشخصية الأربعة فقط (firstName, lastName, email, phone)
// والبيانات الأكاديمية / الوظيفية غير قابلة للتعديل
export const updateProfile = async (req, res, next) => {
  try {
    const { firstName, lastName, email, phone } = req.body;
    const updates = {};
    const errors = {};

    if (firstName !== undefined) {
      const err = validateLettersText(firstName, "First name", 50);
      if (err) {
        errors.firstName = err;
      } else {
        updates.firstName = firstName.trim();
      }
    }

    if (lastName !== undefined) {
      const err = validateLettersText(lastName, "Last name", 50);
      if (err) {
        errors.lastName = err;
      } else {
        updates.lastName = lastName.trim();
      }
    }

    if (email !== undefined) {
      const val = String(email).trim().toLowerCase();
      if (!val || !EMAIL_RE.test(val)) {
        errors.email = "Please provide a valid email address.";
      } else {
        const existingUser = await User.findOne({
          email: val,
          _id: { $ne: req.user._id },
        });
        if (existingUser) {
          return res.status(409).json({
            success: false,
            message: "This email address is already in use.",
            errors: { email: "This email address is already in use." },
          });
        }
        updates.email = val;
      }
    }

    if (req.user.role === "student" && phone !== undefined) {
      const val = String(phone).trim();
      if (!val || !isValidPhone(val)) {
        errors.phone =
          "Please provide a valid phone number (7-15 digits, optional country code).";
      } else {
        updates.phone = val;
      }
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0],
        errors,
      });
    }

    const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.json({
      success: true,
      message: "Profile updated successfully",
      user: formatUser(updatedUser),
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/auth/profile/avatar - Upload or replace authenticated user's profile photo on Cloudinary
export const updateProfileAvatar = async (req, res, next) => {
  let uploadedAvatar = null;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image file (JPG, PNG, or WEBP).",
      });
    }

    const oldAvatarUrl = req.user.avatarUrl || "";
    uploadedAvatar = await uploadImageBufferToCloudinary(req.file, "avatars");

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { avatarUrl: uploadedAvatar.url },
      { new: true, runValidators: true },
    );

    if (!updatedUser) {
      await deleteCloudinaryAssets([uploadedAvatar]);
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (oldAvatarUrl && oldAvatarUrl !== uploadedAvatar.url) {
      await deleteImageByUrl(oldAvatarUrl);
    }

    return res.json({
      success: true,
      message: oldAvatarUrl
        ? "Profile photo updated successfully"
        : "Profile photo uploaded successfully",
      user: formatUser(updatedUser),
    });
  } catch (error) {
    if (uploadedAvatar) {
      await deleteCloudinaryAssets([uploadedAvatar]);
    }
    next(error);
  }
};

// DELETE /api/auth/profile/avatar - Remove authenticated user's profile photo
export const deleteProfileAvatar = async (req, res, next) => {
  try {
    const oldAvatarUrl = req.user.avatarUrl || "";

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { avatarUrl: "" },
      { new: true },
    );

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (oldAvatarUrl) {
      await deleteImageByUrl(oldAvatarUrl);
    }

    return res.json({
      success: true,
      message: "Profile photo removed successfully",
      user: formatUser(updatedUser),
    });
  } catch (error) {
    next(error);
  }
};
