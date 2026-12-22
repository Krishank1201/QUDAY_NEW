import type { Language, Product } from '../types';

export const generateProductPDF = async (product: Product, lang: Language) => {
  const { generateProductPDF: generate } = await import('./pdfGenerator');
  generate(product, lang);
};
