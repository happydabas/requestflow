import { useState } from "react";
import {
  Layers,
  CircleDashed,
  Send,
  CircleCheck,
  CircleX,
  Ban,
  Clock3,
  ChevronsUpDown,
  Check,
} from "lucide-react";
import { demoUsers } from "@/lib/demo-users";
import {
  requestStatuses,
  type RequestStatus,
  type RequestRecord,
  type User,
} from "@/types/models";
import { Avatar, Brand, names } from "./common";
export type Section = RequestStatus | "All";
export const icons = {
  All: Layers,
  Draft: CircleDashed,
  Submitted: Send,
  Approved: CircleCheck,
  Rejected: CircleX,
  Cancelled: Ban,
};
export function sections(reviewer: boolean) {
  return requestStatuses.filter(
    (s) => !reviewer || (s !== "Draft" && s !== "Cancelled"),
  );
}
export function label(s: Section, reviewer: boolean) {
  if (s === "All") return "All Requests";
  if (s === "Draft") return "Drafts";
  if (s === "Submitted" && reviewer) return "Pending Review";
  return s;
}
type Props = {
  user: User;
  select: (id: string) => void;
  records?: RequestRecord[];
  current: Section;
  navigate: (s: Section) => void;
};
export function Sidebar({ user, select, records, current, navigate }: Props) {
  const [open, setOpen] = useState(false);
  const reviewer = user.role === "Reviewer";
  const items: Section[] = ["All", ...sections(reviewer)];
  return (
    <aside>
      <Brand />
      <nav aria-label="Workspace">
        <small>{user.role} Workspace</small>
        {items.map((s) => {
          const Icon = reviewer && s === "Submitted" ? Clock3 : icons[s];
          const count = records?.filter(
            (r) => s === "All" || s === r.status,
          ).length;
          return (
            <button
              key={s}
              aria-current={current === s ? "page" : undefined}
              onClick={() => navigate(s)}
            >
              <Icon />
              {label(s, reviewer)}
              {!!count && <span>{count}</span>}
            </button>
          );
        })}
      </nav>
      <div
        className="switcher"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
        onKeyDown={(e) => {
          if (open && e.key === "Escape") {
            e.preventDefault();
            setOpen(false);
            e.currentTarget.querySelector("button")?.focus();
          }
        }}
      >
        <button
          aria-label="Switch demo user"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Avatar id={user.id} />
          <span>
            {names[user.id]}
            <small>{user.role} · Demo</small>
          </span>
          <ChevronsUpDown />
        </button>
        {open && (
          <div className="options choices">
            <small>Switch demo user</small>
            {demoUsers.map((u) => (
              <button
                key={u.id}
                onClick={() => {
                  setOpen(false);
                  if (user.id !== u.id) select(u.id);
                }}
              >
                <Avatar id={u.id} />
                <span>
                  {names[u.id]}
                  <small>{u.role}</small>
                </span>
                {u.id === user.id && <Check />}
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
