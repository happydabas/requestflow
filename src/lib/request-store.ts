import "server-only";
import type { RequestRecord } from "@/types/models";

// Share one map across route modules and development reloads in this process.
const server = globalThis as typeof globalThis & {
  requestStore?: Map<string, RequestRecord>;
};

export const requestStore = server.requestStore ?? new Map<string, RequestRecord>();

server.requestStore = requestStore;
