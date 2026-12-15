import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

function toNewAlphabet(text) {
  return text
    .replace(/G['‘’`ʻ]/g, 'Ğ').replace(/g['‘’`ʻ]/g, 'ğ')
    .replace(/O['‘’`ʻ]/g, 'Ö').replace(/o['‘’`ʻ]/g, 'ö')
    .replace(/SH/g, 'Ş').replace(/Sh/g, 'Ş').replace(/sh/g, 'ş')
    .replace(/CH/g, 'Ç').replace(/Ch/g, 'Ç').replace(/ch/g, 'ç');
}

app.post('/chat', async (req, res) => {
  try {
    const { message } = req.body;
    const isImageReq = /(rasm|rasim|surat|süret|chiz|çiz|yarat)/i.test(message);

    if (isImageReq) {
      let promptText = message;
      try {
        const promptRes = await ai.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents: `Translate this image request into a detailed English image generation prompt (return ONLY the English prompt, nothing else): "${message}"`
        });
        if (promptRes.text) promptText = promptRes.text.trim();
      } catch (e) {}

      const engPrompt = encodeURIComponent(promptText);
      const seed = Math.floor(Math.random() * 100000);
      const baseHost = "https://image." + "pollinations.ai/prompt/";
      const imageUrl = baseHost + engPrompt + "?width=1024&height=1024&nologo=true&seed=" + seed;
      return res.json({
        reply: toNewAlphabet("Mana, siz sörağan rasm tayyor! Uni yuklab olişingiz yoki Kutubxonadan topişingiz mumkin."),
        generatedImage: imageUrl
      });
    }

    const now = new Date();
    const uzDate = now.toLocaleDateString('uz-UZ', {
      timeZone: 'Asia/Tashkent',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long'
    });
    const uzTime = now.toLocaleTimeString('uz-UZ', {
      timeZone: 'Asia/Tashkent',
      hour: '2-digit',
      minute: '2-digit'
    });

    const sysPrompt = `Sen Uzbek AI yordamçisan. Har doim faqat sof özbek tilida va yangi alifbo harflari bilan javob ber: "G‘ g‘" örniga "Ğ ğ", "O‘ o‘" örniga "Ö ö", "Sh sh" örniga "Ş ş", "Ch ch" örniga "Ç ç" harflarini işlat (masalan: Özbekiston, Ğalaba, Şahar, Çiroyli). Heç qaçon rusça söz işlatma. Hozir Toşkent vaqti bilan sana: ${uzDate}, soat: ${uzTime}.`;

    let replyText = "";
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: message,
        config: { systemInstruction: sysPrompt }
      });
      replyText = response.text || "";
    } catch (err) {
      const fallback = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: message,
        config: { systemInstruction: sysPrompt }
      });
      replyText = fallback.text || "";
    }

    res.json({ reply: toNewAlphabet(replyText) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


const PORT = process.env.PORT || 1000;
app.listen(PORT, () => console.log('Server ulandi: ' + PORT));
