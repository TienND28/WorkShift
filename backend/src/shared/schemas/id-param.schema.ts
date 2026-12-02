import z from "zod";

export const idParamSchema = (key = "id") =>
  z.object({
    params: z.object({
      [key]: z.string().uuid("Mã định danh không hợp lệ"),
    }),
  });
