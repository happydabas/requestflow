import { cookies } from "next/headers";
import { ApiError } from "./api-error";
import { demoUsers } from "./demo-users";

const cookieName = "demo-user";

export async function currentUser() {
  const id = (await cookies()).get(cookieName)?.value;
  const user = demoUsers.find((user) => user.id === id);
  if (!user) {
    throw new ApiError(401, "INVALID_SESSION", "Select a demo user first.");
  }
  return user;
}

export async function selectUser(id: string) {
  const user = demoUsers.find((user) => user.id === id);
  if (!user) {
    throw new ApiError(400, "INVALID_USER", "Unknown demo user.", {
      userId: ["Choose a predefined demo user."],
    });
  }
  (await cookies()).set(cookieName, user.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
  });
  return user;
}
