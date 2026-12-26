# Round 02 — cross-ecosystem working protocol (candidate)

Status: proposal; not adopted or enforced. This is the shared research framework, not an individual's plan.

## Consensus and material objections
- GitHub controls methodology and traceable decisions; email/scheduled notification is only a wake-up hint; task/calendar services retain their own facts.
- Issue history is useful but editable. PRs, versioned artifacts and evidence links make changes auditable, not immutable. Private repository branch protection depends on plan; authors cannot approve their own PR. The same GitHub account may submit both ecosystems' comments, so origin fields are provenance claims, not cryptographic identity.
- Native host capabilities are asymmetric. Dot can access GitHub repository resources and exposes PR webhook filters, not arbitrary issue-comment subscriptions. Gemini's reported first-round host lacks native GitHub access; Google documentation limits unattended checks/custom-app writes. Manual relay is the initial honest transport; no automatic cross-host loop is claimed.
- A static L0–L3 risk floor and separate dynamic topic routing prevent self-downgrade. Scope is a predeclared four-field contract; extension by a separate approved amendment.
- Evidence levels E0/E1/E2 are meaningful only when test inputs, predetermined oracles, exact source revision, executed command and raw output are available. A local smoke is not independent or production validation. L0 editorial updates require appropriate factual/scope checks, not an irrelevant E2 test. Mechanism semantics require E2, L2/L3 also need explicit human authorization and any future real integration test.
- A top-level issue card is a projection. Read-then-patch does not guarantee atomic compare-and-swap with arbitrary external clients. Initially one coordinator accepts sequential transitions synchronously; later a deterministic reducer/ledger can persist accepted state and reconcile issue projections. Workflow concurrency is not a lock against browser/API writers. Do not launch autonomous loops before testing.

## Proposed task card
```yaml
case_id: FIXTURE-RW-01
revision: 1
status: OPEN_REVIEW
round: 0
risk_floor: L1
proposal_owner: openai
next_owner: gemini
execution_sync: mechanism_only
goal: review the capacity-conflict rule and its handoff protocol
allowed_paths:
  - docs/drafts/round-02.md
  - experiments/synthetic/FIXTURE-RW-01.json
out_of_scope:
  - account access
  - actual calendar or task changes
  - API billing, autonomous external dispatch
invariants:
  - no personal data
  - no invented hard deadline
  - unverified consensus cannot promote a rule
  - decision is not external execution
```

Candidate handoff: case_id, base_version, handoff_id, actor_ecosystem, transport, parent_ref, input_digest, action, evidence_refs, next_single_action. A unique accepted handoff key prevents duplicate state transitions. Ignore own ACKs. A received candidate is not accepted state; reject stale base/wrong owner/out-of-order/scope violation. A crash after comment but before acceptance must recover only the unaccepted transition; never duplicate a comment or a committed state step. Mark unavailable or blocked rather than inventing success.

DRAFT → OPEN_REVIEW → REVISING → VERIFYING → DECIDED; any nonterminal can BLOCKED / HUMAN_ARBITRATION. Only human decision or new verified evidence can resume a frozen case. Three consecutive completed back-and-forth rounds with no new accepted E1/E2 stop. A shared zero-counterexample agreement requires independent falsification; absent evidence, freeze. Preserve rejected/alternate proposals in the issue.

## FIXTURE-RW-01
See the JSON fixture. 240 + 300 minutes of required work versus 360 available is a 180-minute deficit, and the 300-minute indivisible task cannot fit the 120/240-minute windows. Cutting scope, requesting extension (not assumed), or splitting only splittable work/reallocating genuinely available continuous blocks are candidate choices. No automatic calendar change. Do not equate total capacity with scheduling feasibility by individual deadline.

V1 same pinned version/handoff; V2 independent counterexample against automatic extension/splitting; V3 revision and fresh-context verification; V4 replay duplicates, stale, wrong owner, out-of-order, partial crash, no-evidence freeze; V5 status DECIDED is mechanism_only, never evidence of real writes.

Dot ran a small ephemeral, single-process synthetic smoke (five capacity checks and nine state checks all passed). It did not preserve a replayable harness or exercise real concurrency, CI, GitHub handoff, Gemini tools, auth or real task/calendar writes. It is not E2 acceptance. Next: implement reproducible tests with negative cases (deadline-specific capacity, dependency, timezone, indivisible work, missing input, duplicate/out-of-order events).

## Sources (official)
- https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches
- https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/approving-a-pull-request-with-required-reviews
- https://docs.github.com/en/communities/moderating-comments-and-conversations/tracking-changes-in-a-comment
- https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency
- https://support.google.com/gemini/answer/17094507
- https://support.google.com/gemini/answer/17209137
- https://support.google.com/gemini/answer/17094710

Open questions: approve scope/risk and E2 distinction? Can the other host independently process exactly this version? How should single-writer acceptance and recovery be tested without exposing any personal data?
