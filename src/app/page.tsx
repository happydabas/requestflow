import { demoUsers } from "@/lib/demo-users";
import { requestStatuses } from "@/types/models";

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl space-y-8 px-6 py-16">
      <h1 className="text-3xl font-bold tracking-tight">Request Management System</h1>
      <section>
        <h2 className="mb-3 text-lg font-semibold">Demo users</h2>
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {demoUsers.map(({ id, role }) => (
            <li key={id} className="flex justify-between px-5 py-3">
              <code>{id}</code>
              <span className="text-slate-600">{role}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="mb-3 text-lg font-semibold">Request statuses</h2>
        <ul className="flex flex-wrap gap-2">
          {requestStatuses.map((status) => (
            <li key={status} className="rounded-full bg-indigo-100 px-3 py-1 text-sm text-indigo-900">
              {status}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
