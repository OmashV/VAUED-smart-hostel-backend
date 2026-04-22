import rateLimit from "express-rate-limit";

export const chatbotRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many chatbot requests. Please try again later.",
  },
});
