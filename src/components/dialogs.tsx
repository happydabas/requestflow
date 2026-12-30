import { useState, useEffect } from "react";
import { Copy, Check } from "lucide-react";
import {
  Dialog,
  Spinner,
  Avatar,
  StatusBadge,
  names,
  Retry,
  Skeleton,
} from "./common";
import { actions, available, type Open } from "./requests";
import { client, type Operation, type Draft } from "@/lib/client";
import type { RequestRecord } from "@/types/models";
import type { ApiError } from "@/lib/api-error";

type Base = { close: () => void; busy: boolean; error?: ApiError };
export function RequestForm({
  record,
  save,
  close,
  busy,
  error,
}: Base & { record?: RequestRecord; save: (draft: Draft) => void }) {
  const original = {
    title: record?.title ?? "",
    description: record?.description ?? "",
  };
  const [draft, setDraft] = useState(original);
  const [validate, setValidate] = useState(false);
  const [discard, setDiscard] = useState(false);
  function exit() {
    if (
      draft.title !== original.title ||
      draft.description !== original.description
    )
      setDiscard(true);
    else close();
  }
  return (
    <Dialog
      label={record ? "Edit draft" : "New request"}
      close={exit}
      busy={busy}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setValidate(true);
          if (draft.title.trim() && draft.description.trim() && !busy)
            save(draft);
        }}
      >
        <div className="content">
          {(["title", "description"] as const).map((field) => {
            const Input = field === "title" ? "input" : "textarea";
            const message =
              validate && !draft[field].trim()
                ? "Enter a " + field + "."
                : error?.fields?.[field]?.[0];
            return (
              <label key={field}>
                {field === "title" ? "Title" : "Description"}
                <Input
                  required
                  disabled={busy}
                  aria-describedby={message ? field + "-error" : undefined}
                  value={draft[field]}
                  aria-invalid={!!message}
                  placeholder={
                    field === "title"
                      ? "What do you need?"
                      : "Add context and explain why it’s needed…"
                  }
                  onChange={(e) =>
                    setDraft({ ...draft, [field]: e.target.value })
                  }
                />
                {message && (
                  <small id={field + "-error"} role="alert" className="danger">
                    {message}
                  </small>
                )}
              </label>
            );
          })}
          {error && (
            <p role="alert" className="danger">
              {error.message}
            </p>
          )}
        </div>
        <footer>
          <button type="button" disabled={busy} className="btn" onClick={exit}>
            Cancel
          </button>
          <button disabled={busy} className="btn primary">
            {busy && <Spinner />}
            {record ? "Save changes" : "Save draft"}
          </button>
        </footer>
      </form>
      {discard && (
        <Dialog label="Discard changes?" close={() => setDiscard(false)}>
          <p className="content">Your unsaved changes will be lost.</p>
          <footer>
            <button className="btn" onClick={() => setDiscard(false)}>
              Keep editing
            </button>
            <button className="btn destructive" onClick={close}>
              Discard
            </button>
          </footer>
        </Dialog>
      )}
    </Dialog>
  );
}
const warnings = {
  submit:
    "The reviewer will see this request. You won’t be able to edit or delete it after submission.",
  cancel: "This permanently cancels the request. You can’t reopen it.",
  delete: "This draft will be permanently deleted. This can’t be undone.",
  approve:
    "This decision is final. The creator will see the request as approved.",
  reject:
    "This decision is final. The creator will see the request as rejected.",
};
export function Confirmation({
  op,
  record,
  confirm,
  close,
  error,
  busy,
}: Base & {
  op: Operation;
  record: RequestRecord;
  confirm: (action: Operation) => void;
}) {
  const text = actions[op].text;
  return (
    <Dialog label={text + "?"} close={close} busy={busy}>
      <div className="content">
        <strong className="line-clamp-2">{record.title}</strong>
        <p>{warnings[op]}</p>
        {error && (
          <p role="alert" className="danger">
            {error.message}
          </p>
        )}
      </div>
      <footer>
        <button className="btn" disabled={busy} onClick={close}>
          Go back
        </button>
        <button
          className={
            "btn " +
            (op === "approve"
              ? "approve"
              : op === "reject"
                ? "danger"
                : ["cancel", "delete"].includes(op)
                  ? "destructive"
                  : "primary")
          }
          disabled={busy}
          onClick={() => confirm(op)}
        >
          {busy && <Spinner />}
          {text}
        </button>
      </footer>
    </Dialog>
  );
}
export function Details({
  id,
  reviewer,
  close,
  open,
  failed,
  sync,
}: {
  id: string;
  reviewer: boolean;
  close: () => void;
  open: Open;
  sync: (record: RequestRecord) => void;
  failed: (e: ApiError) => void;
}) {
  const [item, setItem] = useState<RequestRecord>();
  const [error, setError] = useState("");
  const [attempt, retry] = useState(0);
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    let active = true;
    client
      .get(id)
      .then((r) => {
        if (active) {
          setItem(r);
          sync(r);
        }
      })
      .catch((e: ApiError) => {
        if (active) {
          setError(e.message);
          failed(e);
        }
      });
    return () => {
      active = false;
    };
  }, [id, attempt, failed, sync]);
  useEffect(() => {
    if (feedback !== "Copied") return;
    const timer = setTimeout(() => setFeedback(""), 1800);
    return () => clearTimeout(timer);
  }, [feedback]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      setFeedback("Copied");
    } catch {
      setFeedback("Copy unavailable. Select the ID manually.");
    }
  }
  const options = item ? available(item, reviewer) : [];
  return (
    <Dialog label="Request details" kind="drawer" close={close}>
      {error ? (
        <Retry
          message={error}
          retry={() => {
            setError("");
            retry((n) => n + 1);
          }}
        />
      ) : !item ? (
        <div className="content">
          <Skeleton />
        </div>
      ) : (
        <>
          <div className="content grow overflow-y-auto" tabIndex={0}>
            <StatusBadge status={item.status} />
            <h1>{item.title}</h1>
            <h3>Description</h3>
            <p className="whitespace-pre-wrap">{item.description}</p>
            <hr />
            <h3>Created by</h3>
            <div className="person">
              <Avatar id={item.createdBy} />
              {names[item.createdBy]}
            </div>
            <h3>Request ID</h3>
            <div className="flex items-center gap-2">
              <code>{id}</code>
              <button
                className="icon"
                aria-label="Copy request ID"
                onClick={copy}
              >
                {feedback === "Copied" ? <Check /> : <Copy />}
              </button>
            </div>
            <small role="status">{feedback}</small>
          </div>
          {options.length > 0 && (
            <footer>
              {options.map((key) => (
                <button
                  key={key}
                  className={
                    "btn " +
                    (key === "approve"
                      ? "approve"
                      : key === "submit"
                        ? "primary"
                        : key === "edit"
                          ? ""
                          : "danger")
                  }
                  onClick={() => open(key, item)}
                >
                  {actions[key].text}
                </button>
              ))}
            </footer>
          )}
        </>
      )}
    </Dialog>
  );
}
