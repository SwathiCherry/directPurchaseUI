import type { AIInvoiceExtractionService } from '../../types/ai';
import { MockAIInvoiceExtractionService } from './MockAIInvoiceExtractionService';

// Provider-agnostic service accessor. Swap the implementation here to plug in
// Azure AI Document Intelligence, Google Document AI, Amazon Textract, etc.
// without changing any UI components.

let current: AIInvoiceExtractionService = new MockAIInvoiceExtractionService();

export function getAIInvoiceExtractionService(): AIInvoiceExtractionService {
  return current;
}

export function setAIInvoiceExtractionService(service: AIInvoiceExtractionService): void {
  current = service;
}
