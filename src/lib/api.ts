import type { z } from "zod";
import { emptySchema } from "@/validations/schemas";
import { ApiError } from "./api-error";

export async function handle(operation: () => Promise<unknown>, status = 200) {
  try {
    const data = await operation();
    if (status === 204) return new Response(null, { status });
    return Response.json({ success: true, data }, {
      status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const failure = error instanceof ApiError
      ? error
      : new ApiError(500, "INTERNAL_ERROR", "Unexpected server error.");
    const { code, message, fields } = failure;
    return Response.json(
      { success: false, error: { code, message, fields } },
      { status: failure.status },
    );
  }
}

export async function readBody<T>(request: Request, schema: z.ZodType<T>) {
  const text = await request.text();
  let input: unknown;
  try {
    input = text === "" && schema === emptySchema ? {} : JSON.parse(text);
  } catch {
    throw new ApiError(400, "INVALID_JSON", "Expected valid JSON.");
  }

  const result = schema.safeParse(input);
  if (!result.success) {
    const fields: Record<string, string[]> = Object.create(null);
    for (const issue of result.error.issues) {
      if (issue.code === "unrecognized_keys") {
        for (const key of issue.keys) fields[key] = ["Unexpected field."];
      } else {
        const field = String(issue.path[0] ?? "_form");
        (fields[field] ??= []).push(issue.message);
      }
    }
    throw new ApiError(400, "INVALID_INPUT", "Check the supplied fields.", fields);
  }
  return result.data;
}
