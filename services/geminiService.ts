import { GoogleGenAI } from "@google/genai";

export const askQuantumAssistant = async (prompt: string) => {
  try {
    const apiKey = (process.env.GEMINI_API_KEY || (process.env as any).API_KEY || "").trim();
    if (!apiKey) {
      return "The Quantum AI Consultant requires a valid API key (GEMINI_API_KEY). Please configure it in your environment to enable real-time AI responses.";
    }

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: `You are the Qu‑Day Quantum Assistant. Qu‑Day is a German company based in Jena (founded 2025) specializing in quantum technology.
        Our key products are:
        - RAMQ (BBM92 protocol, ultra-secure communication).
        - HD Entangled Photon Pair Sources (high fidelity >97%, compact).
        - Polarization Analyzing Module (PAM).
        - Qu‑Day Software Suite.
        
        Answer questions professionally, technically accurate but accessible. Focus on secure communications and quantum entanglement.`,
        temperature: 0.7,
      },
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "I'm sorry, I'm having trouble connecting to my quantum core right now. Please try again in a moment.";
  }
};