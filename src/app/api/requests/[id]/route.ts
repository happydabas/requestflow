import { handle, readBody } from "@/lib/api";
import { currentUser } from "@/lib/session";
import { deleteRequest, editRequest, getRequest } from "@/services/requests";
import { editSchema, emptySchema } from "@/validations/schemas";

type Context = { params: Promise<{ id: string }> };

export function GET(_request: Request, context: Context) {
  return handle(async () => getRequest(await currentUser(), (await context.params).id));
}

export function PATCH(request: Request, context: Context) {
  return handle(async () => {
    const user = await currentUser();
    const { id } = await context.params;
    return editRequest(user, id, await readBody(request, editSchema));
  });
}

export function DELETE(request: Request, context: Context) {
  return handle(async () => {
    const user = await currentUser();
    const { id } = await context.params;
    await readBody(request, emptySchema);
    deleteRequest(user, id);
  }, 204);
}
