import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  CheckCircle2,
  TriangleAlert,
  CircleAlert,
  LoaderCircle,
  X,
} from "lucide-react";
import type { RequestStatus } from "@/types/models";

export const names: Record<string, string> = {
  "creator-1": "Aarav Sharma",
  "creator-2": "Meera Kapoor",
  "reviewer-1": "Rohan Mehta",
};
export function Avatar({ id }: { id: string }) {
  return (
    <span className="avatar" data-user={id} aria-hidden>
      {names[id]
        .split(" ")
        .map((part) => part[0])
        .join("")}
    </span>
  );
}
export function Brand() {
  return (
    <div className="brand">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
        <path fill="#5152bb" d="M2 4h17l7 7H9zM2 13h10l7 7H9zM2 17l7 7H2z" />
      </svg>
      RequestFlow
    </div>
  );
}
export function StatusBadge({ status }: { status: RequestStatus }) {
  return <span className={"badge " + status}>{status}</span>;
}
export function Spinner() {
  return (
    <LoaderCircle
      className="animate-spin motion-reduce:animate-none"
      aria-label="Working"
    />
  );
}
export function Skeleton() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="animate-pulse motion-reduce:animate-none"
    >
      {[1, 2, 3].map((i) => (
        <div key={i} className="my-5 h-10 rounded-md bg-zinc-100" />
      ))}
    </div>
  );
}
export function Retry({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  return (
    <div className="empty" role="alert">
      <CircleAlert />
      {message}
      <button className="btn" onClick={retry}>
        Retry
      </button>
    </div>
  );
}
export type Notice = { message: string; tone?: "warning" | "error" };
export function Toast({
  notice,
  close,
}: {
  notice?: Notice;
  close: () => void;
}) {
  const [leaving, setLeaving] = useState<Notice>();
  const displayed = notice ?? leaving;
  function dismiss() {
    setLeaving(notice);
    close();
  }
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => {
      setLeaving(notice);
      close();
    }, 4500);
    return () => clearTimeout(timer);
  }, [notice, close]);
  return (
    <div
      className="toast"
      role="status"
      data-visible={!!notice}
      onTransitionEnd={() => {
        if (!notice) setLeaving(undefined);
      }}
    >
      {displayed && (
        <>
          {displayed.tone === "warning" ? (
            <TriangleAlert />
          ) : displayed.tone === "error" ? (
            <CircleAlert />
          ) : (
            <CheckCircle2 />
          )}
          {displayed.message}
          <button aria-label="Dismiss" onClick={dismiss}>
            <X />
          </button>
        </>
      )}
    </div>
  );
}
export function Dialog({
  label,
  children,
  close,
  kind = "",
  busy = false,
}: {
  label: string;
  children: ReactNode;
  close: () => void;
  kind?: string;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.querySelector<HTMLInputElement>("form input")?.focus();
    return () => el.close();
  }, []);
  function dismiss() {
    const el = ref.current;
    if (busy || !el || el.hasAttribute("data-closing")) return;
    if (
      kind !== "drawer" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return close();
    el.setAttribute("data-closing", "");
    el.inert = true;
    el.addEventListener("animationend", close, { once: true });
  }
  return (
    <dialog
      className={kind}
      aria-label={label}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onClick={(e) => {
        if (e.target === ref.current) dismiss();
      }}
    >
      <div className="panel">
        <header>
          <h2>{label}</h2>
          <button
            className="icon"
            aria-label="Close"
            disabled={busy}
            onClick={dismiss}
          >
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
