import { z } from "zod";
import { idSchema } from "../../shared/schemas/id.schema.js";

export const listPositionsQuerySchema = z.object({
  query: z.object({
    industryId: idSchema.optional(),
  }),
});
