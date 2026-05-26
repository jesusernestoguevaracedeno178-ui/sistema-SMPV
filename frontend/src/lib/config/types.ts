import type { UserProfile } from "../auth/types";

export type { UserProfile };

/** Error shape returned by the API backend. */
export interface ApiError {
  message: string;
  status: number;
  detail?: string;
}

/** User preferences for theme and font size. */
export interface UserPreferences {
  theme: "dark" | "light";
  font_size: "small" | "normal" | "large";
}
