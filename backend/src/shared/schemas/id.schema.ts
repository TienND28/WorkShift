import { z } from "zod";

export const idSchema = z.string().uuid("Mã định danh không hợp lệ");
