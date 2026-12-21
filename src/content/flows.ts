// Short walkthroughs based on the owner's case studies.
export const flows = {
  nimmart: {
    title: "From payment to payout",
    steps: [
      ["Capture the payment", "Paystack verification and webhooks call the same service. It records the capture in escrow while the seller fulfils the order."],
      ["Check for disputes", "Buyer confirmation or the end of the three-day window triggers a release check. An open dispute keeps the funds in escrow."],
      ["Credit the seller", "One transaction records the release, the 10% commission, the seller’s wallet credit and the order completion event."],
    ],
  },
  "eval-hive": {
    title: "Inside a timed exam",
    steps: [
      ["Resolve the workspace", "The learner’s browser calls /api on the organization’s subdomain. Next.js forwards that host to Express, which resolves the organization before checking the session."],
      ["Save the attempt", "The server saves the questions, their shuffled order and the grading rules for this attempt. It calculates the remaining time on every read and write."],
      ["Switch devices", "When the learner confirms a transfer, one transaction revokes the old session and issues the new one. The learner keeps the same answers, order and deadline."],
    ],
  },
  tenurepage: {
    title: "From subdomain to site",
    steps: [
      ["Resolve the handle", "The proxy reads the handle from the requested subdomain and routes it to the professor’s public page."],
      ["Check publication", "A shared server check requires a published site, an active site and an active owner. A request for a draft returns a 404."],
      ["Render the page", "Prisma loads the professor’s content from PostgreSQL. The server applies the saved section layouts and the theme’s own CSS variables."],
    ],
  },
  healthforce24: {
    title: "Applying for a shift",
    steps: [
      ["Find an opening", "The public listing shows published shifts that haven’t passed in UK time. A candidate selects a shift without retyping its details."],
      ["Check the revision", "The server checks availability and compares the current revision to the one the candidate saw. A stale application cannot silently attach to a changed shift."],
      ["Keep a snapshot", "The application stores the shift ID and the original details. The staffing team can review what the candidate applied for even if the listing changes."],
    ],
  },
  "kingdrumz-empire": {
    title: "From fan to subscriber",
    steps: [
      ["Discover a show", "A fan checks upcoming event listings and tour dates in one place."],
      ["Explore the archive", "Past events and multimedia galleries give a first-time visitor a sense of the experience."],
      ["Follow future events", "Fans who want updates can opt in to the newsletter for event announcements."],
    ],
  },
} as const;

export type Flow = typeof flows[keyof typeof flows];
