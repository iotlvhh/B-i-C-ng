import { GoogleGenAI } from "@google/genai";
import { RestorationMode } from "../types";

const apiKey = process.env.API_KEY;
// Initialize the client.
// Note: In a real production app, you might want to handle key rotation or backend proxying.
const ai = new GoogleGenAI({ apiKey: apiKey || '' });

// Helper to clean base64 string
const cleanBase64 = (base64: string) => {
  return base64.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');
};

const PROMPTS: Record<RestorationMode, string> = {
  [RestorationMode.RESTORE]: "Restore this old photo. Fix scratches, tears, dust, and creases. Improve sharpness, facial details, and overall clarity while maintaining the original vintage aesthetic if it's black and white, or correcting colors if it's colored.",
  [RestorationMode.COLORIZE]: "Colorize this black and white photo. Use natural, realistic colors for skin tones, clothing, and background. Maintain high resolution and details.",
  [RestorationMode.DENOISE]: "Remove noise and grain from this photo. Sharpen details and improve image quality without making it look artificial.",
  [RestorationMode.CUSTOM]: "" // Will use user input
};

export const restoreImage = async (
  imageBase64: string,
  mimeType: string,
  mode: RestorationMode,
  customPrompt?: string
): Promise<string> => {
  if (!apiKey) {
    throw new Error("API Key is missing in environment variables.");
  }

  const modelName = 'gemini-2.5-flash-image'; 
  // 'gemini-2.5-flash-image' is efficient for general editing tasks. 
  // For higher fidelity, one might check if 'gemini-3-pro-image-preview' is available and keys are set up, 
  // but sticking to flash-image for general reliability per instructions without paid key enforcement flow here.

  const promptText = mode === RestorationMode.CUSTOM && customPrompt 
    ? customPrompt 
    : PROMPTS[mode];

  const fullPrompt = `${promptText} Return ONLY the processed image.`;

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: {
        parts: [
          {
            text: fullPrompt,
          },
          {
            inlineData: {
              mimeType: mimeType,
              data: cleanBase64(imageBase64),
            },
          },
        ],
      },
      // Config ensures we get an image back if supported, though for editing usually standard generateContent is used
      // and we parse the response for image parts.
    });

    // Extract image from response
    // The model might return text + image or just image. We scan parts.
    const candidates = response.candidates;
    if (!candidates || candidates.length === 0) {
      throw new Error("No candidates returned from Gemini.");
    }

    const parts = candidates[0].content.parts;
    let resultImageBase64 = '';

    for (const part of parts) {
      if (part.inlineData && part.inlineData.data) {
        resultImageBase64 = part.inlineData.data;
        break; // Found the image
      }
    }

    if (!resultImageBase64) {
      // Sometimes models might refuse and return text explaining why.
      const textPart = parts.find(p => p.text)?.text;
      if (textPart) {
        throw new Error(`Model returned text instead of image: ${textPart}`);
      }
      throw new Error("No image data found in the response.");
    }

    return `data:image/png;base64,${resultImageBase64}`;

  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "Failed to process image with Gemini.");
  }
};
