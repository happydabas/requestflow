import { z } from "zod";

const requiredText = z.string("Expected a string.").trim().min(1, "Cannot be blank.");

export const sessionSchema = z.strictObject({ userId: requiredText });
export const createSchema = z.strictObject({
  title: requiredText,
  description: requiredText,
});
export const editSchema = createSchema.partial().refine(
  (fields) => Object.keys(fields).length > 0,
  "Provide a title or description.",
);
export const emptySchema = z.strictObject({});
