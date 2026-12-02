export type ApplicationStatus =
  | "PENDING"
  | "SHORTLISTED"
  | "ACCEPTED"
  | "REJECTED"
  | "WITHDRAWN"
  | "EXPIRED";

export type AppliedShift = {
  _id: string;
  date: string;
  startTime: string;
  endTime: string;
  salary: number;
  status: string;
  isOpen: boolean;
};

export type WorkerApplication = {
  id: string;
  organizationId: { _id: string; name: string; logoUrl?: string; logo?: string };
  jobPostingId: {
    _id: string;
    title: string;
    location?: { address?: string };
    status: string;
    publishedAt?: string;
  };
  workerId: string;
  conversationId: string | null;
  chatMessageId: string | null;
  shiftDateIds: AppliedShift[];
  status: ApplicationStatus;
  appliedAt: string;
  decidedAt: string | null;
  expiredAt: string | null;
  withdrawnAt: string | null;
};

export type ApplicationListResult = {
  items: WorkerApplication[];
  total: number;
  page: number;
  limit: number;
};
