import mongoose from "mongoose";
import connectDB from "../config/database.js";
import Service from "../models/Service.js";

const INITIAL_SERVICES = [
  {
    title: "Enrollment Certificate",
    category: "Student Affairs",
    department: "Office of Student Affairs",
    description:
      "Official proof of current enrollment stamped by the faculty for embassies, banks, or sponsors.",
    processingTime: "2 business days",
    fee: 50,
    popular: true,
    status: "active",
    keywords: [
      "enrollment",
      "proof of study",
      "registration letter",
      "stamped",
      "embassy",
      "bank",
      "visa",
      "student status",
      "certificate",
    ],
  },
  {
    title: "Replacement Student ID Card",
    category: "ID Services",
    department: "Campus Card & ID Center",
    description:
      "Re-issue a lost, stolen, or damaged university student ID card with updated barcode access.",
    processingTime: "3 business days",
    fee: 100,
    popular: true,
    status: "active",
    keywords: [
      "id card",
      "lost card",
      "damaged card",
      "stolen",
      "badge",
      "campus access",
      "smart card",
      "reissue",
      "student card",
    ],
  },
  {
    title: "Official Academic Transcript",
    category: "Registrar",
    department: "Office of the Registrar",
    description:
      "Certified grade record for all completed semesters including cumulative GPA and credit hours.",
    processingTime: "3-5 business days",
    fee: 75,
    popular: true,
    status: "active",
    keywords: [
      "transcript",
      "grades",
      "gpa",
      "academic record",
      "marksheet",
      "semester grades",
      "credits",
      "sealed envelope",
      "graduate",
    ],
  },
  {
    title: "Graduation Certificate & Statement",
    category: "Academic Services",
    department: "Graduation & Alumni Office",
    description:
      "Official graduation statement and degree completion certificate in English or Arabic.",
    processingTime: "5 business days",
    fee: 150,
    popular: true,
    status: "active",
    keywords: [
      "graduation",
      "degree",
      "diploma",
      "alumni",
      "completion",
      "bachelor",
      "senior",
      "certificate",
      "bilingual",
    ],
  },
  {
    title: "Course Add / Drop & Overload Petition",
    category: "Academic Services",
    department: "Academic Advising Unit",
    description:
      "Submit an academic petition for late course registration, credit overload, or section transfer.",
    processingTime: "2-3 business days",
    fee: 0,
    popular: false,
    status: "active",
    keywords: [
      "add drop",
      "register",
      "overload",
      "credit hours",
      "schedule",
      "advising",
      "petition",
      "timetable",
      "free",
    ],
  },
  {
    title: "Exam Grade Review & Appeal",
    category: "Academic Services",
    department: "Examinations Committee",
    description:
      "Request an official re-check of final exam scoring and grade entry verification.",
    processingTime: "4 business days",
    fee: 60,
    popular: false,
    status: "active",
    keywords: [
      "grade appeal",
      "exam",
      "recheck",
      "regrading",
      "final score",
      "complaint",
      "results",
      "marks",
    ],
  },
  {
    title: "Military Education Deferment Letter",
    category: "Student Affairs",
    department: "Office of Student Affairs",
    description:
      "Official university deferment document addressed to military recruitment authorities.",
    processingTime: "2 business days",
    fee: 25,
    popular: false,
    status: "active",
    keywords: [
      "military",
      "deferment",
      "postponement",
      "recruitment",
      "conscription",
      "national service",
      "letter",
    ],
  },
  {
    title: "Student Medical Insurance Card",
    category: "Student Affairs",
    department: "University Medical Center",
    description:
      "Issue or renew your campus clinic and partner hospital health insurance coverage card.",
    processingTime: "1-2 business days",
    fee: 0,
    popular: false,
    status: "active",
    keywords: [
      "medical",
      "health",
      "insurance",
      "clinic",
      "hospital",
      "doctor",
      "healthcare",
      "free",
    ],
  },
  {
    title: "Dormitory & Housing Maintenance",
    category: "Maintenance",
    department: "Facilities & Housing Operations",
    description:
      "Report plumbing, electrical, air conditioning, or furniture issues in student housing.",
    processingTime: "24-48 hours",
    fee: 0,
    popular: true,
    status: "active",
    keywords: [
      "dorm",
      "housing",
      "repair",
      "plumbing",
      "electricity",
      "ac",
      "broken",
      "fix",
      "room",
      "facilities",
      "free",
    ],
  },
  {
    title: "Classroom & Lab Equipment Maintenance",
    category: "Maintenance",
    department: "Campus Technical Support",
    description:
      "Request inspection or repair for lecture hall projectors, lab workstations, or smart boards.",
    processingTime: "1-2 business days",
    fee: 0,
    popular: false,
    status: "active",
    keywords: [
      "lab",
      "classroom",
      "projector",
      "hardware",
      "computer",
      "repair",
      "facility",
      "equipment",
      "free",
    ],
  },
  {
    title: "Campus Wi-Fi & Portal Account Support",
    category: "IT & Support",
    department: "Information Technology Center",
    description:
      "Reset university portal credentials, unlock student email, or troubleshoot eduroam Wi-Fi.",
    processingTime: "Same business day",
    fee: 0,
    popular: true,
    status: "active",
    keywords: [
      "wifi",
      "internet",
      "eduroam",
      "password",
      "email",
      "outlook",
      "account",
      "login",
      "portal",
      "it",
      "free",
    ],
  },
  {
    title: "Academic Software License Request",
    category: "IT & Support",
    department: "Information Technology Center",
    description:
      "Obtain student-licensed software packages such as MATLAB, JetBrains, or Microsoft 365.",
    processingTime: "1 business day",
    fee: 0,
    popular: false,
    status: "active",
    keywords: [
      "software",
      "license",
      "matlab",
      "office",
      "microsoft 365",
      "jetbrains",
      "tools",
      "engineering",
      "free",
    ],
  },
  {
    title: "Financial Clearance & Fee Statement",
    category: "Registrar",
    department: "Student Accounts & Finance",
    description:
      "Downloadable or stamped statement confirming tuition payments, scholarships, and clearance.",
    processingTime: "1-2 business days",
    fee: 30,
    popular: false,
    status: "active",
    keywords: [
      "tuition",
      "fees",
      "payment",
      "receipt",
      "clearance",
      "scholarship",
      "finance",
      "installment",
      "invoice",
    ],
  },
  {
    title: "Official University Hoodie & Apparel",
    category: "University Store",
    department: "Campus Store",
    description:
      "Embroidered navy university hoodie available for pickup from the campus store.",
    processingTime: "1-2 business days",
    fee: 450,
    popular: false,
    status: "active",
    keywords: [
      "hoodie",
      "merch",
      "apparel",
      "clothing",
      "jacket",
      "store",
      "shop",
      "souvenir",
    ],
  },
  {
    title: "Faculty Lab Coat & Safety Kit",
    category: "University Store",
    department: "Campus Store",
    description:
      "Standard white laboratory coat with protective goggles required for science and engineering labs.",
    processingTime: "1 business day",
    fee: 220,
    popular: false,
    status: "active",
    keywords: [
      "lab coat",
      "goggles",
      "safety",
      "chemistry",
      "biology",
      "engineering",
      "kit",
      "store",
      "uniform",
    ],
  },
];

const seedServices = async () => {
  try {
    await connectDB();

    const existing = await Service.find({}, "title").lean();
    const existingTitles = new Set(
      existing.map((item) => item.title.trim().toLowerCase()),
    );

    const toInsert = INITIAL_SERVICES.filter(
      (item) => !existingTitles.has(item.title.trim().toLowerCase()),
    );

    if (toInsert.length === 0) {
      console.log("All initial university services already exist in database.");
      return;
    }

    await Service.insertMany(toInsert);
    console.log(`Seeded ${toInsert.length} university services successfully.`);
  } catch (error) {
    console.error("Services seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedServices();
