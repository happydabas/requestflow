import { useId } from "react";
import {
  Ellipsis,
  Eye,
  Pencil,
  Send,
  Ban,
  Trash2,
  Check,
  X,
} from "lucide-react";
import type { RequestRecord } from "@/types/models";
import type { Operation } from "@/lib/client";
import { names, StatusBadge, Avatar } from "./common";

export type Intent = "view" | "edit" | Operation;
export type Open = (intent: Intent, record: RequestRecord) => void;
export const actions = {
  view: { text: "View details", icon: Eye },
  edit: { text: "Edit", icon: Pencil },
  submit: { text: "Submit", icon: Send },
  cancel: { text: "Cancel request", icon: Ban },
  delete: { text: "Delete", icon: Trash2 },
  approve: { text: "Approve", icon: Check },
  reject: { text: "Reject", icon: X },
};
export function available(record: RequestRecord, reviewer: boolean): Intent[] {
  if (reviewer)
    return record.status === "Submitted" ? ["reject", "approve"] : [];
  if (record.status === "Draft") return ["edit", "cancel", "delete", "submit"];
  return record.status === "Submitted" ? ["cancel"] : [];
}
function RowActions({ record, open }: { record: RequestRecord; open: Open }) {
  const id = useId();
  const options: Intent[] = ["view", ...available(record, false)];
  return (
    <>
      <button
        className="icon"
        aria-label={"Actions for " + record.title}
        popoverTarget={id}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const menu = document.getElementById(id)!;
          const below = window.innerHeight - rect.bottom - 12;
          const above = rect.top - 12;
          const up = below < options.length * 44 + 16 && above > below;
          menu.style.maxHeight = Math.max(0, up ? above : below) + "px";
          menu.style.right = Math.max(8, window.innerWidth - rect.right) + "px";
          menu.style.top = up ? "auto" : rect.bottom + 4 + "px";
          menu.style.bottom = up
            ? window.innerHeight - rect.top + 4 + "px"
            : "auto";
        }}
      >
        <Ellipsis />
      </button>
      <div popover="auto" id={id} className="options menu">
        {options.map((key) => {
          const { icon: Icon, text } = actions[key];
          return (
            <button
              key={key}
              className={key === "delete" || key === "cancel" ? "danger" : ""}
              onClick={(e) => {
                e.currentTarget.parentElement?.hidePopover();
                open(key, record);
              }}
            >
              <Icon />
              {text}
            </button>
          );
        })}
      </div>
    </>
  );
}
export function RequestTable({
  rows,
  reviewer,
  open,
}: {
  rows: RequestRecord[];
  reviewer: boolean;
  open: Open;
}) {
  return (
    <table className={reviewer ? "review" : ""}>
      <thead>
        <tr>
          <th>Request</th>
          {reviewer && <th>Submitted by</th>}
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr
            key={r.id}
            onClick={(e) => {
              if (!(e.target as HTMLElement).closest("button,[popover]"))
                open("view", r);
            }}
          >
            <td>
              <button className="title" onClick={() => open("view", r)}>
                {r.title}
              </button>
              <p>{r.description}</p>
            </td>
            {reviewer && (
              <td>
                <span className="person">
                  <Avatar id={r.createdBy} />
                  {names[r.createdBy]}
                </span>
              </td>
            )}
            <td>
              <StatusBadge status={r.status} />
            </td>
            <td>
              {reviewer ? (
                <button className="btn" onClick={() => open("view", r)}>
                  {r.status === "Submitted" ? "Review" : "View"}
                </button>
              ) : (
                <RowActions record={r} open={open} />
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
