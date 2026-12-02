import { apiClient } from "@/lib/api/client";
import type { ApplicationListResult, ApplicationStatus } from "@/features/applications/types/application.types";

export const applicationApi = {
  listMine(params: { page?: number; limit?: number; status?: ApplicationStatus } = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set("page", String(params.page));
    if (params.limit) query.set("limit", String(params.limit));
    if (params.status) query.set("status", params.status);
    return apiClient<ApplicationListResult>(`/applications/mine?${query.toString()}`, { method: "GET" });
  },
};
