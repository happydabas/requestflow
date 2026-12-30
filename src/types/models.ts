export type User = {
  id: string;
  role: "Creator" | "Reviewer";
};

export const requestStatuses = [
  "Draft",
  "Submitted",
  "Approved",
  "Rejected",
  "Cancelled",
] as const;

export type RequestStatus = (typeof requestStatuses)[number];

export type RequestRecord = {
  id: string;
  title: string;
  description: string;
  status: RequestStatus;
  createdBy: string;
};
