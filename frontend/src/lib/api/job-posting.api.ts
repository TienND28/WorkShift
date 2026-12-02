import type {
  HomeJob,
  ShiftDetail,
} from "@/features/home/components/HomeJobCard";
import { apiClient, apiUpload } from "@/lib/api/client";

export type GenderRequirement = "MALE" | "FEMALE" | "OTHER" | "ANY";
export type JobPostingStatus = "DRAFT" | "PUBLISHED" | "CLOSED" | "EXPIRED";

export type CreateJobPostingPayload = {
  title: string;
  description?: string;
  location?: {
    provinceId?: string;
    districtId?: string;
    wardId?: string;
    address?: string;
  };
  requirements?: string;
  benefits?: string;
  deadline?: string;
};

export type JobPosting = {
  id: string;
  organizationId: string;
  posterId: string;
  title: string;
  description: string | null;
  location: CreateJobPostingPayload["location"];
  requirements: string | null;
  benefits: string | null;
  deadline: string | null;
  status: JobPostingStatus;
  publishedAt: string | null;
  closedAt: string | null;
  viewCount: number;
  applicationCount: number;
  createdAt: string;
  updatedAt: string;
};

export type PostingJob = {
  id: string;
  jobPostingId: string;
  positionId: string;
  organizationPositionId: string | null;
  position: { id?: string; code?: string; name?: string } | null;
  title: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
};

export type AddJobsPayload = {
  jobs: Array<{
    positionId: string;
    organizationPositionId?: string;
    title: string;
    description?: string;
    sortOrder?: number;
  }>;
};

export type CreateShiftTemplatePayload = {
  name?: string;
  weekdays: number[];
  startTime: string;
  endTime: string;
  salary: number;
  slotsPerShift: number;
  genderRequirement: GenderRequirement;
  effectiveFrom: string;
  effectiveTo: string;
};

export type ShiftTemplate = CreateShiftTemplatePayload & {
  id: string;
  jobId: string;
  isActive: boolean;
};

export interface ShiftSlot {
  id: string;
  shiftDateId: string;
  slotNumber: number;
  status: "AVAILABLE" | "RESERVED" | "ASSIGNED" | "COMPLETED" | "CANCELLED";
  workerId: string | null;
  applicationId: string | null;
  assignedBy: string | null;
  assignedAt: string | null;
  agreedSalary: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export type PublicJobSearchParams = {
  search?: string;
  position?: string;
  province?: string;
  urgent?: boolean;
  page?: number;
  limit?: number;
};

export type PublicJobSearchResult = {
  items: HomeJob[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export const jobPostingApi = {
  create(organizationId: string, payload: CreateJobPostingPayload) {
    return apiClient<JobPosting>(
      `/organizations/${organizationId}/job-postings`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  },

  addJobs(organizationId: string, postingId: string, payload: AddJobsPayload) {
    return apiClient<PostingJob[]>(
      `/organizations/${organizationId}/job-postings/${postingId}/jobs`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  },

  createShiftTemplate(
    organizationId: string,
    postingId: string,
    jobId: string,
    payload: CreateShiftTemplatePayload,
  ) {
    return apiClient<ShiftTemplate>(
      `/organizations/${organizationId}/job-postings/${postingId}/jobs/${jobId}/shift-templates`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  },

  generateShiftDates(
    organizationId: string,
    postingId: string,
    jobId: string,
    templateId: string,
    autoGenerateSlots = true,
  ) {
    return apiClient<{
      generated: number;
      created: number;
      updated: number;
      autoGenerateSlots: boolean;
    }>(
      `/organizations/${organizationId}/job-postings/${postingId}/jobs/${jobId}/shift-templates/${templateId}/dates/generate`,
      {
        method: "POST",
        body: JSON.stringify({ autoGenerateSlots }),
      },
    );
  },

  publish(organizationId: string, postingId: string) {
    return apiClient<JobPosting>(
      `/organizations/${organizationId}/job-postings/${postingId}/publish`,
      { method: "POST" },
    );
  },

  close(organizationId: string, postingId: string) {
    return apiClient<JobPosting>(
      `/organizations/${organizationId}/job-postings/${postingId}/close`,
      { method: "POST" },
    );
  },

  delete(organizationId: string, postingId: string) {
    return apiClient<{ success: boolean }>(
      `/organizations/${organizationId}/job-postings/${postingId}`,
      { method: "DELETE" },
    );
  },

  list(organizationId: string, status?: JobPostingStatus) {
    const url = `/organizations/${organizationId}/job-postings${
      status ? `?status=${status}` : ""
    }`;
    return apiClient<JobPosting[]>(url, {
      method: "GET",
    });
  },

  getDetail(organizationId: string, postingId: string) {
    return apiClient<
      JobPosting & {
        jobs: PostingJob[];
        shiftTemplates: ShiftTemplate[];
        shiftDates: ShiftDetail[];
      }
    >(`/organizations/${organizationId}/job-postings/${postingId}`, {
      method: "GET",
    });
  },

  updateShiftDate(
    organizationId: string,
    postingId: string,
    shiftDateId: string,
    payload: {
      totalSlots?: number;
      assignedCount?: number;
      salary?: number;
      genderRequirement?: string;
    },
  ) {
    return apiClient<ShiftDetail>(
      `/organizations/${organizationId}/job-postings/${postingId}/shift-dates/${shiftDateId}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
    );
  },

  listSlots(organizationId: string, postingId: string, shiftDateId: string) {
    return apiClient<ShiftSlot[]>(
      `/organizations/${organizationId}/job-postings/${postingId}/shift-dates/${shiftDateId}/slots`,
      { method: "GET" },
    );
  },

  getFeed() {
    return apiClient<HomeJob[]>("/job-postings/feed", {
      method: "GET",
    });
  },

  searchPublic(params: PublicJobSearchParams, signal?: AbortSignal) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") query.set(key, String(value));
    });
    return apiClient<PublicJobSearchResult>(
      `/job-postings/search?${query.toString()}`,
      {
        method: "GET",
        skipAuth: true,
        ...(signal ? { signal } : {}),
      },
    );
  },

  getPublicDetail(postingId: string) {
    return apiClient<HomeJob & { viewCount: number }>(
      `/job-postings/${postingId}`,
      {
        method: "GET",
      },
    );
  },

  importSchedule(organizationId: string, file: File) {
    const formData = new FormData();
    formData.append("file", file);
    return apiUpload<{
      dates: string[];
      rows: Array<{
        id: string;
        positionId: string;
        startTime: string;
        endTime: string;
        salary: number;
        cells: Record<string, { any: number; male: number; female: number }>;
      }>;
    }>(
      `/organizations/${organizationId}/job-postings/import-schedule`,
      formData,
    );
  },
};
