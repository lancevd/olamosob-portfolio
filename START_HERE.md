# Start here

Copy these files into the portfolio repository root. If an AGENTS.md already exists, merge rather than overwrite it. The original specification is preserved as portfolio_spec.yaml. The workflow is an AI-readable manifest; Codex or Claude reads referenced files, not a YAML runtime. Do not place it in .github/workflows.

Phase 0 creates progress.md from progress.template.md and docs/decisions.md. Keep those files in the repository so another agent can resume. Never replace an existing progress.md with the template.

## First prompt
Read AGENTS.md and portfolio_workflow.yml. Execute phase_0 only, including its referenced instruction file. Create progress.md, document findings, give me testing/review steps, and stop for my approval.

## After testing
I approve phase_0. Record my approval in progress.md and begin phase_1 only. Follow the workflow and stop for my review.

## Resume in a new session
Read portfolio_workflow.yml, portfolio_spec.yaml, progress.md, docs/decisions.md and inspect the current codebase and git diff. Resume the first unapproved phase without overwriting my edits. Do not start another phase without approval.

## Request changes before approval
Do not advance. Fix the following issues in the current phase: [issues]. Preserve my changes, rerun relevant checks and update progress.md.
