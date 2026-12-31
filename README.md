# Get Fit Athletic Club

Redesign of [getfitathleticclub.com](https://getfitathleticclub.com/). One conversion-focused home page built on BYQ Supply's Fit Trainer sections, recoloured to the club's blue, green and navy.

- Next.js 16 (App Router, static export) and Tailwind CSS v4
- GSAP ScrollTrigger and SplitText for motion, Lenis for smooth scroll
- Styled scrollbars, scroll progress bar, reduced-motion support
- Dark and light mode. Light is the default; the toggle in the header remembers the visitor's choice. Light values are the `html[data-theme='light']` block in `app/globals.css`

## Run it

```bash
npm install
ADMIN_PASSWORD=pick-something npm run dev   # http://localhost:3000, admin at /admin
```

With no `DATABASE_URL`, local dev uses an embedded Postgres in `.data/`, so there is nothing to set up.

## Hosting

The site runs on Vercel. It needs two things in the project's environment:

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | Postgres connection string. Vercel sets it when a Neon database is attached to the project. Tables are created on first use. |
| `ADMIN_PASSWORD` | The password for `/admin`. Set it in Vercel, never in the repo. |

## What the server does

- **Join popup.** Pricing buttons open a popup that asks for location, name and email, saves the lead, then sends the visitor to the purchase link for that location and plan. If the database is down the visitor is still sent on.
- **Signup links.** The club's four ABC links are built in as defaults (`lib/signup.ts`). Links saved in the admin panel under Signup links take over.
- **Analytics.** First-party and cookieless: page views, sources, clicks and scroll depth. No IP address is stored, and Do Not Track and Global Privacy Control are honoured.
- **Admin panel** at `/admin`: overview and funnel, leads with CSV export, click heatmap, class schedule builder, signup links.
- **Class schedule** at `/schedule`: a week view with real dates, an intensity filter, closures and a class guide. The built-in data is the club's December 2026 calendar (`lib/schedule.ts`). Saving in the admin builder replaces it.
- **Training and trial requests**: the Smart Start and Kickstarter buttons open a slide-out form, and the 3-day pass form saves on the site. All three land in the `requests` table (Admin, Leads). If a request cannot be saved, the visitor is sent to the club's old WordPress form for the same thing.
- **Menu**: the bar shows the logo, Class schedule, the two buttons and a Menu button on every screen size. The Menu button opens a full-screen menu (`components/sections/Navbar.tsx`) with the section links, a photo per link, address, phone and secondary links. On smaller screens the schedule link and buttons move into that menu.
- **Contact and careers** at `/contact` and `/careers`, with on-site forms that land in Admin, Leads. Old WordPress addresses (`/contact-us`, `/trial-pass`, ...) redirect to the matching place here (`next.config.ts`).
- **Admin plans**: the panel has a left nav. The base plan includes Analytics, Class schedule and Join links. Leads, Campaigns and Subscribers show a locked screen until the plan is raised: set `ADMIN_PLAN=full`, or `ADMIN_UNLOCK=leads,campaigns` to unlock by name. `UPGRADE_URL` (a payment link or a mailto) is where the Upgrade button goes. The lock is enforced on the server (`lib/plan.ts`, `lib/server/plan.ts`).
- **Schedule PDF** at `/schedule/pdf`: a two-page branded PDF built from the live schedule each time it is downloaded: the week on page 1, the class guide (`CLASS_TYPES` in `lib/schedule.ts`) on page 2 (`lib/server/schedulePdf.ts`).
- **Schedule emails**: the signup on `/schedule` saves to the `subscribers` table. Admin, Subscribers has the list and a CSV with each person's unsubscribe link (`/unsubscribe?token=`). Nothing sends email yet; that needs a mail service.
- **Campaigns**: Admin, Campaigns makes tracked links (`utm_campaign`) and shows visitors, popup opens, leads and checkouts per campaign.
- **Real time**: Admin, Real time shows who is on the site now, the last 30 minutes and a live activity feed (refreshes every 5 seconds).

## Where things live

| What | Where |
| --- | --- |
| Every fact, price, link and line of list copy | `lib/site.ts` |
| Brand colours, fonts, scrollbar | `app/globals.css` |
| Smooth scroll and scroll reveals | `components/Motion.tsx` |
| Database, admin sign-in | `lib/server/` |
| Server routes | `app/api/` |
| Admin panel | `app/admin/page.tsx` |
| Join popup, tracking | `components/JoinModal.tsx`, `components/Tracker.tsx` |
| Page sections, in order | `app/page.tsx`, `components/sections/` |

## Before launch

1. **Trial form.** Set `NEXT_PUBLIC_TRIAL_FORM_ENDPOINT` to a form handler that accepts a JSON POST (CRM webhook, Formspree, etc.). Until then, submitting sends the visitor to the existing trial pass page.
2. **Photos.** The hero, trial and class photos in `public/photos` are AI-generated mood imagery, not pictures of the club. Originals are in the Figma file "GFAC site photos". Trainer headshots are real and still load from the current WordPress media library, so copy those into `public/` before the old site is retired.
3. **Join links.** Confirm the Premier monthly ABC link with the club. The one supplied differs from the one the old WordPress site used.
4. **Logo.** The header uses a type wordmark because the current logo is dark blue and built for a white background. Drop in a reversed logo when there is one.
5. **Hours.** The current site lists no opening hours, so none are shown.
