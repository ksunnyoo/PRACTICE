import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { rawPropulsionData, sensorsMeta } from "./src/data/propulsionDataset";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Lazy initialization of Gemini SDK
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
      throw new Error("GEMINI_API_KEY is not configured. Please add your key in the Settings > Secrets panel of AI Studio.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// -------------------------------------------------------------
// API Endpoints
// -------------------------------------------------------------

// 1. Fetch static/raw commissioning dataset
app.get("/api/dataset", (req, res) => {
  res.json({
    data: rawPropulsionData,
    meta: sensorsMeta
  });
});

// 2. Explainable AI (XAI) Anomaly Analysis endpoint using Gemini
app.post("/api/gemini/analyze", async (req, res) => {
  try {
    const client = getGeminiClient();
    const { record } = req.body;

    if (!record) {
      return res.status(400).json({ error: "No sensor record provided for analysis." });
    }

    const systemPrompt = `You are the core AI Diagnosis Engine of AI STUDIO (an advanced commissioning anomaly detection platform for Naval Propulsion Gas Turbines / Diesel Engines).
You are analyzing a 18-parameter physical telemetry record.
Classify the status as GOOD, WARNING, or CRITICAL based on physical thresholds, engineering rules, and decay states:
- GOOD: Decay state coefficients (kMc, kMt) are close to 1.0 (>= 0.99). Temperatures and pressures are in normal ranges for the given Lever Position (lp) and speed (v).
- WARNING: Early signs of degradation. kMc or kMt are between 0.96 and 0.98. Or minor thermal stress (T48 between 650C and 850C). Or physical mismatch (e.g. fuel flow mf is high but speed v remains low).
- CRITICAL: Severe failure/degradation. kMc < 0.96, or kMt < 0.97. High temperatures (T48 exceeds 900C), HP exit pressure (P48) is abnormally low or high, or fuel flow (mf) is extremely high while RPMs are low.

Identify the contribution percentages of the key sensors contributing to this state (the sum of contributions can be any value, but provide 3-5 major sensors with positive/negative impact).
Return a JSON object conforming strictly to the required schema. Ensure Korean language is used for user-facing descriptions (message, cause, recommendations).`;

    const userPrompt = `Analyze this telemetry record:
${JSON.stringify(record, null, 2)}

Provide:
1. Status classification (GOOD, WARNING, or CRITICAL)
2. A direct message summarizing the diagnosis in Korean
3. An XAI explanation (cause) describing WHICH sensors triggered it and why, in Korean
4. List of key metrics that violated physical limits
5. Feature contributions (sensor name and percentage contribution as number) for visualization
6. Custom recommendations in Korean for the field engineers.`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            severity: { type: Type.STRING, description: "GOOD, WARNING, or CRITICAL" },
            message: { type: Type.STRING, description: "Brief diagnostic message in Korean" },
            cause: { type: Type.STRING, description: "Detailed physical/logical explanation of the anomaly in Korean (XAI)" },
            metrics: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of violating key metric names and their values"
            },
            sensorImpacts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sensor: { type: Type.STRING, description: "Sensor key (e.g., T48, kMc, mf, lp)" },
                  contribution: { type: Type.INTEGER, description: "Contribution value out of 100" }
                },
                required: ["sensor", "contribution"]
              }
            },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Recommended calibration or maintenance actions in Korean"
            }
          },
          required: ["severity", "message", "cause", "metrics", "sensorImpacts", "recommendations"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    res.json(result);
  } catch (error: any) {
    console.error("Analysis Error:", error);
    res.status(500).json({ error: error.message || "AI Analysis failed" });
  }
});

// 3. AI Assistant Chat Endpoint
app.post("/api/gemini/chat", async (req, res) => {
  try {
    const client = getGeminiClient();
    const { messages } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Invalid messages format." });
    }

    const systemInstruction = `You are the expert Marine Propulsion AI Assistant on the AI STUDIO platform, specialising in Diesel Engine and Gas Turbine Commissioning (Naval vessel Frigate propulsion).
You help field engineers analyze sensor logs, explain complex thermal-aerodynamic behaviors, and suggest sensor calibration steps.

Your answers must follow these Domain Knowledge Rules:
- Engine parameters:
  * lp: Lever Position (1 to 9)
  * v: Ship speed (3 to 27 knots)
  * GTT: Gas Turbine Torque (kN m)
  * GTn: Gas Turbine RPM (ideal operational range)
  * T48: HP Turbine Exit Temperature (Crucial for hot-section health; safe limit < 900C)
  * kMc: Compressor decay state coefficient (1.0 = brand new, <0.95 = severely degraded)
  * kMt: Turbine decay state coefficient (1.0 = brand new, <0.975 = severely degraded)
- Warning & Critical states:
  * GOOD: kMc >= 0.98, kMt >= 0.98. T48 is proportional to fuel flow and within normal design curve.
  * WARNING: kMc < 0.98 or kMt < 0.98. Minor exhaust gas temperature (T48) deviation.
  * CRITICAL: kMc < 0.96 or kMt < 0.97. T48 exceeds 950C or pressure ratios do not match throttle positions (compressor surge or combustion failure).
- Explain physical rulesets, e.g., "RPM drops but turbocharger/compressor pressure rises" indicates a physical blockage or compressor stall.
- Be friendly, professional, precise, and respond in Korean. Provide explanatory calculations or insights from thermodynamics if relevant to explain the AI's conclusions (XAI).`;

    // Map messages array to Gemini contents format
    const contents = messages.map((m: any) => ({
      role: m.sender === "user" ? "user" : "model",
      parts: [{ text: m.text }]
    }));

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction,
        temperature: 0.7
      }
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Chat Error:", error);
    res.status(500).json({ error: error.message || "AI Chat failed" });
  }
});

// 4. Commissioning Report Summary Draft Endpoint
app.post("/api/gemini/report", async (req, res) => {
  try {
    const client = getGeminiClient();
    const { sessionStats, alertCount, totalRecords } = req.body;

    const userPrompt = `Generate a professional commissioning final report for the Naval Gas Turbine (ST40M / Tyne) propulsion setup.
Session summary details:
- Total records evaluated: ${totalRecords}
- Severe/Warning Anomaly Alerts triggered: ${alertCount}
- Average Compressor Coefficient: ${sessionStats.avgKmc?.toFixed(4) || "0.952"}
- Average Turbine Coefficient: ${sessionStats.avgKmt?.toFixed(4) || "0.977"}
- Peak Operating Temperature (T48): ${sessionStats.maxT48?.toFixed(1) || "1115.8"} °C
- Max Fuel Flow: ${sessionStats.maxMf?.toFixed(3) || "1.832"} kg/s

Draft a beautifully structured commissioning executive report in Markdown format and Korean language. Include:
1. Executive Summary (시운전 종합 개요)
2. Core Performance & Degradation Evaluation (핵심 성능 및 열화도 평가)
3. Anomaly Analysis & XAI Explanations (이상 징후 진단 및 원인 분석)
4. Calibration & Engineering Recommendations (장비 보정 및 현장 엔지니어 권고사항)
Make it technical, professional, and directly actionable. Do not output anything other than the markdown text.`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        temperature: 0.3
      }
    });

    res.json({ report: response.text });
  } catch (error: any) {
    console.error("Report Generation Error:", error);
    res.status(500).json({ error: error.message || "Failed to generate report" });
  }
});

// Vite server connection in development or static serve in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
