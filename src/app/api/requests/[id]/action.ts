import { handle, readBody } from "@/lib/api";
import { currentUser } from "@/lib/session";
import { transitionRequest, type Action } from "@/services/requests";
import { emptySchema } from "@/validations/schemas";

export function actionHandler(action: Action) {
  return (request: Request, context: { params: Promise<{ id: string }> }) =>
    handle(async () => {
      const user = await currentUser();
      const { id } = await context.params;
      await readBody(request, emptySchema);
      return transitionRequest(user, id, action);
    });
}
