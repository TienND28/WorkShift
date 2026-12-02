import type { Dispatch, SetStateAction } from "react";
import { useOutletContext } from "react-router-dom";
import type { Application, Job, WorkerDetails } from "./review-data";

export type ReviewMessage = {
  id: string;
  sender: "worker" | "employer";
  content: string;
};

export type ReviewState = {
  jobs: Job[];
  setJobs: Dispatch<SetStateAction<Job[]>>;
  applications: Application[];
  setApplications: Dispatch<SetStateAction<Application[]>>;
  messages: Record<string, ReviewMessage[]>;
  setMessages: Dispatch<SetStateAction<Record<string, ReviewMessage[]>>>;
  profiles: Record<string, WorkerDetails>;
  setProfiles: Dispatch<SetStateAction<Record<string, WorkerDetails>>>;
  selection: { jobId: string; shifts: string[] } | null;
  setSelection: Dispatch<SetStateAction<ReviewState["selection"]>>;
};

export const useReview = () => useOutletContext<ReviewState>();
