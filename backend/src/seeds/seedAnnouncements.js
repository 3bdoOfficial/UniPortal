import mongoose from "mongoose";
import connectDB from "../config/database.js";
import Announcement from "../models/Announcement.js";

const INITIAL_ANNOUNCEMENTS = [
  {
    title: "Registration is Open",
    category: "University Announcement",
    content:
      "Students can now register for the upcoming semester through the academic portal. Please review your course schedule and advising approvals before the deadline.",
    pinned: true,
  },
  {
    title: "Exam Schedule",
    category: "Academic Affairs",
    content:
      "Check the latest updates about examination schedules, hall assignments, and academic guidelines issued by the Examinations Committee.",
    pinned: false,
  },
  {
    title: "University Events",
    category: "Student Affairs",
    content:
      "Stay updated with the latest university events, student clubs, workshops, and campus activities taking place this semester.",
    pinned: false,
  },
];

const seedAnnouncements = async () => {
  try {
    await connectDB();

    const existing = await Announcement.find({}, "title").lean();
    const existingTitles = new Set(
      existing.map((item) => item.title.trim().toLowerCase()),
    );

    const toInsert = INITIAL_ANNOUNCEMENTS.filter(
      (item) => !existingTitles.has(item.title.trim().toLowerCase()),
    );

    if (toInsert.length === 0) {
      console.log("All initial announcements already exist in database.");
      return;
    }

    await Announcement.insertMany(toInsert);
    console.log(`Seeded ${toInsert.length} announcement(s) successfully.`);
  } catch (error) {
    console.error("Announcements seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedAnnouncements();
