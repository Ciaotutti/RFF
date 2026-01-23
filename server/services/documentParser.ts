import OpenAI from "openai";
import { DocumentType } from "@shared/schema";
import * as fs from "fs";
import * as path from "path";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export interface ExtractedDocumentData {
  expiryDate?: string;
  issueDate?: string;
  extractedBusinessName?: string;
  coverageAmount?: string;
  insurerName?: string;
  policyNumber?: string;
  insuredPartyName?: string;
  certificateNumber?: string;
  issuingAuthority?: string;
  hygieneRating?: string;
  engineerName?: string;
}

const documentPrompts: Record<DocumentType, string> = {
  insurance: `Analyze this insurance document and extract:
- Expiry date (format: YYYY-MM-DD)
- Issue/start date (format: YYYY-MM-DD)
- Coverage amount (e.g., "£5,000,000")
- Insurer/insurance company name
- Policy number
- Insured party name (the business or person covered)`,
  
  food_hygiene_certificate: `Analyze this food hygiene certificate and extract:
- Expiry date if shown (format: YYYY-MM-DD)
- Issue date (format: YYYY-MM-DD)
- Certificate number
- Issuing authority/organization
- Person's name on the certificate`,
  
  haccp: `Analyze this HACCP document and extract:
- Expiry date if shown (format: YYYY-MM-DD)
- Issue/review date (format: YYYY-MM-DD)
- Business name
- Issuing/certifying authority`,
  
  risk_assessment: `Analyze this risk assessment document and extract:
- Review/expiry date if shown (format: YYYY-MM-DD)
- Issue/creation date (format: YYYY-MM-DD)
- Business name
- Assessor name or company`,
  
  fire_risk_assessment: `Analyze this fire risk assessment and extract:
- Expiry/review date if shown (format: YYYY-MM-DD)
- Issue date (format: YYYY-MM-DD)
- Business name
- Assessor/issuing authority`,
  
  food_business_registration: `Analyze this food business registration and extract:
- Expiry date if shown (format: YYYY-MM-DD)
- Registration date (format: YYYY-MM-DD)
- Business name
- Registration number
- Issuing local authority`,
  
  food_hygiene_rating: `Analyze this food hygiene rating certificate and extract:
- Expiry date if shown (format: YYYY-MM-DD)
- Inspection/issue date (format: YYYY-MM-DD)
- Business name
- Hygiene rating (number 0-5)
- Issuing local authority`,
  
  gas_safety_certificate: `Analyze this gas safety certificate and extract:
- Expiry date (format: YYYY-MM-DD)
- Issue date (format: YYYY-MM-DD)
- Business/customer name
- Certificate number
- Engineer name
- Issuing organization (e.g., Gas Safe)`,
  
  pat_certificate: `Analyze this PAT (Portable Appliance Testing) certificate and extract:
- Expiry/next test date (format: YYYY-MM-DD)
- Test date (format: YYYY-MM-DD)
- Business name
- Certificate number
- Tester name or company`,
};

function getFileExtension(filePath: string): string {
  return path.extname(filePath).toLowerCase();
}

function getMimeType(filePath: string): string {
  const ext = getFileExtension(filePath);
  const mimeTypes: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.pdf': 'application/pdf',
  };
  return mimeTypes[ext] || 'application/octet-stream';
}

function isImageFile(filePath: string): boolean {
  const ext = getFileExtension(filePath);
  return ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext);
}

function isPdfFile(filePath: string): boolean {
  return getFileExtension(filePath) === '.pdf';
}

async function readFileAsBase64(filePath: string): Promise<string> {
  const absolutePath = filePath.startsWith('/uploads') 
    ? path.join(process.cwd(), filePath) 
    : filePath;
  
  if (!fs.existsSync(absolutePath)) {
    throw new Error(`File not found: ${absolutePath}`);
  }
  
  const fileBuffer = fs.readFileSync(absolutePath);
  return fileBuffer.toString('base64');
}

export async function parseDocument(
  documentType: DocumentType,
  fileUrl: string
): Promise<ExtractedDocumentData> {
  const prompt = documentPrompts[documentType];
  
  const ext = getFileExtension(fileUrl);
  
  if (!isImageFile(fileUrl) && !isPdfFile(fileUrl)) {
    throw new Error(`Unsupported file type: ${ext}. Only images (jpg, png, gif, webp) and PDFs are supported for AI parsing.`);
  }
  
  const base64Data = await readFileAsBase64(fileUrl);
  const mimeType = getMimeType(fileUrl);
  const dataUrl = `data:${mimeType};base64,${base64Data}`;
  
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: `You are a document analysis assistant. Extract information from compliance documents accurately.
Always respond with a valid JSON object containing only the fields you can confidently extract.
For dates, always use YYYY-MM-DD format. If you cannot determine a value, omit that field entirely.
Do not make up or guess values - only include data you can clearly read from the document.`,
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `${prompt}

Respond with a JSON object with these possible fields (include only the ones you can extract):
{
  "expiryDate": "YYYY-MM-DD",
  "issueDate": "YYYY-MM-DD",
  "extractedBusinessName": "business name",
  "coverageAmount": "coverage amount with currency",
  "insurerName": "insurer company name",
  "policyNumber": "policy number",
  "insuredPartyName": "insured party name",
  "certificateNumber": "certificate number",
  "issuingAuthority": "issuing authority or organization",
  "hygieneRating": "rating number",
  "engineerName": "engineer or tester name"
}`,
          },
          {
            type: "image_url",
            image_url: {
              url: dataUrl,
              detail: "high",
            },
          },
        ],
      },
    ],
    max_tokens: 1000,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No response from AI");
  }

  try {
    const parsed = JSON.parse(content);
    return {
      expiryDate: parsed.expiryDate,
      issueDate: parsed.issueDate,
      extractedBusinessName: parsed.extractedBusinessName,
      coverageAmount: parsed.coverageAmount,
      insurerName: parsed.insurerName,
      policyNumber: parsed.policyNumber,
      insuredPartyName: parsed.insuredPartyName,
      certificateNumber: parsed.certificateNumber,
      issuingAuthority: parsed.issuingAuthority,
      hygieneRating: parsed.hygieneRating,
      engineerName: parsed.engineerName,
    };
  } catch {
    throw new Error("Failed to parse AI response as JSON");
  }
}

export function isDocumentExpiringSoon(expiryDateStr: string, daysThreshold = 30): boolean {
  const expiryDate = new Date(expiryDateStr);
  const now = new Date();
  const daysUntilExpiry = Math.floor((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return daysUntilExpiry <= daysThreshold && daysUntilExpiry >= 0;
}

export function isDocumentExpired(expiryDateStr: string): boolean {
  const expiryDate = new Date(expiryDateStr);
  const now = new Date();
  return expiryDate < now;
}
