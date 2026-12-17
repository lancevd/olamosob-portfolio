// Product walkthroughs for the illustrated development briefs, based on owner notes.
export const flows = {
  nimmart: {
    title: "A custom order",
    steps: [
      ["Agree on the details", "A buyer describes the piece in a conversation with a vendor. The vendor turns the specifications, price and delivery terms into a proposal."],
      ["Place the order", "The buyer checks the proposal and pays through an escrow-protected checkout. Both parties can track fulfillment."],
      ["Confirm delivery", "The buyer confirms receipt so funds can be released to the seller. If something went wrong, the marketplace also supports disputes and returns."],
    ],
  },
  "eval-hive": {
    title: "An assessment",
    steps: [
      ["Build a test", "A tutor chooses questions from a reusable bank and assigns the assessment to a cohort in their organization."],
      ["Take the assessment", "A learner works through the timed test. Responses save automatically, with controlled transfers between devices."],
      ["Give feedback", "Tutors combine automatic grading with manual review and use rubrics to explain their scores."],
    ],
  },
  tenurepage: {
    title: "An academic site",
    steps: [
      ["Collect the material", "A researcher adds publications, teaching, grants and collaborators to one academic profile."],
      ["Shape the page", "The researcher chooses a theme and arranges sections to emphasize the work they want visitors to see first."],
      ["Publish the site", "Visitors can now find the academic website at its own subdomain. The researcher can make future edits from the dashboard."],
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
