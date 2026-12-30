import { ApiError } from "@/lib/api-error";
import { requestStore } from "@/lib/request-store";
import type { RequestRecord, RequestStatus, User } from "@/types/models";

type DraftFields = Pick<RequestRecord, "title" | "description">;

function forbidden(): never {
  throw new ApiError(403, "FORBIDDEN", "You do not have permission for this action.");
}

function findRequest(id: string) {
  const record = requestStore.get(id);
  if (!record) throw new ApiError(404, "NOT_FOUND", "Request not found.");
  return record;
}

function canView(user: User, record: RequestRecord) {
  if (user.role === "Creator") return record.createdBy === user.id;
  return ["Submitted", "Approved", "Rejected"].includes(record.status);
}

export function listRequests(user: User) {
  return Array.from(requestStore.values()).filter((record) => canView(user, record));
}

export function getRequest(user: User, id: string) {
  const record = findRequest(id);
  if (!canView(user, record)) forbidden();
  return record;
}

export function createRequest(user: User, fields: DraftFields) {
  if (user.role !== "Creator") forbidden();
  const record: RequestRecord = {
    id: crypto.randomUUID(),
    title: fields.title,
    description: fields.description,
    status: "Draft",
    createdBy: user.id,
  };
  requestStore.set(record.id, record);
  return record;
}

function ownedDraft(user: User, id: string) {
  if (user.role !== "Creator") forbidden();
  const record = getRequest(user, id);
  if (record.status !== "Draft") {
    throw new ApiError(409, "NOT_DRAFT", "Only drafts can be edited or deleted.");
  }
  return record;
}

export function editRequest(user: User, id: string, fields: Partial<DraftFields>) {
  const record = ownedDraft(user, id);
  if (fields.title !== undefined) record.title = fields.title;
  if (fields.description !== undefined) record.description = fields.description;
  return record;
}

export function deleteRequest(user: User, id: string) {
  const record = ownedDraft(user, id);
  requestStore.delete(record.id);
}

const transitions = {
  submit: { role: "Creator", from: ["Draft"], to: "Submitted" },
  cancel: { role: "Creator", from: ["Draft", "Submitted"], to: "Cancelled" },
  approve: { role: "Reviewer", from: ["Submitted"], to: "Approved" },
  reject: { role: "Reviewer", from: ["Submitted"], to: "Rejected" },
} satisfies Record<string, { role: User["role"]; from: RequestStatus[]; to: RequestStatus }>;

export type Action = keyof typeof transitions;

// No awaits between reading the live record, checking it and updating the map.
export function transitionRequest(user: User, id: string, action: Action) {
  const rule = transitions[action];
  if (user.role !== rule.role) forbidden();
  const record = findRequest(id);
  if (user.role === "Creator" && record.createdBy !== user.id) forbidden();

  const allowed: RequestStatus[] = rule.from;
  if (!allowed.includes(record.status)) {
    throw new ApiError(409, "INVALID_TRANSITION",
      "Cannot " + action + " this request. Required status: " + allowed.join(" or ") + ".");
  }
  record.status = rule.to;
  return record;
}
