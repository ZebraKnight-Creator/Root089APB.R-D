/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";
import { FormSchema, FieldType } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SYSTEM_PROMPT = `You are an expert UI/UX designer and frontend architect. 
Your task is to transform a user's natural language request into a highly functional, beautiful, and logical Form Schema JSON.

Rules:
1. Infer the best fields for the user's intent.
2. Generate smart placeholders and descriptions.
3. Choose a theme that matches the mood:
   - 'clean': Minimal, light, professional.
   - 'glass': Modern, blurred, sophisticated.
   - 'technical': Precise, monospace elements, grid-like.
   - 'organic': Warm, serif, rounded.
   - 'brutal': Bold, high contrast, neon accents.
4. Support these field types: text, email, textarea, number, select, radio, checkbox, switch, slider, date, rating, file.
5. For 'select' and 'radio', provide high-quality 'options'.
6. Add validation patterns if logical (e.g., zip code, phone number).
7. Ensure IDs are unique and URL-friendly.

The output MUST be a valid JSON object matching the FormSchema interface.`;

const SCHEMA_DEFINITION = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    title: { type: Type.STRING },
    description: { type: Type.STRING },
    submitButtonText: { type: Type.STRING },
    successMessage: { type: Type.STRING },
    theme: {
      type: Type.OBJECT,
      properties: {
        primaryColor: { type: Type.STRING },
        fontFamily: { type: Type.STRING, enum: ['sans', 'mono', 'serif'] },
        borderRadius: { type: Type.STRING, enum: ['none', 'sm', 'md', 'lg', 'full'] },
        background: { type: Type.STRING, enum: ['clean', 'glass', 'technical', 'organic', 'brutal'] },
      },
      required: ['primaryColor', 'fontFamily', 'borderRadius', 'background']
    },
    fields: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          type: { type: Type.STRING },
          label: { type: Type.STRING },
          placeholder: { type: Type.STRING },
          description: { type: Type.STRING },
          required: { type: Type.BOOLEAN },
          options: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                value: { type: Type.STRING }
              },
              required: ['label', 'value']
            }
          },
          min: { type: Type.NUMBER },
          max: { type: Type.NUMBER },
          step: { type: Type.NUMBER },
          defaultValue: { type: Type.STRING }
        },
        required: ['id', 'type', 'label', 'required']
      }
    }
  },
  required: ['id', 'title', 'fields', 'theme', 'submitButtonText', 'successMessage']
};

export async function generateFormSchema(prompt: string): Promise<FormSchema> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseSchema: SCHEMA_DEFINITION,
      },
    });

    if (!response.text) {
      throw new Error("No response from AI");
    }

    return JSON.parse(response.text) as FormSchema;
  } catch (error) {
    console.error("Error generating form:", error);
    throw error;
  }
}
