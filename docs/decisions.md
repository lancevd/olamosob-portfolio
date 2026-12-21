# Portfolio decisions · 16 December 2026

## First impression

The owner wants a highly graphical portfolio that makes recruiters curious about the engineering. Proposed art direction for review follows. No UI has been built in this phase.

**One project, three layers.** Open on oversized, tightly set Geist type opposite a large cutaway drawing of the strongest shipped project. Show the real interface in full color. Behind it, draw two offset planes in fine cobalt linework. Trace one recognizable action from the clicked control to its endpoint and stored record. Use actual project details once supplied. Keep the name, role, what the owner builds, a direct live demo link and Contact visible within ten seconds, with Work and Résumé close by.

**Let visitors inspect it.** A visible “Explode view” button separates the planes and reveals short, numbered Geist Mono annotations. Selecting a layer highlights the corresponding part of the drawing and explains one engineering decision. Carry the selected cover and title into the case study, where the same drawing expands into the architecture section. Give each project its own illustration based on its signature interaction.

**Small screens and accessibility.** Stack the headline and links above a compact crop. Use tap and keyboard controls with a readable caption. Provide a complete static illustration on first paint and instant state changes for reduced motion. Reserve image dimensions, use optimized screenshots and lightweight authored vector lines, and animate only transform and opacity. Avoid heavy 3D, autoplay, logo walls, generic gradients and scroll hijacking. Target mobile performance ≥95, accessibility 100, LCP <2s, CLS <0.05 and INP <200ms.

**Provisional palette.** Follow the spec’s zinc neutrals, system preference and persisted light/dark override. One electric blue accent, #2345ED on light and #91AFFF on dark, pending owner choice. Calculated text contrast on background and surface respectively is 6.40 and 6.68 to 1 in light mode, 9.27 and 8.78 to 1 in dark mode. Check actual controls and focus states in Phase 2. Use the specified 1120px grid, 12/4 columns, 4px spacing unit, hairlines and 8/12/16px radii.

## Existing repository and migration

- Git root is olamosob-portfolio, master at 50eba8b, no remote configured. Preserve local package.json and package-lock.json edits adding Mongoose and Zod. Resolve branch alignment with the specified main-only deployment before enabling CI.
- Existing Create Next App starter uses Next 16.5.2, React/DOM 19.3.1, strict TypeScript 5 range, root @/\* alias and Tailwind 4.3.3 via Turbopack. Cache Components and partial prefetching enabled. Double quotes and semicolons in source.
- app/layout.tsx loads Geist Sans and Mono via next/font/google. globals.css sets Arial on body and switches neutrals by system preference. app/page.tsx is starter content. Favicon and five stock SVGs only. No portfolio components, API, tests, CI or custom media. README is starter guidance. Only dev, build and start scripts exist.
- Use Node 24 (observed 24.11.0) and pnpm 11.25.0. Existing install is npm-based. In Phase 1 reconcile the npm lock and owner changes with exact pins and a pnpm lock. Adapt the existing app into src/app, update aliases, retain working config and consult installed Next docs. Allow .env.example through the current .env\* ignore rule then.

## Implementation order

| Phase | Deliverable and verification                                                                                        |
| ----- | ------------------------------------------------------------------------------------------------------------------- |
| 0     | Inventory, decisions and baseline evidence for owner review                                                         |
| 1     | Scaffold, health route, Zod env checks, ES Prettier, Vitest, Testing Library and GitHub Actions                     |
| 2     | Tailwind tokens, Geist, Radix primitives, Lucide, next-themes, navigation and accessible shell                      |
| 3     | Atlas, Mongoose models, shared schemas, server reads, four labeled seeds and repeatable mongodb-memory-server tests |
| 4     | Responsive public routes, cutaway composition, safe case studies, React Hook Form and Zod contact UI                |
| 5     | Persist contact messages before Resend notification, verify rate limits and delivery                                |
| 6     | Auth.js v5 credentials, bcryptjs, JWT, protected dashboard and handler tests                                        |
| 7     | Project editing, dashboard-only Tiptap, R2 presigned uploads via AWS SDK, preview, publish and revalidate           |
| 8     | Inbox filters, message actions, notification retries and mailto replies                                             |
| 9     | Motion LazyMotion, layer interactions, shared transitions, cmdk search and fallbacks                                |
| 10    | SEO, opt-in GA4, security, accessibility, performance and Vercel launch checks                                      |
| 11    | README, architecture, DNS, fresh setup and final acceptance evidence                                                |

## Inputs still needed

- Confirm accent, name, job title, location, domain, public email, GitHub, LinkedIn, headline, subhead, availability details and real stack. Keep availability in typed src/content/site.ts unless frequent changes warrant dashboard editing.
- Supply portrait, bios, desired role, résumé PDF and download name, and 2–3 approved testimonials with attribution. Identify a flagship live demo and provide project covers, gallery, alt text, links, role, ownership, year, stack, architecture, decisions, challenges and supported results. Label all gaps as TODO.
- Choose matching Atlas and Vercel regions, GitHub remote and branch plan, sending domain with SPF/DKIM/DMARC, R2 public domain and upload CORS origins. Turnstile stays off by default.

No root .env files or matching process variable names were found. External service configuration is unverified. Only names were checked. No credentials are needed for Phase 0.

| Service                  | Missing local names                                                             |
| ------------------------ | ------------------------------------------------------------------------------- |
| Database and rate limits | MONGODB_URI, IP_HASH_SALT                                                       |
| Admin                    | AUTH_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD_HASH                                   |
| Email                    | RESEND_API_KEY, EMAIL_FROM, CONTACT_TO_EMAIL                                    |
| Storage                  | R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL |
| Site and analytics       | NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_GA_ID                                         |
| Optional spam check      | TURNSTILE_SECRET_KEY                                                            |

## Phase 1 · 16 December 2026

- Owner excludes lint and Prettier across phases. This supersedes older checklists.
- Use pnpm 11.25.0 with Node 24.11.0. Exact versions in package.json and pnpm-lock.yaml. Next 16.5.2, React and React DOM 19.3.1, Tailwind and its Turbopack loader 4.3.3, Mongoose 9.13.6, Zod 4.6.7, TypeScript 5.9.3. Vitest 5.1.2 requires newer Node types, now 24.19.5. React types 19.3.4, React DOM types 19.3.0, Testing Library React 16.3.3 and DOM 10.4.2, jsdom 31.3.0.
- Retained the existing Next and Mongoose pins. pnpm generated version-specific minimum release age exceptions in pnpm-workspace.yaml for these and Next binaries. The prior npm installation, manifest and edited lock are saved outside Git in ../portfolio-npm-backup.
- Server startup validates configured values in every environment. The scaffold runs without credentials. Set the relevant ENABLE_* flags in .env.local when enabling services. Contact and auth also require MongoDB and an IP salt. Public URL and analytics ID are optional until configured. Revisit mandatory production flags as features ship. Health indicates application availability only.
- Main and PR CI is configured. Local branch remains master. No GitHub remote was available.

## Phase 2 · 16 December 2026

- Owner-editable accents in src/app/globals.css remain #2345ED and #91AFFF. Light muted text is #65656F for more contrast. The shell uses the existing Geist fonts, 4px spacing scale and 1120px responsive grid. The header offers light, dark and system with next-themes local persistence. No theme API or credentials.
- The blue geometric figure is a temporary illustration for the shell. Its three shapes use projected cross sections of mathematical curves. The approved project material is still needed for the planned interactive cutaway. The role and introductory line are draft copy. Availability follows the supplied spec. Configure verified details in src/content/site.ts. Omit unconfirmed email, social and résumé links.
- Work, About and Contact open previews until public routes ship in Phase 4. The command palette supports navigation and theme changes. Published project search and additional actions remain in Phase 9.
- Added exact versions next-themes 0.4.6, Radix Dialog 1.3.4 and Toggle Group 1.2.4, cmdk 1.1.1, Motion 15.0.3, Lucide React 1.92.0 and Playwright Test 1.66.0. Browser verification uses installed Chrome on localhost. No additional CI requirement.

## Phase 3 · 16 December 2026

- Reuse Mongoose 9.13.6 and Zod 4.6.7. Added server-only 0.0.1, mongodb-memory-server 12.0.0 and tsx 4.23.16. pnpm skips the optional esbuild and MongoDB postinstall scripts. The first database test downloads the MongoDB executable on demand. The local Windows run used MongoDB 8.3.16.
- connectDB shares an in-flight connection through globalThis, limits the pool to five and clears failed attempts. Server reads require MONGODB_URI. The Phase 2 shell still has no database dependency. Select the Atlas and Vercel regions together before deployment.
- Public project queries enforce published status and deterministic order with a slug tie-break. Featured results stop at four. Public results strip database metadata. Next cache entries carry projects and, for detail reads, project:{slug}. Keep mutations and invalidation together in Phase 7. The separate uncached admin reader requires a server-side guard that throws on denial. Wire the real session guard in Phase 6 before exposing any admin route.
- Validate writes with shared schemas. Use document validation for saves. Direct update operations must parse input first because update validators alone do not execute document hooks. Project year can be null until confirmed. Use architectureDiagram for the specification’s architecture_diagram field.
- The explicit development seed uses the owner’s four briefs in proposed display order, flags placeholder taglines and cover artwork, leaves unknown years null and metrics empty, and labels every unfinished section. Dates describe insertion into the development database. The bundled /icon.svg is a temporary cover, not an upload. Supply verified assets, dates and narratives before launch.
- Use a dedicated portfolio_dev or portfolio_test database for seeding. The script refuses production environments. Slug matches leave existing records untouched, including timestamps. Tests run against a disposable instance. No Atlas deployment or persistent content was created.

## Phase 4 · 16 December 2026

- The configured .env database had zero published records on inspection and is outside the development seed allowlist. No records were written there. pnpm dev:preview runs a temporary MongoDB instance, injects its URI only into the local preview and seeds four public briefs plus one hidden test draft. Stop the preview to discard it. Normal pnpm dev and pnpm build continue to use configured data. Existing seed records remain insert-only.
- Used the supplied profile and project notes. Case-study copy and walkthroughs are editorial drafts for owner review. Figures describe product features and capacity. No user counts, project years or performance results were invented. The four local SVGs are original concept illustrations. Real project screenshots, portrait, résumé, testimonials, email and social links remain unsupplied. Gallery and optional content render only when populated.
- Direct server reads use the Phase 3 cache tags. With Cache Components enabled the empty catalog needs a build validation slug that always returns not found. The loading skeleton wraps the Work grid only so missing detail pages can return HTTP 404 before streaming. Production connections disable automatic collection and index creation. Provision indexes explicitly before enabling production writes.
- Added lowlight 3.3.0 for server-side token rendering and React Hook Form 7.93.0 with @hookform/resolvers 7.0.20 for local validation. No message is transmitted. The contact integration is Phase 5. Curated illustrations use next/image with intrinsic dimensions. Remote media currently bypasses optimization pending trusted R2 domain setup.

## Phase 5 · 17 December 2026

- Use the normal dev server for real data and verification. The disposable preview explicitly disables contact. The configured database currently has zero published projects. No development records were imported. Omit unknown project years and the previously fixed footer year. Removed the unused placeholder availability detail.
- GET /api/contact returns enabled=false when disabled. Otherwise it issues a non-cacheable signed ticket bound to the salted visitor hash. POST accepts JSON only, up to 64 KiB. Tickets must be at least three seconds old and expire after one hour. A hidden website field must be empty. HTTP 400 covers invalid or spam input and timing failures, 415 covers non-JSON, 403 covers failed challenges, 429 includes Retry-After, and 503 signals unavailable configuration or storage. HTTP 201 means saved, even when notification delivery fails.
- Vercel supplies the client address via x-vercel-forwarded-for. Other hosts use a shared bucket unless a trusted proxy integration is added. The MongoDB rate limiter uses a unique key and an atomic pipeline with a one-hour window beginning at the first accepted request. Expired records reset even before TTL cleanup. Create the inbox and rate-limit indexes before accepting writes. Database credentials need index creation privileges for this initialization.
- The Resend adapter uses the HTTP API. Only the configured inbox receives notifications. Reply-To uses the validated visitor email. Only a generic error is recorded for failed delivery. The initial saved document defaults to emailNotified=false. No automatic visitor replies. Provider configuration stays server-only.
- Turnstile defaults off. If enabling, configure ENABLE_TURNSTILE=true and both TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY. Only the public site key is returned to the widget. The server verifies the token and contact action. Live Turnstile was not exercised.

## Owner revision · 17 December 2026

- This supersedes earlier notification and delivery instructions. Contact submissions are saved to portfolio.contactmessages with status new. The dashboard inbox is the only destination. No automatic email or Resend credentials. The public contact page and footer use olamosob@gmail.com as a mailto link. Keep the inbox private until the authenticated dashboard and message screens in Phases 6 and 8.
- Local contact is enabled through ignored .env.local with the existing random salt. Deployments need MONGODB_URI, IP_HASH_SALT and ENABLE_CONTACT=true. Turnstile remains optional. Use normal development for the real database. Tests and the explicit preview stay isolated.
- The supplied cluster URI had no database path. The owner selected portfolio, now the fallback database name. Explicit paths still select their named database. Inserted the four projects in the requested cluster without invoking the development seed, replacing records, importing a draft or creating test messages. Nimmart, Eval Hive, TenurePage and KingDrumz Empire are featured in that order. Owner-supplied feature counts are specifications, not measured traffic. Existing local covers are labeled concept illustrations. No guessed project years or publication dates. Database timestamps reflect actual writes.

### Phase 6 — Private dashboard

- Auth.js v5 Credentials with an eight-hour JWT session and a single environment-defined email. No users collection. Running pnpm.cmd admin:setup sets the owner-selected email, a bcrypt cost-12 hash and a fresh session secret in ignored .env.local. It rotates existing local sessions. Keep the password out of chat and command arguments.
- Next proxy checks the session before private routes. Server reads check again, including the private overview endpoint. Only a static loading shell can be prerendered. Responses carry no-store and noindex. The shared mutation guard requires a session, JSON and the exact configured NEXT_PUBLIC_SITE_URL origin. Development defaults to http://localhost:3000 when unset. Production requires a configured trusted origin for mutations.
- The five-attempt window lasts 15 minutes and includes successful logins. MongoDB stores a keyed digest with a separate login namespace. The existing visitor policy uses the Vercel-provided IP on Vercel and one shared bucket per email elsewhere. A non-Vercel deployment would need a trusted proxy configuration for distinct visitors.
- Overview reads project and unread counts plus three short message excerpts. Project management and full inbox actions remain in Phases 7 and 8. Public site routes retain their URLs under (site).

### Phase 7 — Project management

- The dashboard uses /dashboard/projects, /new, /[id] and /[id]/preview under the project list. Drafts can start with a title and a generated valid slug. Publication needs a complete project, a cover with alt text and meaningful content for all six sections. The initial publication date comes from the server when a draft is published. Editing existing published records without a known date preserves that omission.
- Draft changes autosave after 1.8 seconds. Published changes require an explicit save. The beforeunload prompt protects unsaved changes. Revisions prevent stale edits from overwriting a newer document. Reordering submits the complete set of IDs and persists positions separately from content changes. Duplicate slugs return 409.
- Admin mutations use the session and exact origin guard. ADMIN_ORIGIN allows an explicit trusted admin origin for a runtime deployment, including a loopback test port. It takes precedence over NEXT_PUBLIC_SITE_URL. Protected previews use the public layout and server-side whitelist rendering. Invalidation expires project tags and both slug paths immediately and refreshes Home, Work and sitemap. The detail segment permits blocking navigation to check publication before rendering. Next may stream an uncached missing route as a noindex not-found response before caching a 404.
- Follow docs/r2.md for storage. Remote inline images must also belong to an uploaded cover, gallery or diagram, which keeps cleanup reference checks reliable. Existing concept illustrations remain available on owner projects. Uploaded images are publicly accessible to anyone with the object URL even when referenced by private drafts. Use only images suitable for public viewing.
- Dependencies pinned in pnpm-lock.yaml include Tiptap, the AWS S3 client and presigner, and sharp. The rich editor loads only in the dashboard. Browser tests in scripts/check-admin.mjs use a disposable database, generated credentials and owner project copies. Rebuild before serving a production artifact previously used for isolated cache tests.

### Phase 8 — Contact inbox

- /dashboard/messages lists active messages in reverse chronological order, 20 per page. Unread, Read and Archived filter the corresponding stored states. Searches are case-insensitive literal matches across sender name, address and message, limited to 120 characters. Search and page parameters survive navigation back from a detail page. Times use Africa/Lagos.
- Reading the detail page preserves unread status until the owner explicitly marks it read. Archive hides the message from active lists and recent messages. Restore moves it to Read. Permanent deletion requires confirmation. Sidebar and overview counts reflect all new messages independently of filters.
- Server reads and mutation endpoints verify the admin session. The API rejects unexpected filters and mutations, and writes require trusted JSON requests. Responses exclude browser metadata and IP hashes. Mailto links use a validated recipient and fixed subject, without quoting private messages. Sending remains entirely in the owner's email app.
- Chrome checks contact submission through deletion in temporary MongoDB. The mailto click is intercepted before an external app opens. No message is sent and no test data is inserted in the live portfolio.

### Phase 9 — Motion, command search and résumé

- React 19.3 and Next 16.5 support named ViewTransition pairs in the App Router. Each published project pairs its title and cover separately. Animation is enabled for supporting browsers with motion preferences enabled. Pointer tracking requires a fine hovering pointer. Styles animate transforms and opacity, reserve card geometry and avoid hiding content when scripting is unavailable.
- The public layout selects only slug, title and tagline from published results for the palette. It contains no project editing, storage or database client logic. Cmd/Ctrl+K, the visible search trigger, keyboard navigation, Escape and focus restoration use cmdk and Radix. Cookie preferences currently describe the absence of optional cookies until Phase 10. GitHub and LinkedIn use the owner-supplied URLs.
- The owner requested résumé management from the dashboard. This supersedes the planned committed PDF. /dashboard/resume allows confirmed upload, replacement and removal. The JSON write limit supports a 3 MiB PDF with base64 overhead. The server validates the envelope, PDF signature and parser result, checks for a nonempty unencrypted document and writes only the managed résumé key to R2. The owner is responsible for the content of that public document. A missing PDF hides the Home, About, footer and palette downloads. The stable /resume.pdf route serves an attachment. No email, analytics or deployment added.
- The normal public tests follow the order of the owner’s published projects and distinguish uploaded covers from the original concept illustrations. To run the browser suite with isolated admin mutations after a build, use node scripts/check-admin.mjs --public. The test port override only targets loopback. Rebuild before serving that local production artifact.

### Phase 10 — Launch configuration

- Set NEXT_PUBLIC_SITE_URL to the exact HTTPS origin without a trailing slash. Without it, local builds opt out of indexing, skip canonical and social URLs and return an empty sitemap. Vercel production uses HTTPS on VERCEL_PROJECT_PRODUCTION_URL if NEXT_PUBLIC_SITE_URL is unset. Other production preflights still require an explicit origin. Preview builds request no indexing. Only published records enter sitemap.xml. JSON-LD, llms.txt and dynamic share images remain disabled. public/share.png is a static capture of the original hero art. Run node scripts/share-card.mjs against a local production server on 127.0.0.1:3120 to refresh it.
- The public shell loads @next/third-parties only in production with NEXT_PUBLIC_GA_ID and explicit consent. Declining stores the choice locally. Withdrawal disables measurement, expires GA cookies and reloads the document. Preferences also work without a configured ID. Keep optional tracking off when no ID is supplied. The dashboard excludes the public shell.
- CSP retains inline styles and scripts for statically rendered Next.js hydration, theme bootstrap and consented GA. This limits protection against inline script injection. No production eval. The policy restricts framing, objects, scripts and connections. External media uses the configured R2 origin. Server-side input validation and the restricted rich-text renderer remain required.
- Atlas reported AWS eu-west-3. vercel.json selects [Paris cdg1](https://vercel.com/docs/regions) for functions. Check the deployed region when the Vercel project is available. No remote or main branch configured locally. Verify protected main, passing CI and the authorized Vercel project before deployment. Resend and DNS setup do not apply to the dashboard-only inbox.
- Set the production contact, storage and auth flags and credentials using .env.example. Keep secrets in the hosting environment. Leave ADMIN_ORIGIN unset or identical to the resolved site origin in production. For local editing with a public site URL in the development environment set ADMIN_ORIGIN=http://localhost:3000 only in local settings. Use a [custom R2 domain](https://developers.cloudflare.com/r2/buckets/public-buckets/) for production, add the exact published origin to PUT permissions per docs/r2.md and check existing image URLs before changing the asset host. Existing objects may still reference the original r2.dev host.
- To test launch validation in PowerShell set $env:VERIFY_LAUNCH="true" for pnpm.cmd build, then Remove-Item Env:VERIFY_LAUNCH. node scripts/check-admin.mjs --build --launch --public uses disposable launch settings with browser interception of the Google tag. Rebuild with normal settings before serving. The measurements and checks in progress.md describe local results only.

### Production feature flags

A Vercel production build checks the HTTPS origin and validates the credentials for each enabled integration. The full preflight is opt-in with VERIFY_LAUNCH=true. Without a MongoDB URI the project catalog reports that it is unavailable, and the sitemap lists only the four static pages. Publishing a functional portfolio still requires MONGODB_URI. Database connection failures with a configured URI remain visible during sitemap generation.

- Set ENABLE_AUTH=true with ADMIN_EMAIL, ADMIN_PASSWORD_HASH, AUTH_SECRET, IP_HASH_SALT and MONGODB_URI for dashboard sign-in. Leave ADMIN_ORIGIN unset unless it matches the resolved production origin.
- Set ENABLE_CONTACT=true with IP_HASH_SALT and MONGODB_URI to save inquiries to the dashboard.
- Set ENABLE_STORAGE=true with R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET and the HTTPS R2_PUBLIC_URL to manage uploads and serve the résumé. Configure the production upload origin in R2.
- Keep each credential in the hosting environment. The feature flags default to off. Leave VERIFY_LAUNCH unset for a partial build. Use the strict preflight to check all three features before launch.
