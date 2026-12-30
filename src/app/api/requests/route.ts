import { handle, readBody } from "@/lib/api";
import { currentUser } from "@/lib/session";
import { createRequest, listRequests } from "@/services/requests";
import { createSchema } from "@/validations/schemas";

export function GET() {
  return handle(async () => listRequests(await currentUser()));
}

export function POST(request: Request) {
  return handle(async () => {
    const user = await currentUser();
    return createRequest(user, await readBody(request, createSchema));
  }, 201);
}
