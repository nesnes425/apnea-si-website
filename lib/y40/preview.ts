import { headers } from "next/headers";

export function y40DeployPreview() {
  return process.env.VERCEL === "1" && process.env.VERCEL_ENV === "preview";
}

export async function localY40Preview() {
  if (process.env.NODE_ENV !== "development" || process.env.VERCEL ||
      process.env.Y40_LOCAL_PREVIEW !== "true") return false;
  const host = (await headers()).get("host") ?? "";
  return /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
}
