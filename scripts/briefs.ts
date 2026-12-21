// Owner-supplied case studies. Each entry in a section is a paragraph with an optional bold lead.
export const briefs = [
  {
    title: "Nimmart",
    tagline: "A Nigerian marketplace where buyers and sellers agree on custom orders and payment is held in escrow until delivery.",
    stack: ["Next.js","TypeScript","Tailwind CSS","Node.js","Express.js","PostgreSQL","Prisma","Paystack","Cloudinary","Docker"],
    live: "https://nimmart.com/",
    problem: [
      "A custom order can start in a chat, with the price in one message and the delivery date in another. When the item arrives, it can be hard to say what both sides agreed to. Nimmart keeps the proposal, payment and delivery confirmation together so both sides can refer back to the same agreement.",
    ],
    audience: [
      "Buyers paying in naira through Paystack, verified sellers running their own storefronts, and admins who verify sellers, manage categories and resolve disputes.",
    ],
    architecture: [
      "A Next.js storefront and an Express API in TypeScript, backed by PostgreSQL through Prisma and deployed on Railway. Payments run through Paystack. Every money movement (capture, release, commission, wallet credit, payout) is written as a ledger row next to an order status event, so a balance can be traced back to the events that produced it.",
      "Authentication is an email one-time code with an HttpOnly JWT cookie. A scheduled job inside the API completes orders whose confirmation window has expired.",
    ],
    decisions: [
      "**Money moves only on confirmed events.** A successful Paystack payment writes an escrow capture and nothing else. The seller’s wallet is credited only when the buyer confirms delivery or the three-day window expires, and the release runs as one transaction: escrow release entry, commission entry, wallet credit of the order total minus 10%, and the completion event. Sellers can move an order as far as awaiting confirmation, but can never mark it delivered or complete.",
      "**Disputes act as a brake on the money.** An open dispute blocks release and excludes the order from auto-completion, and a seller is flagged when three disputes are opened against them inside a rolling 30 days. High-value disputes are handled against an admin-editable threshold (₦100,000 by default). Resolving a dispute can complete the order through the same release service, so there is one path for moving money, not two.",
      "**One payment path.** The verify endpoint and the Paystack webhook share the same capture logic. The webhook route is mounted before JSON parsing so its signature can be verified against the raw request body. Custom orders skip the cart but reuse the same checkout, verification and capture code.",
      "**Custom orders live inside the conversation.** A seller posts a proposal with the specification, price and production time, and it renders as a card in the chat. The buyer accepts and pays from the card, and the resulting order links back to the proposal. Sellers can edit a proposal until it’s accepted, and buyers can reject it. Messaging polls every five seconds because nothing in the first release justified the complexity of realtime infrastructure. The interface offers no phone number or external contact option on purpose.",
      "**Shipping rules enforced by the system.** Sellers set a fee for each of six regions, or mark a region as not served, and Ready-Made products can’t be published until all six are set. At checkout the region comes from the delivery address, so the fee can’t be chosen by the buyer, and pickup carries no fee. Returns follow fault rules: within seven days of completion, with the return shipping payer decided by the reason.",
    ],
    challenges: [
      "**Login worked locally and failed in production.** It looked like CORS and wasn’t. The frontend was calling Railway’s private hostname, which a visitor’s browser can’t resolve. And because the site and the API live on different domains, the auth cookie needed `SameSite=None; Secure` to be sent at all. The fix was the public API URL, those cookie settings in production, and matching CORS and frontend origins. That experience is why I now proxy `/api` through the tenant’s own host in Eval Hive.",
      "**Money that can fail halfway.** A payout reserves wallet funds, then starts a Paystack transfer. Webhooks for success, failure and reversal reconcile the result, and failed or reversed transfers refund the reserved amount. A transfer that needs an OTP is rejected and refunded instead of left pending. Seller bank details are verified before they’re saved, with the account name resolved from Paystack rather than typed in.",
      "**Choosing app logic over a database constraint.** Adding a unique link between proposals and orders made Prisma warn about data loss on the live database, so I enforced it in the service. Only proposals still in the proposed state can be checked out. It works, but a database constraint would be stronger, and it’s on the list for when there’s a safe migration path.",
    ],
    results: [
      "The full order lifecycle works end to end: storefronts and a catalog with sub-categories, cart and checkout through Paystack (card, bank, USSD, bank transfer and QR), custom-order negotiation, fulfillment with tracking, escrow release into a seller wallet with automated payouts, verified-purchase reviews (one per completed order), disputes, returns and an admin console.",
      "Each phase passed type checks and production builds and shipped with a manual test script.",
      "Automated tests are the next gap, starting with the escrow release and webhook paths. Refund money movement through Paystack is out of scope for v1, so return approvals are tracked operationally.",
    ],
    metrics: [
      {"label":"Buyer confirmation window","value":"3 days","note":"Open disputes pause release"},
      {"label":"Platform commission","value":"10%","note":"Recorded at escrow release"},
      {"label":"Shipping regions","value":"6","note":"Sellers set fees by region"},
    ],
  },
  {
    title: "Eval Hive",
    tagline: "An assessment workspace for independent educators: question banks, timed exams, hybrid grading and controlled result release.",
    stack: ["Next.js","Node.js","Express.js","PostgreSQL","Prisma","Cloudinary"],
    live: "https://evalhive.ng/",
    application: "https://app.evalhive.ng/",
    problem: [
      "Eval Hive began as a school product built around academic sessions, terms and class levels. Independent tutors and small organizations don’t work that way. A tutor needs to get an assessment to a cohort, mark written, file and link answers next to auto-marked multiple choice, and release results on their own schedule. I rebuilt it from the data model up for that.",
    ],
    audience: [
      "Independent tutors and organizations running assessments for groups of learners. Tutors write and mark, organization admins manage people and review integrity signals, and students sit timed attempts from their own devices.",
    ],
    architecture: [
      "A Next.js frontend and an Express API over one PostgreSQL database through Prisma. Each organization lives on its own subdomain. The browser only calls relative `/api` URLs on its own host, and Next.js proxies them to Express while preserving the host, so Express can resolve the organization before it touches authentication.",
      "Sessions are opaque tokens stored hashed on the server and sent as host-only HttpOnly cookies. Submitted files go to Cloudinary with authenticated delivery.",
    ],
    decisions: [
      "**Same-origin API per tenant.** Because the API is reached through the tenant’s own host, there are no cross-site cookies to fight, request origin checks are simple, and every session is verified against the organization the request resolved to. Sessions can be revoked, and JavaScript can’t read them. On Nimmart, I had to troubleshoot cookies crossing domains in production. For Eval Hive, I kept the browser and API on the same origin from the start.",
      "**Identity is scoped to the organization.** The uniqueness boundary is identity scope plus normalized email, so the same learner email can exist independently in two organizations. I proved it with seed data: one email, two organizations, no collision.",
      "**History can’t be rewritten.** Publishing an assessment snapshots every prompt, option, mark scheme and rubric, and each attempt snapshots again, so editing a question bank later never changes what a student was asked or how they were graded.",
      "**The server keeps time and tutors review integrity flags.** The countdown in the browser is only a display aid. The server returns remaining time on every read and write, so changing the device clock can’t extend an attempt. Tab-leave events are queued offline, replayed in sequence, and can warn and flag an attempt, but never terminate it, because a browser can’t know why someone left.",
      "**One active device per attempt.** Each attempt has one session token. Opening it on a second device prompts a transfer, and confirming revokes the old session, keeps all progress and logs the event. Question and option order are shuffled per attempt (Fisher-Yates) and persisted, so resuming returns the same order.",
    ],
    challenges: [
      "**Handing student files to a tutor safely.** Accepting files was easy, trusting them was not. Uploads pass an allowlist with extension and MIME matching, signature checks for PDF and DOCX, text checks for code files, and rejection of HTML, SVG and script containers. Files sit in authenticated storage, and tutors download through five-minute signed links bound to their user and organization, with ownership re-checked on every request. Eval Hive never renders a submission inline, and URL submissions are stored as text and never fetched.",
      "**Keeping device transfers atomic.** I enforce the one-session rule in an application transaction. A transfer revokes all active sessions before issuing the new one. The trade-off is that the rule lives in code, so it needs integration tests, and the device-control suite covers it.",
      "**Importing 1,500 students without timing out.** I pre-validate every row, preload cohort and email lookups, hash passwords on worker threads and write in atomic batches. The import took 37.8 seconds and replaying it created no duplicates. Bulk temporary passwords use bcrypt cost 10 and force a change on first login, while individually created accounts keep cost 12.",
      "**Rebuilding a product without losing control of the database.** Before changing code I wrote an inventory of what to keep, rewrite or delete. I reconfirmed the exact database target immediately before the one destructive reset, and finished with a scan proving no school-era code remained in active source.",
    ],
    results: [
      "All nine rebuild phases are complete and verified by eight backend regression suites, a live file-storage integration suite, browser QA and a load test. A 100-request pilot at concurrency 10 finished in 1.9 seconds on the current single-instance setup.",
      "Privacy controls include an organization data export that leaves out password hashes, tokens and private grader notes, irreversible student anonymization when results must be kept, and a 30-day recoverable organization deletion followed by a storage-first purge.",
      "Rate limiting runs inside one process. Running several instances would require a shared store. The legal pages still need review.",
    ],
    metrics: [
      {"label":"Students imported","value":"1,500","note":"37.8 seconds · 0 duplicates on replay"},
      {"label":"Backend regression suites","value":"8","note":"Plus a live storage integration suite"},
      {"label":"Organization recovery","value":"30 days","note":"Before permanent deletion"},
    ],
  },
  {
    title: "TenurePage",
    tagline: "A no-code website builder where every professor gets a fast, accessible site on their own subdomain.",
    stack: ["Next.js (App Router)","TypeScript","PostgreSQL","Prisma","Cloudinary","Tailwind CSS"],
    live: "https://www.tenurepage.com/",
    problem: [
      "Academic profiles never stop changing. A new paper, a grant, a course, a student who joins or graduates. Most professors either let their site go stale or wait on someone technical to update it. TenurePage turns that update into a form: structured content goes in, a fast, accessible site comes out.",
    ],
    audience: [
      "Professors, lecturers and researchers who want a credible public presence without running a web project. A researcher wants collaborators and grants up front, while a lecturer wants students to find course information quickly. The same content has to be arranged differently for each, and a professor’s site should look like theirs, not like the product that built it.",
    ],
    architecture: [
      "One Next.js App Router app serves three surfaces: the marketing site, the professor dashboard, and every professor’s public site. A proxy resolves `{handle}.tenurepage.com` (and `{handle}.localhost` in development) and rewrites the request to the server-rendered site route, so each professor’s pages are rendered on the server from PostgreSQL through Prisma.",
      "Business rules live in services and Prisma queries in repositories, which keeps authorization and tenancy checks in one layer instead of scattered across pages. I replaced Clerk with my own authentication system. Images live in Cloudinary, and every upload is tracked per tenant so deleting an image also removes it from the provider.",
    ],
    decisions: [
      "**The server determines tenant identity.** Every mutation derives the site from the authenticated user, and the browser never sends a site ID. Cross-tenant references are blocked by composite keys, so a project cannot point at another site’s research area. I tested it directly: a cross-site update changed zero rows and a cross-site insert was rejected by the database.",
      "**One boundary decides what is public.** A site is visible only if it is published and both the site and its owner are active, checked in a single shared server function. Drafts return 404, serve a robots.txt that blocks crawling and have no sitemap. A published handle is locked, so changing it means unpublishing first and indexed URLs can’t change silently.",
      "**One renderer, two outputs.** Professors can download a ZIP or publish to their own GitHub Pages, and both use the same server-side renderer, so the hosted and exported sites can’t drift apart. GitHub access uses a GitHub App instead of personal access tokens. Tokens are encrypted at rest with AES-256-GCM, OAuth state is signed, expiring and bound to the user and site, and a marker file stops TenurePage from overwriting a branch it didn’t create unless the professor confirms.",
      "**Presentation is data.** Eight themes run on `--site-*` CSS variables that are separate from the product’s own brand tokens. Publications, research, students and awards each have their own layout options (list, cards, grid, timeline) chosen from the dashboard and persisted per site.",
    ],
    challenges: [
      "**Anonymous visitors were downloading auth code.** In the earlier Clerk-based version, the marketing home page shipped 244,349 bytes of JavaScript because `ClerkProvider` sat in the root layout. I moved it into the auth, dashboard and admin route trees and split the static footer from the interactive header so it stays a server component. Controlled A/B production builds measured 244,349 bytes before and 61,580 after, a 74.8% drop.",
      "**Prisma’s migration engine couldn’t use my database pooler.** I applied the checked-in SQL inside a transaction with `pg` and recorded its SHA-256 checksum in `_prisma_migrations`, so Prisma’s history stayed consistent with what actually ran.",
      "**Some colors failed accessibility.** An automated contrast suite flagged three product tokens and four theme accent tokens below WCAG AA. I darkened them and kept the suite, so a new theme can’t ship with unreadable text.",
    ],
    results: [
      "Professors manage their profile, research, courses, news, publications, students and awards from one dashboard, pick a theme, and publish to a subdomain or export to GitHub Pages.",
      "I verified this with 53 unit tests, type checks, production builds, and direct probes of tenant isolation and draft/published behavior. Custom domains are deliberately out of v1.",
    ],
    metrics: [
      {"label":"Less homepage JavaScript","value":"74.8%","note":"244,349 to 61,580 bytes"},
      {"label":"Unit tests","value":"53","note":"Includes theme contrast checks"},
      {"label":"Public themes","value":"8","note":"One shared token system"},
    ],
  },
  {
    title: "KingDrumz Empire",
    tagline: "An Afrobeats event platform that keeps tour dates, city-specific tickets and photo archives together as shows move from upcoming to past.",
    stack: ["Next.js","TypeScript","Tailwind CSS","MongoDB","Mongoose","Cloudinary"],
    live: "https://www.kingdrumz.com/",
    problem: "An event link can outlive the night it promotes. Before a show, fans need the right date and ticket link for their city. Afterwards, the same audience comes back for photos. Replacing the WordPress site meant keeping older links useful while giving the team a way to manage both stages of an event.",
    audience: "KingDrumz Empire promotes Afrobeats events in the UK. Fans plan nights out and revisit past shows, partners send enquiries, and the events team manages tour stops, ticket links and albums.",
    architecture: [
      "I built the public pages and admin workspace in Next.js, with MongoDB and Mongoose for event data. Cloudinary serves the posters and gallery images through a shared loader that requests an appropriate width, format and quality.",
      "The server caches event records, then compares each date with the current time when it reads them. A twelve-hour grace period keeps late-running events visible through the night.",
    ],
    decisions: [
      "**One tour, several stops.** The first model grouped separate event records into a tour. I replaced it with one event containing its locations. Editors maintain a single banner while each stop keeps its own date and ticket link. A stop can be listed before tickets are available.",
      "**Keep cancelled events visible.** Someone following an old link still needs to know what happened. The event page explains the cancellation and removes ticket actions.",
      "**Attach albums to the event.** I moved gallery management into the event editor so a show and its photos share the same record. The lightbox uses a native dialog with keyboard, touch and focus support.",
    ],
    challenges: [
      "**Time can go stale in a cache.** Caching the upcoming or past label alongside the event would freeze the answer until the entry expired. I moved the time comparison outside the cached query so a show can change state without an editor updating it.",
      "**Old links took an extra hop.** The framework normalized trailing slashes before the legacy redirect ran. I disabled automatic slash normalization and mapped each old path directly to its destination. All 31 tested paths reached a working page.",
      "**The production build ran out of memory.** Eleven workers were collecting page data concurrently. I limited that build step to one worker and verified the full production build without changing how the running site handles requests.",
    ],
    results: [
      "The team can publish a tour, manage dates and ticket links by city, and add an album after the show. The final checks passed 39 automated tests and generated 23 routes.",
      "A local k6 test made 2,165 requests with 20 virtual users at peak. No requests failed, and 95% completed within 66.05 ms.",
      "Local mobile Lighthouse scores across Home, Events, an event page and Gallery reached 100 for accessibility. Performance ranged from 77 to 88, with largest contentful paint between 3.2 and 4.1 seconds. Those results leave room to improve image and page delivery.",
    ],
    metrics: [
      {"label":"Local load test","value":"2,165","note":"Requests · 0 failures"},
      {"label":"95th percentile response","value":"66.05 ms","note":"Local k6 run · 20 peak users"},
      {"label":"Legacy URLs verified","value":"31","note":"All reached a working page"},
    ],
  },
  {
    title: "Healthforce24",
    tagline: "A staffing platform where Scottish care providers request cover and candidates apply for specific shifts.",
    live: "https://www.healthforce24.co.uk/",
    stack: ["Next.js", "React", "TypeScript", "Node.js", "MongoDB", "Mongoose", "Cloudinary", "Vercel"],
    problem: "A candidate looking at a shift already knows the role, location and hours. The original application form asked them to enter those details again. The staffing team still had to work out which listing the person had seen, especially if someone had edited it since.",
    audience: "Care providers across Scotland need a way to request staff, sometimes at short notice. Candidates need to find work that fits their schedule. The Healthforce24 team publishes shifts, reviews applications and handles placements.",
    architecture: [
      "I built the public site and the admin workspace in one Next.js App Router application. React and TypeScript power both interfaces. Route Handlers run on Node.js and use Mongoose to read and write shifts, applications and admin sessions in MongoDB.",
      "A registration can include a PDF CV. Cloudinary holds the file in authenticated storage and MongoDB holds the reference. The admin download route checks the session, retrieves the file on the server and returns an uncached attachment.",
    ],
    decisions: [
      "**Two ways to apply.** A general registration asks about experience and preferences. A shift application takes its role, location and schedule from the listing. The server checks that the shift is still open and that its revision matches the one the candidate saw. It saves both the shift ID and a snapshot of the listing.",
      "**A separate publishing step.** The team can preview drafts, publish vacancies, mark them filled or archive them. The public list shows published shifts dated today or later in UK time. An outdated edit fails a revision check, so it can’t silently overwrite a colleague’s changes.",
      "**Save the application first.** MongoDB records the submission before an optional webhook sends a notification. A notification failure leaves the application in the inbox and avoids prompting the candidate to submit it twice.",
    ],
    challenges: [
      "**CV uploads and downloads failed at different points.** I moved new uploads to authenticated Cloudinary storage. The form reports attachment errors before confirming a submission and lets candidates retry without a CV. I changed the download route to use a short-lived signed URL and kept support for older CVs stored in MongoDB. The revised flow still needs a fresh end-to-end check with a live CV.",
      "**Search engines were blocked after launch.** When the owner couldn’t find the brand in search results, I found a site-wide noindex directive. I enabled indexing on public pages and added robots.txt and a sitemap. Admin screens and individual application forms remain excluded.",
      "**The sitemap pointed to the deployment hostname.** I switched the sitemap and canonical URLs to the business domain. Live checks confirmed the corrected sitemap, its robots.txt reference and the homepage canonical and indexing directives.",
    ],
    results: [
      "The staffing team can review each application alongside the exact shift the candidate saw. General registrations, shift applications and contact requests have separate inboxes with unread counts.",
      "The production build passed and the public site now advertises one consistent domain for search discovery. Search rankings, application volumes and placement rates haven’t been measured.",
    ],
    metrics: [],
  },
];
