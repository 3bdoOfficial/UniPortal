import mongoose from "mongoose";
import bcrypt from "bcrypt";
import connectDB from "../config/database.js";
import {
  ADMIN_FIRST_NAME,
  ADMIN_LAST_NAME,
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  ADMIN_ID,
} from "../config/env.js";
import { User, Student, Staff, Admin } from "../models/index.js";

/**
 * Ensures legacy non-sparse unique indexes on discriminator fields don't block
 * inserting documents of other roles into the shared users collection.
 */
const ensureDiscriminatorIndexes = async () => {
  const existingIndexes = await User.collection.indexes().catch(() => []);
  const legacyStudentIdIndex = existingIndexes.find(
    (idx) => idx.name === "studentId_1" && idx.unique && !idx.sparse,
  );

  if (legacyStudentIdIndex) {
    await User.collection.dropIndex("studentId_1");
  }

  await Promise.all([
    User.createIndexes(),
    Student.createIndexes(),
    Staff.createIndexes(),
    Admin.createIndexes(),
  ]);
};

const seedAdmin = async () => {
  if (!ADMIN_EMAIL?.trim() || !ADMIN_PASSWORD) {
    console.error(
      "Missing ADMIN_EMAIL or ADMIN_PASSWORD in backend/.env file.",
    );
    process.exit(1);
  }

  if (ADMIN_PASSWORD.length < 8) {
    console.error("ADMIN_PASSWORD must be at least 8 characters.");
    process.exit(1);
  }

  const cleanEmail = ADMIN_EMAIL.trim().toLowerCase();

  try {
    await connectDB();
    await ensureDiscriminatorIndexes();

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      if (existingUser.role === "admin") {
        console.log(`Admin account already exists: ${cleanEmail}`);
        return;
      }
      throw new Error(
        `Cannot seed admin: email ${cleanEmail} is already used by a ${existingUser.role} account.`,
      );
    }

    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);

    const adminData = {
      firstName: ADMIN_FIRST_NAME.trim(),
      lastName: ADMIN_LAST_NAME.trim(),
      email: cleanEmail,
      password: hashedPassword,
      ...(ADMIN_ID?.trim() && { adminId: ADMIN_ID.trim() }),
    };

    const admin = await Admin.create(adminData);
    console.log(`Admin account created successfully: ${admin.email}`);
  } catch (error) {
    console.error("Admin seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedAdmin();
