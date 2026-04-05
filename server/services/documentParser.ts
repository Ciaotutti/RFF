import OpenAI from "openai";
import { DocumentType } from "@shared/schema";
import * as fs from "fs/promises";
import * as path from "path";
import { fromPath } from "pdf2pic";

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

function isImageFile(filePath: string): boolean {
  const ext = getFileExtension(filePath);
  return ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext);
}

function isPdfFile(filePath: string): boolean {
  return getFileExtension(filePath) === '.pdf';
}

import { downloadToBuffer } from "../objectStorage";

function sanitizeToBasename(input: string): string {
  const basename = path.basename(input);
  if (!basename || basename === '.' || basename === '..') {
    throw new Error("Invalid file path detected");
  }
  return basename;
}

function resolveAndValidatePath(baseDir: string, filename: string): string {
  const resolved = path.resolve(baseDir, filename);
  const normalizedBase = path.resolve(baseDir);
  if (!resolved.startsWith(normalizedBase + path.sep) && resolved !== normalizedBase) {
    throw new Error("Path traversal detected");
  }
  return resolved;
}

async function readFileAsBase64(fileUrl: string): Promise<string> {
  if (fileUrl.startsWith('/objects/')) {
    const { buffer } = await downloadToBuffer(fileUrl);
    return buffer.toString('base64');
  }
  if (!fileUrl.startsWith('/uploads')) {
    throw new Error("Only /objects/ and /uploads/ file paths are allowed");
  }
  const safeName = sanitizeToBasename(fileUrl);
  const uploadsDir = path.join(process.cwd(), 'uploads');
  const absolutePath = resolveAndValidatePath(uploadsDir, safeName);
  try {
    await fs.access(absolutePath);
  } catch {
    throw new Error(`File not found: ${absolutePath}`);
  }
  const buffer = await fs.readFile(absolutePath);
  return buffer.toString('base64');
}

async function cleanupTempFiles(filePaths: string[]): Promise<void> {
  for (const filePath of filePaths) {
    try {
      if (filePath) {
        await fs.unlink(filePath);
      }
    } catch {
    }
  }
}

async function convertPdfToImageBase64(fileUrl: string): Promise<string[]> {
  const tempDir = path.join(process.cwd(), 'tmp', 'pdf-convert');
  await fs.mkdir(tempDir, { recursive: true });

  let localPath: string;
  if (fileUrl.startsWith('/objects/')) {
    const { buffer } = await downloadToBuffer(fileUrl);
    localPath = path.join(tempDir, `src-${Date.now()}.pdf`);
    await fs.writeFile(localPath, buffer);
  } else {
    if (!fileUrl.startsWith('/uploads')) {
      throw new Error("Only /objects/ and /uploads/ file paths are allowed");
    }
    const safeName = sanitizeToBasename(fileUrl);
    const uploadsBaseDir = path.join(process.cwd(), 'uploads');
    localPath = resolveAndValidatePath(uploadsBaseDir, safeName);
    try {
      await fs.access(localPath);
    } catch {
      throw new Error(`File not found: ${localPath}`);
    }
  }

  const uniqueId = `pdf-convert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const options = {
    density: 150,
    saveFilename: uniqueId,
    savePath: tempDir,
    format: "png" as const,
    width: 1200,
    height: 1600,
  };

  const createdFiles: string[] = [];
  const base64Images: string[] = [];

  try {
    const convert = fromPath(localPath, options);
    
    const result = await convert(1);
    
    if (!result.path) {
      throw new Error("Failed to convert PDF to image. Please ensure the PDF is valid and not corrupted.");
    }
    
    createdFiles.push(result.path);
    const imageBuffer = await fs.readFile(result.path);
    base64Images.push(imageBuffer.toString('base64'));

    try {
      const result2 = await convert(2);
      if (result2.path) {
        createdFiles.push(result2.path);
        const imageBuffer2 = await fs.readFile(result2.path);
        base64Images.push(imageBuffer2.toString('base64'));
      }
    } catch {
    }

    return base64Images;
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('gm') || error.message.includes('GraphicsMagick') || error.message.includes('convert')) {
        throw new Error("PDF conversion failed. The system may be missing required dependencies (GraphicsMagick/Ghostscript). Please try uploading an image instead.");
      }
      throw error;
    }
    throw new Error("Failed to convert PDF to image. Please try uploading an image file instead.");
  } finally {
    if (fileUrl.startsWith('/objects/')) {
      createdFiles.push(localPath);
    }
    await cleanupTempFiles(createdFiles);
  }
}

async function getImageContent(fileUrl: string): Promise<{ type: "image_url"; image_url: { url: string; detail: "high" | "low" | "auto" } }[]> {
  if (isPdfFile(fileUrl)) {
    const base64Images = await convertPdfToImageBase64(fileUrl);
    return base64Images.map(base64 => ({
      type: "image_url" as const,
      image_url: {
        url: `data:image/png;base64,${base64}`,
        detail: "high" as const,
      },
    }));
  } else if (isImageFile(fileUrl)) {
    const base64 = await readFileAsBase64(fileUrl);
    const ext = getFileExtension(fileUrl);
    const mimeTypes: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
    };
    const mimeType = mimeTypes[ext] || 'image/png';
    return [{
      type: "image_url" as const,
      image_url: {
        url: `data:${mimeType};base64,${base64}`,
        detail: "high" as const,
      },
    }];
  } else {
    throw new Error(`Unsupported file type: ${getFileExtension(fileUrl)}. Only images (jpg, png, gif, webp) and PDFs are supported for AI parsing.`);
  }
}

const MAX_CONCURRENT_AI_CALLS = 5;
let activeAiCalls = 0;
const aiQueue: Array<{
  resolve: (value: ExtractedDocumentData) => void;
  reject: (error: Error) => void;
  documentType: DocumentType;
  fileUrl: string;
}> = [];

const recentParseResults = new Map<string, { result: ExtractedDocumentData; timestamp: number }>();
const DEDUP_TTL_MS = 5 * 60 * 1000;

function getDedupeKey(documentType: DocumentType, fileUrl: string): string {
  return `${documentType}:${fileUrl}`;
}

function pruneDedupeCache(): void {
  const now = Date.now();
  for (const [key, entry] of recentParseResults) {
    if (now - entry.timestamp > DEDUP_TTL_MS) {
      recentParseResults.delete(key);
    }
  }
}

function processAiQueue() {
  while (aiQueue.length > 0 && activeAiCalls < MAX_CONCURRENT_AI_CALLS) {
    const job = aiQueue.shift()!;
    activeAiCalls++;
    executeParseDocument(job.documentType, job.fileUrl)
      .then(job.resolve)
      .catch(job.reject)
      .finally(() => {
        activeAiCalls--;
        processAiQueue();
      });
  }
}

async function withRetry<T>(
  fn: () => Promise<T>,
  maxAttempts = 3
): Promise<T> {
  let lastError: any;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      const statusCode = error?.status || error?.statusCode || error?.response?.status;
      if ((statusCode === 429 || statusCode === 500 || statusCode === 502 || statusCode === 503) && attempt < maxAttempts) {
        const delay = Math.min(2000 * Math.pow(2, attempt - 1) + Math.random() * 1000, 30000);
        console.warn(`[documentParser] OpenAI call failed (attempt ${attempt}/${maxAttempts}, status ${statusCode}), retrying in ${Math.round(delay)}ms`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

async function executeParseDocument(
  documentType: DocumentType,
  fileUrl: string
): Promise<ExtractedDocumentData> {
  const prompt = documentPrompts[documentType];
  
  const imageContents = await getImageContent(fileUrl);
  
  const userContent: Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string; detail: "high" | "low" | "auto" } }> = [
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
    ...imageContents,
  ];
  
  const response = await withRetry(() => openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: `You are a document analysis assistant. Extract information from compliance documents accurately.
Always respond with a valid JSON object containing only the fields you can confidently extract.
For dates, always use YYYY-MM-DD format. If you cannot determine a value, omit that field entirely.
Do not make up or guess values - only include data you can clearly read from the document.
If multiple pages are provided, analyze all of them to extract the most complete information.`,
      },
      {
        role: "user",
        content: userContent,
      },
    ],
    max_tokens: 1000,
    response_format: { type: "json_object" },
  }));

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

const TEMP_DIR = path.join(process.cwd(), 'tmp', 'pdf-convert');
const TEMP_MAX_AGE_MS = 60 * 60 * 1000;
let tempCleanupInterval: NodeJS.Timeout | null = null;

export async function cleanupOrphanedTempFiles(): Promise<void> {
  try {
    const entries = await fs.readdir(TEMP_DIR).catch(() => [] as string[]);
    const now = Date.now();
    for (const entry of entries) {
      try {
        const filePath = path.join(TEMP_DIR, entry);
        const stat = await fs.stat(filePath);
        if (now - stat.mtimeMs > TEMP_MAX_AGE_MS) {
          await fs.unlink(filePath);
        }
      } catch {
      }
    }
  } catch {
  }
}

export function startTempCleanupScheduler(): void {
  cleanupOrphanedTempFiles();
  tempCleanupInterval = setInterval(() => cleanupOrphanedTempFiles(), TEMP_MAX_AGE_MS);
}

export function stopTempCleanupScheduler(): void {
  if (tempCleanupInterval) {
    clearInterval(tempCleanupInterval);
    tempCleanupInterval = null;
  }
}

export async function parseDocument(
  documentType: DocumentType,
  fileUrl: string
): Promise<ExtractedDocumentData> {
  const dedupeKey = getDedupeKey(documentType, fileUrl);

  const cached = recentParseResults.get(dedupeKey);
  if (cached && Date.now() - cached.timestamp < DEDUP_TTL_MS) {
    console.log(`[documentParser] Dedup hit for ${documentType}:${fileUrl}`);
    return cached.result;
  }

  pruneDedupeCache();

  let result: ExtractedDocumentData;
  if (activeAiCalls < MAX_CONCURRENT_AI_CALLS) {
    activeAiCalls++;
    try {
      result = await executeParseDocument(documentType, fileUrl);
    } finally {
      activeAiCalls--;
      processAiQueue();
    }
  } else {
    result = await new Promise<ExtractedDocumentData>((resolve, reject) => {
      aiQueue.push({ resolve, reject, documentType, fileUrl });
      console.log(`[documentParser] Queued AI parse job (queue size: ${aiQueue.length}, active: ${activeAiCalls}/${MAX_CONCURRENT_AI_CALLS})`);
    });
  }

  recentParseResults.set(dedupeKey, { result, timestamp: Date.now() });
  return result;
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
