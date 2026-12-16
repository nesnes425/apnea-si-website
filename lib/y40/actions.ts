"use server";

import { localY40Preview, y40DeployPreview } from "./preview";
import { callSheet, signup, type Status } from "./signup";

async function sheetConfig() {
  if (await localY40Preview()) {
    return { preview: true, url: "http://127.0.0.1:41740/", secret: "local-synthetic-preview-only-0000" };
  }
  // Development and deploy previews must never submit real applications.
  if (process.env.NODE_ENV !== "production" || process.env.Y40_LOCAL_PREVIEW === "true" ||
      (process.env.VERCEL && process.env.VERCEL_ENV !== "production")) return null;
  return {
    url: process.env.Y40_SCRIPT_URL?.trim() ?? "",
    secret: process.env.Y40_SCRIPT_SECRET?.trim() ?? "",
  };
}

export async function y40Availability(): Promise<Status> {
  if (y40DeployPreview()) return "open";
  const config = await sheetConfig();
  return config ? callSheet({ action: "availability" }, config) : "unavailable";
}

export async function submitY40(data: FormData): Promise<Status> {
  if (!(data instanceof FormData)) return "invalid";
  const parsed = signup.safeParse(Object.fromEntries(data));
  if (!parsed.success) return "invalid";
  if (y40DeployPreview()) {
    return parsed.data.email.endsWith("@example.invalid") ? "saved" : "invalid";
  }
  const config = await sheetConfig();
  if (!config) return "unavailable";
  const { fullName, email, program, comment } = parsed.data;
  if (config.preview && !email.endsWith("@example.invalid")) return "invalid";
  return callSheet({ action: "register", entry: { fullName, email, program, comment } }, config);
}
