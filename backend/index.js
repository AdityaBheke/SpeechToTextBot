import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from "@google/generative-ai";
import axios from 'axios';
import { GoogleGenAI } from '@google/genai';

// Load environment variables from .env if present
dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// Health check
app.get('/', (req, res) => {
	res.json({ status: 'ok', message: 'SpeechToTextBot backend is running' });
});

//Gemini AI instance
// async function listModels() {
//   const resp = await axios.get(
//     `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_AI_API_KEY}`
//   );
//   console.log("Models:", resp.data.models.map(m => m.name));
// }

// listModels().catch(console.error);
// console.log('API KEY', process.env.GEMINI_AI_API_KEY);
const geminiAI = new GoogleGenerativeAI(process.env.GEMINI_AI_API_KEY);

// Placeholder API route for future speech-to-text endpoint
app.post('/api/transcribe', async(req, res, next) => {
	const {message} = req.body;
    try {
        //get model instance
        const model = geminiAI.getGenerativeModel({model:'models/gemini-2.5-flash'});
        const response = await model.generateContent(message);
        const result = response.response.text();
        res.json({ success: true, reply: result || null });
    } catch (error) {
        next(error)
    }
});

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_AI_API_KEY,
});

app.get("/stream-response", async (req, res) => {
  const prompt = req.query.prompt || "Hello world";

  // SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*"); // <-- add CORS
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.flushHeaders(); // flush headers immediately

  // Handle client disconnects
  req.on("close", () => {
    // console.log("Client disconnected.");
    res.end();
  });

  try {
    const response = await ai.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    });

    for await (const chunk of response) {
      res.write(`data: ${chunk.text}\n\n`); // send each chunk
    }

    // Send final done signal
    res.write(`data: [DONE]\n\n`);
    res.end();
  } catch (err) {
    console.error("Streaming error:", err);
    res.write(`data: [ERROR] ${err.message}\n\n`);
    res.end();
  }
});


// 404 handler
app.use((req, res) => {
	res.status(404).json({ error: 'Not Found' });
});

// Error handler
app.use((err, req, res, next) => {
	console.error(err);
	res.status(500).json({ error: 'Internal Server Error' });
});

app.listen(PORT, () => {
	console.log(`Server listening on port ${PORT}`);
});
