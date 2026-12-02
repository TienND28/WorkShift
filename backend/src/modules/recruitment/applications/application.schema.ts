import { z } from "zod";
import { ApplicationStatus } from "../../../shared/enums/applicationStatus.enum.js";

export const listMyApplicationsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    status: z.enum(ApplicationStatus).optional(),
  }),
});
