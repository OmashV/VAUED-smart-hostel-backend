import express from "express";
import cors from "cors";
import env from "./config/env.js";
import notFound from "./middlewares/notFound.js";
import errorHandler from "./middlewares/errorHandler.js";

import analyticsRoutes from "./modules/analytics/analytics.routes.js";
import ownerRoutes from "./modules/owner/owner.routes.js";
import wardenRoutes from "./modules/warden/warden.routes.js";
import securityRoutes from "./modules/security/security.routes.js";
import studentRoutes from "./modules/student/student.routes.js";
import chatbotRoutes from "./modules/chatbot/chatbot.routes.js";

const app = express();

app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Smart Hostel backend is running",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "API is healthy",
  });
});

app.use("/api/analytics", analyticsRoutes);
app.use("/api/owner", ownerRoutes);
app.use("/api/warden", wardenRoutes);
app.use("/api/security", securityRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/chatbot", chatbotRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
