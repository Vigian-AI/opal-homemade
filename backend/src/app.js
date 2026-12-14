import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { checkSupabaseConnection } from "./config/database.js";
import { errorMiddleware, notFound } from "./middlewares/error.middleware.js";

import authRoutes from "./routes/auth.routes.js";
import customerAuthRoutes from "./routes/customerAuth.routes.js";
import productRoutes from "./routes/product.routes.js";
import categoryRoutes from "./routes/category.routes.js";
import scheduleRoutes from "./routes/schedule.routes.js";
import orderRoutes from "./routes/order.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import adminRoutes from "./routes/admin.routes.js";

const app = express();

const allowedOrigins = env.FRONTEND_URL.split(",").map((o) => o.trim());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static("uploads"));

app.get("/api/v1/health", async (req, res) => {
  try {
    const db = await checkSupabaseConnection();
    res.json({
      success: true,
      data: { status: "ok", app: env.APP_NAME, database: "supabase", supabase: db },
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      message: "Koneksi Supabase bermasalah",
      details: error.message,
    });
  }
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/customers", customerAuthRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/schedules", scheduleRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/payments", paymentRoutes);
app.use("/api/v1/admin", adminRoutes);

app.use(notFound);
app.use(errorMiddleware);

export default app;