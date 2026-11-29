import bcrypt from "bcrypt";
import { User, Staff } from "../models/index.js";
import {
  validateLettersText,
  validateBaseAccountFields,
  validatePassword,
  formatUser,
} from "../utils/userHelpers.js";

/**
 * POST /api/admin/staff
 * Admin-only endpoint to create a new Staff account.
 */
export const createStaff = async (req, res, next) => {
  try {
    const { firstName, lastName, staffId, email, password, confirmPassword } =
      req.body;

    const errors = validateBaseAccountFields({
      firstName,
      lastName,
      email,
      password,
    });

    if (!staffId?.trim()) errors.staffId = "Staff ID is required.";

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors,
      });
    }

    const passwordErr = validatePassword(password, confirmPassword);
    if (passwordErr) {
      return res.status(400).json({
        success: false,
        ...passwordErr,
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanStaffId = staffId.trim();

    const emailExists = await User.findOne({ email: cleanEmail });
    if (emailExists) {
      return res.status(409).json({
        success: false,
        message: "This email address is already registered.",
        errors: { email: "This email address is already registered." },
      });
    }

    const staffIdExists = await Staff.findOne({ staffId: cleanStaffId });
    if (staffIdExists) {
      return res.status(409).json({
        success: false,
        message: "This Staff ID is already registered.",
        errors: { staffId: "This Staff ID is already registered." },
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const staff = await Staff.create({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      staffId: cleanStaffId,
      email: cleanEmail,
      password: hashedPassword,
    });

    return res.status(201).json({
      success: true,
      message: "Staff account created successfully",
      user: formatUser(staff),
    });
  } catch (error) {
    next(error);
  }
};
