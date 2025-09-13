import express from "express";
import dotenv from "dotenv";
import connectdb from "./config/db.js";
import authRouter from "./routes/auth.route.js";
import userRouter from "./routes/user.route.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import getGeminiResponse from "./gemini.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 8000;

app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);

// Simple test route
app.get("/", async (req, res) => {
  try {
    const prompt = req.query.prompt;
    if (!prompt) return res.status(400).json({ error: "No prompt provided" });

    const data = await getGeminiResponse(prompt, "Diya", "User");
    res.json(data);
  } catch (err) {
    console.error("[/] ERROR:", err);
    res.status(500).json({ error: "Server error", details: String(err) });
  }
});

// Main Gemini route
// Main Gemini route with intent detection
app.post("/api/gemini", async (req, res) => {
  try {
    console.log("[/api/gemini] incoming body:", req.body);

    const { transcript, userName, assistantName } = req.body;
    if (!transcript) {
      return res.status(400).json({ error: "No transcript provided" });
    }

    // Call your existing Gemini LLM
    const llmResult = await getGeminiResponse(
      transcript,
      assistantName || "Diya",
      userName || "User"
    );

    if (!llmResult) {
      console.error("[/api/gemini] getGeminiResponse returned null");
      return res.status(500).json({ error: "LLM returned no response" });
    }

    let type = "text";          // default type
    let userInput = transcript; // default userInput

    const lower = transcript.toLowerCase();
    let response = "";
    // === Simple intent detection ===
    if (lower.includes("google") || lower.includes("search")) {
      type = "google_search";
    } else if (lower.includes("youtube")) {
      type = lower.includes("play") ? "youtube_play" : "youtube_search";
    } else if (lower.includes("wikipedia")) {
      type = "wikipedia_search";
    } else if (lower.includes("calculator")) {
      type = "calculator_open";
    } else if (lower.includes("instagram")) {
      type = "instagram_open";
    } else if (lower.includes("facebook")) {
      type = "facebook_open";
    } else if (lower.includes("weather")) {
      type = "weather_show";
    } else if (lower.includes("time")) {
      type = "get_time";
    } else if (lower.includes("date")) {
      type = "get_date";
    }
    if (type === "youtube_search") {
    res.json({ response: "https://www.youtube.com", type, userInput });
}
    if (type === "text") {
  response = "I can answer that...";
}

return res.json({ response, type, userInput: transcript });
    // Return structured data for frontend
    const responseData = {
      response: llmResult.response || "Here’s what I found:", 
      type,
      userInput
    };

    console.log("[/api/gemini] responseData:", responseData);
    return res.json(responseData);

  } catch (err) {
    console.error("[/api/gemini] ERROR:", err && (err.stack || err.message || err));
    return res
      .status(500)
      .json({ error: "Server error", details: String(err && (err.stack || err.message)) });
  }
});

const startServer = async () => {
  try {
    await connectdb();
    app.listen(port, () => {
      console.log(`✅ Server running on port ${port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
