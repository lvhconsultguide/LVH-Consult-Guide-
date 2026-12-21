# One-page checklist for whoever looks after the app

Everything costs **$0** and lives under **`lvhconsultguide@gmail.com`**. Longer explanations: [HANDOVER.md](../HANDOVER.md).

## What runs by itself

| When | What | You hear about it if it fails |
|---|---|---|
| Every Monday ~06:00 | **Weekly sync**: copies the Word guide, checks it, publishes it | "Sync failed" issue + email |
| Every morning ~07:17 | **Learn words**: adds word fixes reported by 2+ phones, and missed-search words 2 people agree on, to the app | Failed Action email |
| Every 3 hours | **Uptime check**: site, guide data, Tidy with AI, shared learning | "Site down" issue + email (closes itself when fixed) |
| Every push | **CI** tests, then Vercel publishes | Failed Action email |

## Your routine

**Every week (2 min)**
- [ ] Read emails in `lvhconsultguide@gmail.com`: correction reports, "Sync failed", "Site down".
- [ ] Forward correction reports to the guide's author if they're about the guide's content.

**Every month (5 min)**
- [ ] Open the app on your phone: search a specialty, tap a number, try Prepare your call.
- [ ] Glance at the [search-misses issue](https://github.com/lvhconsultguide/LVH-Consult-Guide-/issues?q=label%3Asearch-misses): what people searched for and couldn't find. A wrong one: delete its comments and run **Learn words**. A good one you want now: add it to `SEARCH_ALIASES` in `site/app.js` (or ask an AI tool to).
- [ ] Glance at the [learned-words issue](https://github.com/lvhconsultguide/LVH-Consult-Guide-/issues/2). If a fix looks wrong, delete its comments and run **Actions → Learn words → Run workflow**.

**When GitHub emails "token expiring"**
- [ ] Make a new fine-grained token (repository `LVH-Consult-Guide-` only, **Issues: Read and write**), put it in Vercel → Environment Variables → `LEARN_GITHUB_TOKEN`, then Redeploy.

**Every January handover (10 min)**: HANDOVER.md section 9.

## If something breaks

| Email / issue says | What it means | What to do |
|---|---|---|
| Sync failed: … | The Word file couldn't be read or failed a check. The site keeps last week's copy. | HANDOVER.md section 4, then run **Weekly sync** by hand |
| Home page didn't load / guide.json didn't load | Vercel is down or the last deploy broke | Vercel dashboard → Deployments → open the last good one → **Promote** (instant rollback) |
| The guide was last synced N days ago | The Monday sync has stopped | GitHub → Actions → Weekly sync: open the red run, or run it by hand |
| Tidy with AI is not ready | `GEMINI_API_KEY` missing or revoked | New free key at aistudio.google.com → Vercel env var → Redeploy |
| Shared learning is not ready | `LEARN_GITHUB_TOKEN` expired | Make a new token (above) → Vercel → Redeploy. Phones still learn for themselves meanwhile |
| A wrong phone number or clinical detail | The guide itself | Tell the guide's author; the app copies the guide word for word |
| A bad automatic word fix | A learnt fix | Delete its comments on the learned-words issue → run **Learn words**. On one phone: About → Forget learnt words |

## Where things are

| What | Where |
|---|---|
| Live app | https://lvh-consult-guide.vercel.app |
| Word guide | Google Drive (file id `1azyiwWv6TG8F8QMOVBx5d8PVb4TnA756`), shared with the robot as Viewer |
| Code, Actions, issues | https://github.com/lvhconsultguide/LVH-Consult-Guide- |
| Hosting and keys | Vercel project `lvh-consult-guide` → Settings → Environment Variables (`GEMINI_API_KEY`, `LEARN_GITHUB_TOKEN`) |
| Correction form + sheet | Google Form / Sheet "LVH Consult Guide: report a correction" |
| Changing code | Any AI coding tool: "Read AGENTS.md first, then make this change." |
