
import { GoogleGenAI } from "@google/genai";
import { ExpansionDirection, ExpansionScale } from "../types";

const model = 'gemini-2.5-flash-image';

export const performOutpaint = async (
  base64Image: string,
  direction: ExpansionDirection,
  scale: ExpansionScale,
  lockAspectRatio: boolean
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

  // Extract base64 content only (strip data:image/png;base64,)
  const imageData = base64Image.split(',')[1];
  const mimeType = base64Image.split(';')[0].split(':')[1];

  let prompt = `Perform a generative expansion (outpainting) on this image. 
  Preserve the original content in the center exactly without any alterations. 
  Expand the canvas towards `;

  if (lockAspectRatio) {
    prompt += `all sides proportionally to maintain the original aspect ratio but at ${scale}x the size. `;
  } else {
    const directionText = direction === 'all' 
      ? "all directions (top, bottom, left, and right)" 
      : `the ${direction} side`;
    prompt += `${directionText} by a factor of ${scale}. `;
  }

  prompt += `The new areas must be filled with content that seamlessly blends with the existing scene, matching lighting, texture, and style. 
  Ensure no distortion occurs to the original subject matter.`;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            inlineData: {
              data: imageData,
              mimeType: mimeType,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1" 
        }
      }
    });

    const candidates = response.candidates;
    if (!candidates || candidates.length === 0) {
      throw new Error("No image generated.");
    }

    for (const part of candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    throw new Error("API response did not contain image data.");
  } catch (error) {
    console.error("Gemini Outpaint Error:", error);
    throw error;
  }
};

export const performEdit = async (
  base64Image: string,
  instruction: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

  const imageData = base64Image.split(',')[1];
  const mimeType = base64Image.split(';')[0].split(':')[1];

  const prompt = `Edit this image based on the following instruction: "${instruction}". 
  Ensure the changes are natural, high quality, and respect the original style and lighting of the image.`;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            inlineData: {
              data: imageData,
              mimeType: mimeType,
            },
          },
          { text: prompt },
        ],
      },
    });

    const candidates = response.candidates;
    if (!candidates || candidates.length === 0) {
      throw new Error("No image generated.");
    }

    for (const part of candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    throw new Error("API response did not contain image data.");
  } catch (error) {
    console.error("Gemini Edit Error:", error);
    throw error;
  }
};
