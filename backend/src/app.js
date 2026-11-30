import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import { CLIENT_URL, NODE_ENV } from "./config/env.js";
import notFound from "./middlewares/notFound.middleware.js";
import errorHandler from "./middlewares/error.middleware.js";
import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import requestRoutes from "./routes/request.routes.js";
import { uploadDir } from "./middlewares/upload.middleware.js";
const app = express();

// 1. ترويسات الحماية الأمنية
app.use(helmet());

// 2. السماح للواجهة الأمامية (سواء على المنفذ 3000 أو 5173) بالتخاطب مع السيرفر
app.use(
  cors({
    origin: [CLIENT_URL, "http://localhost:3000", "http://localhost:5173"],
  }),
);

// 3. تحليل JSON Body القادم في الطلبات ووضعه في req.body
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

// 4. طباعة سجل الطلبات في الـ Terminal أثناء التطوير
if (NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// 5. فحص حالة السيرفر (Health Check)
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Server is healthy and connected" });
});

// 6. مسارات المصادقة والمستخدمين والطلبات
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/requests", requestRoutes);

// 7. التقاط المسارات غير الموجودة (404) ومعالج الأخطاء المركزي
app.use(notFound);
app.use(errorHandler);

export default app;
