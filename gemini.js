import axios from "axios";
import dotenv from "dotenv";

dotenv.config(); // Load .env variables

const getGeminiResponse = async (command, assistantName, userName) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error("Gemini API key is missing. Check your .env file.");
    }

    const apiUrl =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

    const prompt = `You are a virtual assistant named ${assistantName} created by ${userName}.
You are not Google. You will now behave like a voice-enabled assistant.

Your task is to understand the user's natural language input and respond with a JSON object like this:

{
  "type": "general" | "google_search" | "youtube_search" | "youtube_play" | "get_time" | "get_date" | "get_day" | "get_month" | "calculator_open" | "instagram_open" | "facebook_open" | "weather-show",
  "userInput": "<original user input>",
  "response": "<short spoken response>"
}

Important:
- Only return the JSON object, nothing else.
- Do NOT wrap it in markdown fences (no \`\`\`json).
- "userInput" should be the cleaned-up version of what the user said.
- "response" should be short and friendly.

Now, user input: ${command}`;

    const result = await axios.post(
      apiUrl,
      {
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
      },
      {
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
      }
    );

    // Extract model text safely
    const modelText =
      result.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!modelText) {
      throw new Error("No response from Gemini API");
    }

    // Ensure it’s valid JSON (strip markdown if Gemini adds it)
    const cleanText = modelText
      .replace(/^```json\s*/, "")
      .replace(/^```\s*/, "")
      .replace(/```$/, "")
      .trim();

    let parsed;
    try {
      parsed = JSON.parse(cleanText);
    } catch (err) {
      console.error("[getGeminiResponse] JSON parse error:", err);
      return {
        response: `I heard: "${command}". (Could not parse assistant output.)`,
        type: "general",
        userInput: command,
      };
    }

    return parsed;
  } catch (error) {
    console.error("[getGeminiResponse] error:", error);
    return {
      response: "Sorry, something went wrong while contacting Gemini.",
      type: "general",
      userInput: command,
    };
  }
};

export default getGeminiResponse;
