import { GoogleGenAI, GenerateContentResponse, Modality } from "@google/genai";

interface GeneratedImage {
  imageData: string;
  mimeType: string;
}

const getAiClient = () => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

const handleApiError = (error: unknown, context: string): never => {
    console.error(`Error calling Gemini API for ${context}:`, error);
    if (error instanceof Error) {
        const errorMessage = error.message.toLowerCase();
        // Check for rate limit/quota errors
        if (errorMessage.includes('resource_exhausted') || errorMessage.includes('429')) {
            throw new Error('RATE_LIMIT_EXCEEDED');
        }
        throw new Error(`Failed to ${context} from Gemini API. ${error.message}`);
    }
    throw new Error(`An unknown error occurred during ${context}.`);
};

/**
 * Generates an image based on a text prompt using the Gemini API.
 * @param prompt The text description of the image to generate.
 * @returns A promise that resolves to an object containing the base64 encoded image data and its MIME type.
 */
export const generateImage = async (prompt: string): Promise<GeneratedImage> => {
  const ai = getAiClient();

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    if (response.promptFeedback?.blockReason) {
      throw new Error(`Request was blocked due to safety concerns. Reason: ${response.promptFeedback.blockReason}`);
    }

    const part = response.candidates?.[0]?.content?.parts?.[0];

    if (part?.inlineData?.data && part.inlineData.mimeType) {
      return {
        imageData: part.inlineData.data,
        mimeType: part.inlineData.mimeType,
      };
    }
    
    const finishReason = response.candidates?.[0]?.finishReason;
    if (finishReason && finishReason !== 'STOP') {
      throw new Error(`Image generation stopped prematurely. Reason: ${finishReason}`);
    }

    throw new Error("No image data was found in the API response.");

  } catch (error) {
    handleApiError(error, "generate image");
  }
};

/**
 * Edits an existing image based on a text prompt.
 * @param prompt The text description of the edits.
 * @param imageData The base64 encoded string of the image to edit.
 * @param mimeType The MIME type of the image.
 * @returns A promise resolving to the edited image data.
 */
export const editImage = async (prompt: string, imageData: string, mimeType: string): Promise<GeneratedImage> => {
  const ai = getAiClient();

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { data: imageData, mimeType: mimeType } },
          { text: prompt },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    if (response.promptFeedback?.blockReason) {
      throw new Error(`Request was blocked. Reason: ${response.promptFeedback.blockReason}`);
    }

    const part = response.candidates?.[0]?.content?.parts?.[0];
    if (part?.inlineData?.data && part.inlineData.mimeType) {
      return {
        imageData: part.inlineData.data,
        mimeType: part.inlineData.mimeType,
      };
    }
    throw new Error("No edited image data found in response.");
  } catch (error) {
    handleApiError(error, "edit image");
  }
};

/**
 * Generates a product description from an image.
 * @param imageData The base64 encoded string of the product image.
 * @param mimeType The MIME type of the image.
 * @returns A promise resolving to the text description.
 */
export const describeProduct = async (imageData: string, mimeType: string): Promise<string> => {
  const ai = getAiClient();
  const model = 'gemini-2.5-flash';

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          { inlineData: { data: imageData, mimeType: mimeType } },
          { text: "اكتب وصفًا تسويقيًا جذابًا لهذا المنتج لمتجر إلكتروني. ركز على الميزات والفوائد الرئيسية." },
        ],
      },
    });

    if (response.promptFeedback?.blockReason) {
      throw new Error(`Request was blocked. Reason: ${response.promptFeedback.blockReason}`);
    }

    return response.text;
  } catch (error) {
    handleApiError(error, "describe product");
  }
};
