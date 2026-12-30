import { useState, useEffect, useCallback } from "react";
import {
  Menu,
  Plus,
  Search,
  SlidersHorizontal,
  Inbox,
  CircleCheck,
  SearchX,
  X,
  ChevronDown,
} from "lucide-react";
import type { RequestRecord, User } from "@/types/models";
import { client } from "@/lib/client";
import type { ApiError } from "@/lib/api-error";
import { Sidebar, icons, label, sections, type Section } from "./navigation";
import { Dialog, Toast, type Notice, Skeleton, Retry, names } from "./common";
import { RequestTable, type Open, type Intent } from "./requests";
import { Confirmation, Details, RequestForm } from "./dialogs";

type Panel = { intent: "new" } | { intent: Intent; record: RequestRecord };
const messages = {
  new: "Draft created",
  edit: "Changes saved",
  delete: "Request deleted",
  cancel: "Request cancelled",
  submit: "Request submitted",
  approve: "Request approved",
  reject: "Request rejected",
};

export default function Workspace({
  user,
  select,
  expire,
}: {
  user: User;
  select: (id: string) => void;
  expire: () => void;
}) {
  const reviewer = user.role === "Reviewer";
  const [records, setRecords] = useState<RequestRecord[]>();
  const sync = useCallback((latest: RequestRecord) => {
    setRecords((rows) =>
      rows?.map((row) => (row.id === latest.id ? latest : row)),
    );
  }, []);
  const [loadError, setLoadError] = useState("");
  const [version, setVersion] = useState(0);
  const [section, setSection] = useState<Section>("All");
  const [filter, setFilter] = useState<Section>("All");
  const [query, setQuery] = useState("");
  const [mobile, setMobile] = useState(false);
  const [panel, setPanel] = useState<Panel>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError>();
  const [notice, notify] = useState<Notice>();
  const dismiss = useCallback(() => notify(undefined), []);
  const refresh = useCallback(() => {
    setLoadError("");
    setRecords(undefined);
    setVersion((n) => n + 1);
  }, []);
  useEffect(() => {
    let active = true;
    client
      .list()
      .then((rows) => {
        if (active) setRecords(rows.reverse());
      })
      .catch((e: ApiError) => {
        if (!active) return;
        if (e.status === 401) expire();
        else setLoadError(e.message);
      });
    return () => {
      active = false;
    };
  }, [version, expire]);
  const failed = useCallback(
    (e: ApiError) => {
      if (e.status === 401) return expire();
      if ([409, 404, 403].includes(e.status)) {
        refresh();
        notify({
          tone: "warning",
          message: e.message + " Refreshing requests.",
        });
      } else notify({ tone: "error", message: e.message });
    },
    [expire, refresh],
  );
  function close() {
    setPanel(undefined);
    setError(undefined);
  }
  const open: Open = (intent, record) => {
    setError(undefined);
    setPanel({ intent, record });
  };
  async function run(operation: () => Promise<unknown>) {
    if (!panel || busy || panel.intent === "view") return;
    setBusy(true);
    setError(undefined);
    try {
      await operation();
      notify({ message: messages[panel.intent] });
      close();
      refresh();
    } catch (err) {
      const e = err as ApiError;
      setError(e);
      failed(e);
      if (
        [403, 404, 409].includes(e.status) &&
        panel.intent !== "edit" &&
        panel.intent !== "new"
      )
        close();
    } finally {
      setBusy(false);
    }
  }
  function navigate(s: Section) {
    setSection(s);
    setFilter("All");
    setQuery("");
    setMobile(false);
  }
  const term = query.trim().toLowerCase();
  const rows = (records ?? []).filter(
    (r) =>
      (section === "All" || section === r.status) &&
      (filter === "All" || filter === r.status) &&
      [r.title, r.description, reviewer ? names[r.createdBy] : ""].some((t) =>
        t.toLowerCase().includes(term),
      ),
  );
  const searching = !!term || filter !== "All";
  const pending = reviewer && section === "Submitted";
  const EmptyIcon = searching
    ? SearchX
    : pending
      ? CircleCheck
      : section === "All"
        ? Inbox
        : icons[section];
  const emptyTitle = searching
    ? "No matching requests"
    : pending
      ? "You’re all caught up"
      : section === "All"
        ? "No requests yet"
        : section === "Draft"
          ? "No drafts yet"
          : "No " + section.toLowerCase() + " requests";
  const sidebar = (
    <Sidebar {...{ user, records, select, navigate }} current={section} />
  );
  const create = (
    <button className="btn primary" onClick={() => setPanel({ intent: "new" })}>
      <Plus />
      New request
    </button>
  );
  return (
    <>
      <div className="desktop">{sidebar}</div>
      {mobile && (
        <Dialog label="Navigation" kind="mobile" close={() => setMobile(false)}>
          {sidebar}
        </Dialog>
      )}
      <main className="workspace">
        <header>
          <button
            aria-label="Open navigation"
            className="icon toggle"
            onClick={() => setMobile(true)}
          >
            <Menu />
          </button>
          <h1>{label(section, reviewer)}</h1>
          {records && <span className="count">{rows.length}</span>}
          {!reviewer && create}
        </header>
        <div className="tools">
          <div className="search">
            <Search />
            <input
              aria-label="Search requests"
              placeholder="Search requests…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button aria-label="Clear search" onClick={() => setQuery("")}>
                <X />
              </button>
            )}
          </div>
          {section === "All" && (
            <label className="filter">
              <SlidersHorizontal />
              <select
                aria-label="Filter by status"
                value={filter}
                onChange={(e) => setFilter(e.target.value as Section)}
              >
                <option value="All">All statuses</option>
                {sections(reviewer).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <ChevronDown />
            </label>
          )}
        </div>
        {loadError ? (
          <Retry message={loadError} retry={refresh} />
        ) : !records ? (
          <Skeleton />
        ) : rows.length ? (
          <RequestTable {...{ rows, reviewer, open }} />
        ) : (
          <section className="empty">
            <EmptyIcon />
            <h2>{emptyTitle}</h2>
            {searching ? (
              <button className="btn" onClick={() => navigate(section)}>
                Clear filters
              </button>
            ) : !reviewer && (section === "All" || section === "Draft") ? (
              <>
                <p>Start with a draft and submit it when you’re ready.</p>
                {create}
              </>
            ) : (
              <p>
                {pending || (reviewer && section === "All")
                  ? "New submissions will appear here."
                  : section === "Submitted"
                    ? "Submit a draft to see it here."
                    : "Requests appear here once " +
                      section.toLowerCase() +
                      "."}
              </p>
            )}
          </section>
        )}
      </main>
      {panel &&
        (panel.intent === "view" ? (
          <Details
            id={panel.record.id}
            {...{ reviewer, close, open, failed, sync }}
          />
        ) : panel.intent === "edit" || panel.intent === "new" ? (
          <RequestForm
            {...{ busy, error, close }}
            record={panel.intent === "edit" ? panel.record : undefined}
            save={(draft) =>
              run(() =>
                client.save(
                  draft,
                  panel.intent === "edit" ? panel.record.id : undefined,
                ),
              )
            }
          />
        ) : (
          <Confirmation
            {...{ busy, error, close }}
            record={panel.record}
            op={panel.intent}
            confirm={(action) => run(() => client.act(panel.record.id, action))}
          />
        ))}
      <Toast notice={notice} close={dismiss} />
    </>
  );
}
