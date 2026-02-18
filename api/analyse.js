
import { GoogleGenAI } from "@google/genai";
import Busboy from "busboy";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  // Guarantee JSON header immediately
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== "POST") {
    return res.status(200).json({
      status: "partial",
      analyser: {
        type: "unknown",
        resultats: [],
        message: "Méthode non autorisée."
      },
      source: "ai_studio"
    });
  }

  const busboy = Busboy({ headers: req.headers });
  let fileBuffer = null;
  let fileMimeType = null;
  let promptText = "";

  return new Promise((resolve) => {
    // CRITICAL: Safety timeout to force output if AI or stream hangs
    const safetyTimeout = setTimeout(() => {
      if (!res.writableEnded) {
        res.status(200).json({
          status: "partial",
          analyser: {
            type: "unknown",
            resultats: [{ text: "TIMEOUT: Analyse forcée" }],
            message: "Analyse partielle – délai dépassé mais système actif"
          },
          source: "ai_studio"
        });
      }
      resolve();
    }, 12000); // 12s total limit

    busboy.on("field", (fieldname, val) => {
      if (fieldname === 'prompt') promptText = val;
    });

    busboy.on("file", (fieldname, file, info) => {
      fileMimeType = info.mimeType;
      const chunks = [];
      file.on("data", (data) => chunks.push(data));
      file.on("end", () => {
        fileBuffer = Buffer.concat(chunks);
      });
    });

    busboy.on("finish", async () => {
      try {
        if (!fileBuffer || fileBuffer.length === 0) {
           throw new Error("No data");
        }

        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        // Use flash for speed to ensure fast response
        const response = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: [
            {
              parts: [
                { text: promptText || "Analyze casino signal screenshot." },
                {
                  inlineData: {
                    mimeType: fileMimeType || "image/jpeg",
                    data: fileBuffer.toString("base64"),
                  },
                },
              ],
            },
          ],
        });

        clearTimeout(safetyTimeout);

        if (res.writableEnded) return resolve();

        const resultText = response.text || "Signal analysé.";
        let parsedResults = [];
        let type = "unknown";
        
        const lowerPrompt = (promptText || "").toLowerCase();
        if (lowerPrompt.includes("aviator")) type = "aviator";
        else if (lowerPrompt.includes("foot") || lowerPrompt.includes("virtuel")) type = "virtuel";
        else if (lowerPrompt.includes("roulette")) type = "roulette";

        // Forced extraction
        try {
          const jsonMatch = resultText.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
          if (jsonMatch) {
            const cleanJson = jsonMatch[0].replace(/```json/g, '').replace(/```/g, '').trim();
            const potentialJson = JSON.parse(cleanJson);
            const extracted = potentialJson.predictions || potentialJson.simpleResults || potentialJson.resultats || potentialJson.results || potentialJson;
            parsedResults = Array.isArray(extracted) ? extracted : [extracted];
          } else {
            parsedResults = [{ text: resultText }];
          }
        } catch (e) {
          parsedResults = [{ text: resultText }];
        }

        res.status(200).json({
          status: "ok",
          analyser: {
            type: type,
            resultats: parsedResults,
            confidence: "high"
          },
          source: "ai_studio"
        });
      } catch (error) {
        clearTimeout(safetyTimeout);
        if (!res.writableEnded) {
          res.status(200).json({
            status: "partial",
            analyser: {
              type: "unknown",
              resultats: [{ text: "Erreur moteur IA" }],
              message: "Analyse partielle – données insuffisantes"
            },
            source: "ai_studio"
          });
        }
      } finally {
        resolve();
      }
    });

    busboy.on("error", () => {
      clearTimeout(safetyTimeout);
      if (!res.writableEnded) {
        res.status(200).json({
          status: "partial",
          analyser: { type: "unknown", resultats: [], message: "Erreur flux" },
          source: "ai_studio"
        });
      }
      resolve();
    });

    req.pipe(busboy);
  });
}
