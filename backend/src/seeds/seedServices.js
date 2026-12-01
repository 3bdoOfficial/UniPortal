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
    formFields: [
      {
        fieldId: "seed_enroll_addressed_to",
        label: "Addressed To (Entity / Organization)",
        type: "text",
        required: true,
        placeholder: "e.g., Embassy of Germany / National Bank",
        helpText: "Specify the entity this certificate should be addressed to.",
      },
      {
        fieldId: "seed_enroll_language",
        label: "Certificate Language",
        type: "select",
        required: true,
        options: ["Arabic", "English"],
      },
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
    formFields: [
      {
        fieldId: "seed_id_reason",
        label: "Reason for Replacement",
        type: "select",
        required: true,
        options: ["Lost", "Damaged", "Stolen"],
      },
      {
        fieldId: "seed_id_photo",
        label: "Personal Photo",
        type: "file",
        required: true,
        helpText: "Upload a recent passport-style photo.",
        acceptedFileTypes: ["jpg", "jpeg", "png"],
      },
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
    formFields: [
      {
        fieldId: "seed_transcript_type",
        label: "Transcript Format",
        type: "select",
        required: true,
        options: ["Official Sealed Hardcopy", "Stamped Digital PDF"],
      },
      {
        fieldId: "seed_transcript_notes",
        label: "Purpose / Additional Notes",
        type: "textarea",
        required: false,
        placeholder: "Mention if extra sealed copies are needed.",
      },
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
    formFields: [
      {
        fieldId: "seed_grad_full_name",
        label: "Full Name (as on National ID)",
        type: "text",
        required: true,
        placeholder: "Enter your full official name",
      },
      {
        fieldId: "seed_grad_language",
        label: "Document Language",
        type: "select",
        required: true,
        options: ["Arabic", "English", "Both (Arabic & English)"],
      },
      {
        fieldId: "seed_grad_national_id",
        label: "National ID Copy",
        type: "file",
        required: true,
        acceptedFileTypes: ["jpg", "jpeg", "png"],
      },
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
    formFields: [
      {
        fieldId: "seed_petition_type",
        label: "Petition Type",
        type: "select",
        required: true,
        options: ["Add Course", "Drop Course", "Credit Overload", "Section Transfer"],
      },
      {
        fieldId: "seed_petition_details",
        label: "Course Codes & Justification",
        type: "textarea",
        required: true,
        placeholder: "List the course code(s), section, and reason for the petition.",
      },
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
    formFields: [
      {
        fieldId: "seed_appeal_course",
        label: "Course Code & Name",
        type: "text",
        required: true,
        placeholder: "e.g., CS309 - Software Engineering",
      },
      {
        fieldId: "seed_appeal_reason",
        label: "Appeal Details",
        type: "textarea",
        required: true,
        placeholder: "Describe the exam section or grade discrepancy.",
      },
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
    formFields: [
      {
        fieldId: "seed_military_nid",
        label: "National ID Number",
        type: "text",
        required: true,
        placeholder: "14-digit National ID",
      },
      {
        fieldId: "seed_military_doc",
        label: "Recruitment Form / National ID Scan",
        type: "file",
        required: true,
        acceptedFileTypes: ["jpg", "jpeg", "png"],
      },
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
    formFields: [
      {
        fieldId: "seed_medical_action",
        label: "Request Type",
        type: "select",
        required: true,
        options: ["New Insurance Card", "Annual Renewal", "Lost Card Replacement"],
      },
      {
        fieldId: "seed_medical_photo",
        label: "Personal Photo",
        type: "file",
        required: true,
        acceptedFileTypes: ["jpg", "jpeg", "png"],
      },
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
    formFields: [
      {
        fieldId: "seed_dorm_location",
        label: "Building & Room Number",
        type: "text",
        required: true,
        placeholder: "e.g., Building B - Room 204",
      },
      {
        fieldId: "seed_dorm_issue",
        label: "Issue Description",
        type: "textarea",
        required: true,
        placeholder: "Describe the maintenance issue in detail.",
      },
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
    formFields: [
      {
        fieldId: "seed_lab_room",
        label: "Hall / Lab Code",
        type: "text",
        required: true,
        placeholder: "e.g., Lab 302 / Hall 1",
      },
      {
        fieldId: "seed_lab_issue",
        label: "Equipment Issue",
        type: "textarea",
        required: true,
        placeholder: "Specify the faulty equipment and problem.",
      },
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
    formFields: [
      {
        fieldId: "seed_it_category",
        label: "Support Issue Type",
        type: "select",
        required: true,
        options: ["Portal Password Reset", "Student Email Unlock", "eduroam Wi-Fi Access"],
      },
      {
        fieldId: "seed_it_details",
        label: "Issue Description",
        type: "textarea",
        required: true,
        placeholder: "Provide your university email or error details.",
      },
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
    formFields: [
      {
        fieldId: "seed_software_package",
        label: "Software Package",
        type: "select",
        required: true,
        options: ["MATLAB", "JetBrains Education", "Microsoft 365", "AutoCAD"],
      },
      {
        fieldId: "seed_software_email",
        label: "University Email for Activation",
        type: "text",
        required: true,
        placeholder: "student@uniportal.edu",
      },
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
    formFields: [
      {
        fieldId: "seed_finance_semester",
        label: "Academic Semester / Year",
        type: "text",
        required: true,
        placeholder: "e.g., Fall 2026",
      },
      {
        fieldId: "seed_finance_receipt",
        label: "Latest Payment Receipt (Optional)",
        type: "file",
        required: false,
        acceptedFileTypes: ["jpg", "jpeg", "png"],
      },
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
    formFields: [
      {
        fieldId: "seed_hoodie_size",
        label: "Size",
        type: "select",
        required: true,
        options: ["Small (S)", "Medium (M)", "Large (L)", "X-Large (XL)", "XX-Large (XXL)"],
      },
      {
        fieldId: "seed_hoodie_color",
        label: "Color Preference",
        type: "select",
        required: true,
        options: ["Navy Blue", "Heather Gray", "Cream"],
      },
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
    formFields: [
      {
        fieldId: "seed_labcoat_size",
        label: "Lab Coat Size",
        type: "select",
        required: true,
        options: ["Small (S)", "Medium (M)", "Large (L)", "X-Large (XL)"],
      },
    ],
  },
];

const seedServices = async () => {
  try {
    await connectDB();

    const existing = await Service.find({}, "title formFields").lean();
    const existingByTitle = new Map(
      existing.map((item) => [item.title.trim().toLowerCase(), item]),
    );

    const toInsert = INITIAL_SERVICES.filter(
      (item) => !existingByTitle.has(item.title.trim().toLowerCase()),
    );

    let backfilledCount = 0;
    for (const item of INITIAL_SERVICES) {
      const match = existingByTitle.get(item.title.trim().toLowerCase());
      if (match && (!Array.isArray(match.formFields) || match.formFields.length === 0)) {
        await Service.updateOne(
          { _id: match._id },
          { $set: { formFields: item.formFields } },
        );
        backfilledCount += 1;
      }
    }

    if (toInsert.length > 0) {
      await Service.insertMany(toInsert);
    }

    if (toInsert.length === 0 && backfilledCount === 0) {
      console.log("All initial university services already exist in database.");
      return;
    }

    console.log(
      `Seeded ${toInsert.length} new service(s) and updated ${backfilledCount} existing service(s) with default form fields.`,
    );
  } catch (error) {
    console.error("Services seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedServices();
