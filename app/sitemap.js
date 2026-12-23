import { SITE_URL } from "@/lib/site";

const LAST_MODIFIED = new Date("2026-12-23T00:00:00+07:00");

export default function sitemap() {
  return [
    { path: "/", changeFrequency: "weekly", priority: 1 },
    { path: "/register", changeFrequency: "weekly", priority: 0.9 },
    { path: "/terms", changeFrequency: "monthly", priority: 0.4 },
    { path: "/privacy", changeFrequency: "monthly", priority: 0.4 },
  ].map(({ path, changeFrequency, priority }) => ({
    url: path === "/" ? SITE_URL : `${SITE_URL}${path}`,
    lastModified: LAST_MODIFIED,
    changeFrequency,
    priority,
  }));
}
