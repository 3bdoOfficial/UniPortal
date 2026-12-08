import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import { CLIENT_URL, NODE_ENV } from "./config/env.js";
import notFound from "./middlewares/notFound.middleware.js";
import errorHandler from "./middlewares/error.middleware.js";

import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import reviewRoutes from "./routes/reviews.routes.js";
import requestRoutes from "./routes/request.routes.js";
import serviceRoutes from "./routes/service.routes.js";
import announcementRoutes from "./routes/announcement.routes.js";
import { uploadDir } from "./middlewares/upload.middleware.js";

const app = express();

app.use(helmet());

app.use(cors({
  origin: [CLIENT_URL, "http://localhost:3000", "http://localhost:5173"],
}));

app.use(express.json());

// إتاحة ملفات الصور المرفوعة للعرض من الواجهة الأمامية
app.use(
  "/uploads",
  express.static(uploadDir, {
    setHeaders: (res) => {
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  }),
);

// أثناء التطوير طباعة سجل الطلبات في الـ Terminal
if (NODE_ENV === "development") {
  app.use(morgan("dev"));
}

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Server is healthy and connected",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/announcements", announcementRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;