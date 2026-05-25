import type { UserProfile } from "../auth/types";

export type { UserProfile };

/** Error shape returned by the API backend. */
export interface ApiError {
  message: string;
  status: number;
  detail?: string;
}
