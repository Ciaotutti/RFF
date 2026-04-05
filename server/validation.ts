import xss from "xss";
import { z } from "zod";
import type { Request, Response, NextFunction } from "express";

const xssOptions = {
  whiteList: {},
  stripIgnoreTag: true,
  stripIgnoreTagBody: ["script", "style"],
};

export function sanitizeString(input: string): string {
  return xss(input, xssOptions).trim();
}

export function sanitizeObject<T extends Record<string, unknown>>(obj: T): T {
  const result = { ...obj };
  for (const key of Object.keys(result)) {
    const value = result[key];
    if (typeof value === "string") {
      (result as any)[key] = sanitizeString(value);
    } else if (Array.isArray(value)) {
      (result as any)[key] = value.map((item) =>
        typeof item === "string" ? sanitizeString(item) : item
      );
    } else if (value !== null && typeof value === "object" && !(value instanceof Date)) {
      (result as any)[key] = sanitizeObject(value as Record<string, unknown>);
    }
  }
  return result;
}

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const zodUUID = z.string().regex(UUID_REGEX, "Invalid UUID format");

export const zodEmail = z.string().email("Invalid email format").max(254, "Email too long");

export const zodPhone = z.string().max(30, "Phone number too long").regex(
  /^[+\d\s\-().]{0,30}$/,
  "Phone contains invalid characters"
);

export const zodUrl = z.string().url("Invalid URL format").max(2048, "URL too long");

export function zodSafeString(maxLen: number) {
  return z.string().max(maxLen, `Must be ${maxLen} characters or fewer`).transform(sanitizeString);
}

export function zodSafeText(maxLen: number) {
  return z.string().max(maxLen, `Must be ${maxLen} characters or fewer`).transform(sanitizeString);
}

export function validateBody<T extends z.ZodTypeAny>(schema: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: "Validation failed",
        details: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }
    req.body = result.data;
    next();
  };
}

export function validateParams(schema: z.ZodObject<any>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      return res.status(400).json({
        error: "Invalid request parameters",
        details: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }
    next();
  };
}

export function validateQuery(schema: z.ZodObject<any>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return res.status(400).json({
        error: "Invalid query parameters",
        details: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }
    next();
  };
}

export const idParamsSchema = z.object({ id: zodUUID });
export const traderIdParamsSchema = z.object({ traderId: zodUUID });
export const marketIdParamsSchema = z.object({ marketId: zodUUID });
export const threadIdParamsSchema = z.object({ threadId: zodUUID });
export const categoryIdParamsSchema = z.object({ categoryId: zodUUID });
export const staffIdParamsSchema = z.object({ staffId: zodUUID });
export const organiserIdParamsSchema = z.object({ organiserId: zodUUID });
export const traderIdAndMarketIdParamsSchema = z.object({ traderId: zodUUID, marketId: zodUUID });
export const traderIdAndCategoryIdParamsSchema = z.object({ traderId: zodUUID, categoryId: zodUUID });
export const marketIdAndDocIdParamsSchema = z.object({ marketId: zodUUID, docId: zodUUID });
export const marketIdAndTraderIdParamsSchema = z.object({ marketId: zodUUID, traderId: zodUUID });
export const idAndDocumentTypeParamsSchema = z.object({ id: zodUUID, documentType: z.string().max(50) });
export const marketIdAndTypeParamsSchema = z.object({ marketId: zodUUID, type: z.string().max(50) });
export const marketIdAndIdParamsSchema = z.object({ marketId: zodUUID, id: zodUUID });
export const categoryIdAndIdParamsSchema = z.object({ categoryId: zodUUID, id: zodUUID });
export const tokenParamsSchema = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/i, "Invalid token format") });

export const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9._-]+$/;

export function validateFilename(filename: string): boolean {
  return SAFE_FILENAME_REGEX.test(filename) && !filename.includes("..");
}

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export function zodErrorHandler(err: any, _req: Request, res: Response, next: NextFunction) {
  if (err.name === "ZodError" || err?.issues) {
    return res.status(400).json({
      error: "Validation failed",
      details: err.issues?.map((issue: any) => ({
        field: issue.path?.join("."),
        message: issue.message,
      })) || [{ message: err.message }],
    });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body too large" });
  }

  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ error: "File too large. Maximum size is 10MB." });
  }

  if (err.code === "LIMIT_UNEXPECTED_FILE") {
    return res.status(400).json({ error: "Unexpected file field" });
  }

  if (err.message?.includes("Invalid file type")) {
    return res.status(400).json({ error: "Invalid file type" });
  }

  next(err);
}

export const paginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
