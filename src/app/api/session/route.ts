import { handle, readBody } from "@/lib/api";
import { currentUser, selectUser } from "@/lib/session";
import { sessionSchema } from "@/validations/schemas";

export function GET() {
  return handle(currentUser);
}

export function POST(request: Request) {
  return handle(async () => {
    const { userId } = await readBody(request, sessionSchema);
    return selectUser(userId);
  });
}
