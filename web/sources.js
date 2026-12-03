// Where a job came from: display name, two-letter badge, colour, and how "Pull more" works for it.
// pull: the engine source that can search deeper ("pull more"); null = it already reads that whole feed.
const KNOWN = {
  adzuna: { name: "Adzuna", mono: "Az", color: "#2E7D5B", pull: "adzuna" },
  jooble: { name: "Jooble", mono: "Jo", color: "#3460C8", pull: "jooble" },
  himalayas: { name: "Himalayas", mono: "Hi", color: "#5B4BC4", pull: "himalayas" },
  "amazon.jobs": { name: "Amazon Jobs", mono: "Am", color: "#C46A12", pull: "amazon_jobs" },
  remotive: { name: "Remotive", mono: "Rv", color: "#C2185B", pull: "remotive" },
  jobicy: { name: "Jobicy", mono: "Jy", color: "#00838F", pull: "jobicy" },
  themuse: { name: "The Muse", mono: "Mu", color: "#8E3B8E", pull: "themuse" },
  jobbank: { name: "Job Bank", mono: "JB", color: "#B23A3A", pull: "jobbank" },
  eluta: { name: "Eluta", mono: "El", color: "#2B7A9E", pull: "eluta" },
  weworkremotely: { name: "We Work Remotely", mono: "WW", color: "#37474F", pull: null },
  remoteok: { name: "RemoteOK", mono: "RO", color: "#455A64", pull: null },
  workingnomads: { name: "Working Nomads", mono: "WN", color: "#546E7A", pull: null },
  workday: { name: "Workday careers", mono: "Wd", color: "#2F5D8A", pull: null },
  greenhouse: { name: "Greenhouse careers", mono: "Gh", color: "#3B8A5A", pull: null },
  lever: { name: "Lever careers", mono: "Lv", color: "#4A4A4A", pull: null },
  ashby: { name: "Ashby careers", mono: "As", color: "#5C5470", pull: null },
  smartrecruiters: { name: "SmartRecruiters", mono: "SR", color: "#2D6A7A", pull: null },
  workable: { name: "Workable careers", mono: "Wk", color: "#3D7368", pull: null },
  manual: { name: "Added by you", mono: "+", color: "#6B6B6B", pull: null },
  // Google for Jobs (JSearch) publishers
  linkedin: { name: "LinkedIn", mono: "in", color: "#1F5F99", pull: "jsearch", via: "Google Jobs" },
  indeed: { name: "Indeed", mono: "In", color: "#2948A8", pull: "jsearch", via: "Google Jobs" },
  glassdoor: { name: "Glassdoor", mono: "Gd", color: "#2F7D3B", pull: "jsearch", via: "Google Jobs" },
  ziprecruiter: { name: "ZipRecruiter", mono: "Zr", color: "#3E7A2E", pull: "jsearch", via: "Google Jobs" },
  monster: { name: "Monster", mono: "Mo", color: "#6A3FA0", pull: "jsearch", via: "Google Jobs" },
};

const PALETTE = ["#5A6B7D", "#6D5A7D", "#5A7D6B", "#7D6B5A", "#5A707D", "#7D5A66"];

function pretty(key) {
  const k = String(key || "").replace(/\.(com|net|org|ca|io)$/i, "").replace(/[-_.,]+/g, " ").trim();
  return k ? k.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 22) : "Web";
}

/** Metadata for a job's source. Unknown names come from Google for Jobs (JSearch) publishers. */
export function sourceInfo(src) {
  const key = String(src || "").toLowerCase();
  if (KNOWN[key]) return { key, ...KNOWN[key] };
  const name = pretty(key);
  const words = name.split(" ");
  const mono = (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).replace(/^./, (c) => c.toUpperCase());
  let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { key, name, mono, color: PALETTE[h % PALETTE.length], pull: key === "imported" ? null : "jsearch", via: "Google Jobs" };
}

/** Sources present in a list of jobs, most jobs first. */
export function sourcesIn(jobs) {
  const n = {};
  for (const j of jobs) n[(j.source || "web").toLowerCase()] = (n[(j.source || "web").toLowerCase()] || 0) + 1;
  return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([key, count]) => ({ ...sourceInfo(key), count }));
}

/** Names of the engine sources that "Pull more" is on for, with the date it ends. */
export function pulling(search) {
  const now = new Date().toISOString();
  return Object.fromEntries(Object.entries(search?.pull_more || {}).filter(([, until]) => String(until) > now));
}

export const PULL_LABEL = {
  adzuna: "Adzuna", jooble: "Jooble", himalayas: "Himalayas", amazon_jobs: "Amazon Jobs", remotive: "Remotive", jobicy: "Jobicy",
  themuse: "The Muse", jobbank: "Job Bank", eluta: "Eluta", jsearch: "Google Jobs (LinkedIn, Indeed, Glassdoor…)",
};
