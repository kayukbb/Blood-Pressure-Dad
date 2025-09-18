
import { GoogleGenAI, Type } from "@google/genai";
import type { HealthRecord, ExtractedBpData } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const bpExtractionSchema = {
  type: Type.OBJECT,
  properties: {
    sys: { type: Type.NUMBER, description: "Systolic blood pressure value" },
    dia: { type: Type.NUMBER, description: "Diastolic blood pressure value" },
    pul: { type: Type.NUMBER, description: "Pulse rate value" },
    labels: {
      type: Type.OBJECT,
      properties: {
        sys: { type: Type.STRING, description: "Traditional Chinese label for Systolic (e.g., '收縮壓')" },
        dia: { type: Type.STRING, description: "Traditional Chinese label for Diastolic (e.g., '舒張壓')" },
        pul: { type: Type.STRING, description: "Traditional Chinese label for Pulse (e.g., '脈搏')" }
      },
      required: ['sys', 'dia', 'pul']
    }
  },
  required: ['sys', 'dia', 'pul', 'labels']
};


export const extractBpDataFromImage = async (base64Image: string, mimeType: string): Promise<ExtractedBpData> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Image,
            },
          },
          { text: '從這張血壓計的圖片中提取 SYS、DIA 和 PUL 的數值，並提供繁體中文的標籤。' },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: bpExtractionSchema,
      },
    });

    const jsonText = response.text.trim();
    const data = JSON.parse(jsonText);

    // Basic validation
    if (typeof data.sys !== 'number' || typeof data.dia !== 'number' || typeof data.pul !== 'number') {
      throw new Error("Invalid data types in AI response.");
    }
    
    return data;
  } catch (error) {
    console.error("Error extracting BP data from image:", error);
    throw new Error("無法從圖片中提取血壓數據，請確保圖片清晰可見。");
  }
};

export const getAiAdvice = async (history: HealthRecord[]): Promise<string> => {
  if (history.length === 0) {
    return "沒有足夠的數據來提供建議。請先添加一些記錄。";
  }

  const systemInstruction = `你是一位經驗豐富的心臟科醫生，根據患者自我報告的數據提供建議。數據包括血壓讀數（SYS/DIA mmHg，PUL/min）和服用降血壓藥的時間。請分析以下健康記錄的 JSON 數據。用繁體中文提供專業的分析和可行的建議。你的語氣應該是支持性的，但又是專業的。討論趨勢、潛在問題以及堅持服藥的重要性。不要提供診斷。建議他們就任何醫療決策諮詢真正的醫生。`;

  const userPrompt = `這是我的健康記錄，請提供分析與建議：\n\n${JSON.stringify(history, null, 2)}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: userPrompt,
      config: {
        systemInstruction: systemInstruction,
      }
    });
    return response.text;
  } catch (error) {
    console.error("Error getting AI advice:", error);
    throw new Error("獲取 AI 建議時發生錯誤，請稍後再試。");
  }
};
