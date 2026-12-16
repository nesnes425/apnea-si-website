"use server";

import { localY40Preview, y40DeployPreview } from "./preview";
import { availability, register, signup, type Status } from "./signup";

function isLive() {
  return process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production" &&
    process.env.Y40_LOCAL_PREVIEW !== "true";
}

export async function y40Availability(): Promise<Status> {
  if (y40DeployPreview() || await localY40Preview()) return "open";
  return isLive() ? availability() : "unavailable";
}

export async function submitY40(data: FormData): Promise<Status> {
  if (!(data instanceof FormData)) return "invalid";
  const parsed = signup.safeParse(Object.fromEntries(data));
  if (!parsed.success) return "invalid";
  if (y40DeployPreview() || await localY40Preview()) {
    return parsed.data.email.endsWith("@example.invalid") ? "saved" : "invalid";
  }
  return isLive() ? register(parsed.data) : "unavailable";
}
