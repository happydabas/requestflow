"use client";
import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { client } from "@/lib/client";
import { demoUsers } from "@/lib/demo-users";
import type { User } from "@/types/models";
import { Avatar, Brand, names, Retry, Skeleton } from "@/components/common";
import Workspace from "@/components/workspace";
import type { ApiError } from "@/lib/api-error";

export default function Home() {
  const [user, setUser] = useState<User>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    client
      .session()
      .then((u) => {
        if (active) setUser(u);
      })
      .catch((e: ApiError) => {
        if (active && e.status !== 401) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  async function select(id: string) {
    setUser(undefined);
    setLoading(true);
    setError("");
    try {
      setUser(await client.select(id));
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setLoading(false);
    }
  }
  function retry() {
    setError("");
    setLoading(true);
    setAttempt((n) => n + 1);
  }
  if (user)
    return (
      <Workspace
        key={user.id}
        user={user}
        select={select}
        expire={() => {
          setUser(undefined);
          setError("Your demo session has expired. Select a user to continue.");
        }}
      />
    );
  return (
    <main className="welcome">
      <section>
        <Brand />
        {loading ? (
          <Skeleton />
        ) : (
          <>
            <h1>Choose a demo user</h1>
            <p>Select a profile to explore the request workflow.</p>
            {error && <Retry message={error} retry={retry} />}
            <div className="choices">
              {demoUsers.map((u) => (
                <button key={u.id} onClick={() => select(u.id)}>
                  <Avatar id={u.id} />
                  <span>
                    {names[u.id]}
                    <small>{u.role}</small>
                  </span>
                  <ChevronRight />
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
