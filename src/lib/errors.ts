import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class HttpError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, code: string, status = 400) {
    super(message);
    this.name = "HttpError";
    this.code = code;
    this.status = status;
  }
}

export function errorJson(error: string, code: string, status = 400) {
  return NextResponse.json({ error, code }, { status });
}

export function handleApiError(err: unknown) {
  if (err instanceof HttpError) {
    return errorJson(err.message, err.code, err.status);
  }
  if (err instanceof ZodError) {
    const first = err.issues[0];
    return errorJson(
      first?.message || "Invalid request payload",
      "VALIDATION_ERROR",
      400
    );
  }
  console.error("[API_ERROR]", err);
  return errorJson("Internal server error", "INTERNAL_ERROR", 500);
}

export function sanitizeText(value: string): string {
  return value.replace(/[<>]/g, "").trim();
}
