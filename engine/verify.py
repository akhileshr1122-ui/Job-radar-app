"""Is a listed job still open? Look for it on the company's own career site.

Job boards like Adzuna and Jooble keep showing postings long after the employer took them down, and their links are
paid click-tracking links, so we never open them to check. Instead we compare with the company career boards Job Radar
already reads (Greenhouse, Lever, Ashby, SmartRecruiters, Workable read whole; Workday and Amazon only what matched).

  company    the same job is on the company's career site (with a direct link)
  not_found  we read that company's whole career board and the job isn't there: probably filled or closed
  unchecked  the company's career site isn't one we can read
"""
import re

FULL_BOARDS = {"greenhouse", "lever", "ashby", "smartrecruiters", "workable"}  # we read every posting on these
CAREER = FULL_BOARDS | {"workday", "amazon.jobs"}
LABEL = {"greenhouse": "Greenhouse", "lever": "Lever", "ashby": "Ashby", "smartrecruiters": "SmartRecruiters",
         "workable": "Workable", "workday": "Workday", "amazon.jobs": "Amazon Jobs"}
SUFFIX = re.compile(r"\b(inc|incorporated|ltd|limited|llc|llp|corp|corporation|co|company|plc|gmbh|group|holdings|the|canada|usa|us)\b\.?")
LEVEL = re.compile(r"\b(senior|sr|junior|jr|lead|principal|associate|i|ii|iii|iv|remote|hybrid|onsite|on site|contract|temporary|full time|part time|ft|pt)\b")


def company_key(name):
    """'Shopify Inc.' -> 'shopify'; 'Real Mushrooms Canada Ltd' -> 'realmushrooms'. Also the shape of an ATS slug."""
    n = SUFFIX.sub(" ", (name or "").lower().replace("&", " and "))
    return re.sub(r"[^a-z0-9]", "", n)


def slug_candidates(name):
    """Board slugs a company might use: 'Real Mushrooms' -> realmushrooms, real-mushrooms."""
    n = SUFFIX.sub(" ", (name or "").lower().replace("&", " and "))
    words = re.findall(r"[a-z0-9]+", n)
    if not words:
        return []
    out = ["".join(words), "-".join(words)]
    return [s for s in dict.fromkeys(out) if 2 < len(s) <= 40]


def title_tokens(title):
    t = re.sub(r"\(.*?\)|\[.*?\]", " ", (title or "").lower()).replace("e-commerce", "ecommerce").replace("&", " and ")
    t = LEVEL.sub(" ", t)
    return {w for w in re.findall(r"[a-z0-9+#]+", t) if w not in {"and", "of", "the", "for", "to", "in", "at", "a", "-"}}


def same_title(a, b):
    ta, tb = title_tokens(a), title_tokens(b)
    if not ta or not tb:
        return False
    if (ta <= tb or tb <= ta) and min(len(ta), len(tb)) >= 2:
        return True
    return len(ta & tb) / len(ta | tb) >= 0.6


def build_index(pool_jobs, report=None):
    """Company -> career-site postings, plus the set of companies whose whole board we read."""
    index, full = {}, {}
    for j in pool_jobs:
        src = (j.get("source") or "").lower()
        if src not in CAREER:
            continue
        key = company_key(j.get("company"))
        if not key:
            continue
        index.setdefault(key, []).append((j.get("title") or "", j.get("apply_url") or j.get("url") or "", src))
        if src in FULL_BOARDS:
            full[key] = LABEL[src]
    for entry in (report or {}).get("ats_boards_found", []) or []:  # "greenhouse:acme-corp": a board we read, even if empty today
        ats, _, slug = str(entry).partition(":")
        if ats in FULL_BOARDS and slug:
            full.setdefault(re.sub(r"[^a-z0-9]", "", slug.lower()), LABEL[ats])
    return index, full


def check(job, index, full):
    src = (job.get("source") or "").lower()
    if src in CAREER:
        return {"state": "company", "via": LABEL.get(src, src), "url": job.get("apply_url") or job.get("url") or ""}
    key = company_key(job.get("company"))
    for title, url, s in index.get(key, []):
        if same_title(job.get("title"), title):
            return {"state": "company", "via": LABEL.get(s, s), "url": url}
    if key and key in full:
        return {"state": "not_found", "via": full[key]}
    return {"state": "unchecked"}


def companies_to_check(jobs, limit=300):
    """Board slugs to try for companies found on job boards, so their own career site gets read next time."""
    out = []
    for j in jobs:
        if (j.get("source") or "").lower() not in CAREER:
            out += slug_candidates(j.get("company"))
    return list(dict.fromkeys(out))[:limit]
