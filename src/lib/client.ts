import type { RequestRecord, User } from "@/types/models";
import type { Action } from "@/services/requests";
import { ApiError } from "./api-error";

export type Draft = Pick<RequestRecord, "title" | "description">;
export type Operation = Action | "delete";

async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  try {
    const response = await fetch("/api/" + path, {
      method,
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: JSON.stringify(body),
    });
    if (response.status === 204) return undefined as T;
    const result = await response.json();
    if (!response.ok) {
      const { code, message, fields } = result.error;
      throw new ApiError(response.status, code, message, fields);
    }
    return result.data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      0,
      "NETWORK",
      "Couldn’t reach RequestFlow. Check your connection and try again.",
    );
  }
}
export const client = {
  session: () => api<User>("session"),
  select: (userId: string) => api<User>("session", "POST", { userId }),
  list: () => api<RequestRecord[]>("requests"),
  get: (id: string) => api<RequestRecord>("requests/" + id),
  save: (fields: Draft, id?: string) =>
    id
      ? api<RequestRecord>("requests/" + id, "PATCH", fields)
      : api<RequestRecord>("requests", "POST", fields),
  act: (id: string, op: Operation) =>
    op === "delete"
      ? api<void>("requests/" + id, "DELETE")
      : api<RequestRecord>("requests/" + id + "/" + op, "PATCH"),
};
