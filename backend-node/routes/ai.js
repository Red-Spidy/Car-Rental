const express = require('express');
const { GoogleGenAI } = require('@google/genai');

const router = express.Router();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

router.post('/chat/', async (req, res) => {
  const { message, history } = req.body;
  if (!message) return res.status(400).json({ detail: 'No message provided.' });

  if (!GEMINI_API_KEY || GEMINI_API_KEY === 'your_google_gemini_api_key_here') {
    // Dynamic Fallback mode just like Django parity
    const msg = message.toLowerCase();
    let response = "I'm currently running in fallback mode on our new MERN stack because no API key was provided. I can still help you! Check out the `/profile` or `/admin` routes.";
    
    if (msg.includes('node') || msg.includes('mongo')) {
      response = "I see you're testing my new Node.js & MongoDB architecture! The database is running smoothly in-memory without any setup required.";
    }

    return res.json({ response });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    const formattedHistory = (history || []).map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }));
    formattedHistory.push({ role: 'user', parts: [{ text: message }] });

    // Assuming gemini-2.5-flash as default new fast model usage
    const result = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: formattedHistory,
      config: {
        systemInstruction: "You are the AI assistant for SwiftRentals running on a robust Node.js and MongoDB backend. Help users rent cars, guide owners on adding cars, and troubleshoot API navigation issues."
      }
    });

    res.json({ response: result.text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ detail: 'AI integration error on the new Node stack.' });
  }
});

module.exports = router;
