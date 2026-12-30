import "server-only";
import type { RequestRecord } from "@/types/models";

// Keep the same map when Next.js reloads this module in development.
const server = globalThis as typeof globalThis & {
  requestStore?: Map<string, RequestRecord>;
};

export const requestStore = server.requestStore ?? new Map<string, RequestRecord>();

if (process.env.NODE_ENV === "development") {
  server.requestStore = requestStore;
}
