# FuelSOS acceptance criteria

These are release checks for the Yamunanagar simulation. The [progress log](PROGRESS.md) distinguishes verified behaviour from pending checks. All actors use fictional test details.

## Functional requirements

| ID and actor | Trigger and passing result | Rejection or recovery |
| --- | --- | --- |
| F01 Visitor | Open Explore or Book assistance. Search all nine categories and open a service without waiting for WebGL. | An unmatched search suggests another term. With WebGL disabled the booking path stays usable. |
| F02 Account holder | Register as customer, provider or partner. Sign in, reopen the account and sign out. Optional Google linking requires a matching verified account. | Reject admin self-registration. A revoked session cannot fetch private data. Bad Google proof grants no session. |
| F03 Customer | Add a vehicle, see it in the garage and select it for a quote. Remove it from future use. | Reject a blank name or a quote for another owner's vehicle. Removing another owner's ID leaves it intact. |
| F04 Motorist | Confirm one of five areas or a valid pin within 18 km of Model Town. Select standard, emergency or scheduled mode. | Reject out-of-area coordinates, inconsistent area IDs and past appointments. Scheduled servicing requires a future time. |
| F05 Customer | Compare eligible offers, use the recommendation or pick another. For fuel select petrol or diesel, preset or manual, 1–20 whole litres or ₹1–2,000 whole rupees. See base, distance, materials and total. | Reject invalid quantities. Exclude unavailable or unapproved businesses. Label demo offers when no registered provider qualifies. Show a recovery option if no offer fits. |
| F06 Customer | Confirm the quoted amount once. One requested job with a simulated payment appears in history. A valid repeated submission with the same owner and key creates no duplicate. | A stale total or unavailable offer yields 409. Refresh the quote before confirming. Never charge a card. |
| F07 Provider | Accept an own pending job. When due, assign one approved available partner from the business. The partner sees one assignment. | Reject another provider, an early assignment or a busy partner. Two competing assignments yield one winner and one conflict. Failed audit writes roll back the change. |
| F08 Provider or partner | Save service, rate and availability or choose an employer. Approved staff see scoped jobs and simulated earnings. | Reject invalid service, area or rate. Changing business identity or service requires renewed approval. |
| F09 Partner and motorist | Assigned partner starts travel and marks arrival. Customer sees status, simulated position and ETA. Demo jobs progress on customer reads. | Another partner cannot move the job. When refresh fails, reopen history before acting. |
| F10 Partner | At arrival the customer sees a six-digit code. Assigned partner submits the correct code to complete. Customer performs this step for a demo driver. | An incorrect attempt leaves the job arrived. Five misses or ten minutes lock completion. Do not reveal the code in staff responses. |
| F11 Customer or provider | Owner cancels an open job or provider rejects a pending request. The record shows a simulated refund. | Reject cancellation after completion and repeat transitions. Preserve the existing payment state. |
| F12 Customer | Return to history, inspect the invoice and submit a 1–5 star review with a comment on a completed job. | Reject a second review, an incomplete job or another customer's record. |
| F13 Customer and admin | Owner opens a dispute. Admin records a resolution and can inspect the audit entry. | Reject duplicate disputes, a second resolution and non-admin resolution. |
| F14 Admin | Verify staff with a profile, inspect job coverage and simulated totals, suspend an account and observe session revocation. | Reject verification without a profile and management by another role. |
| F15 Anyone | Open emergency help immediately. For serious danger show the India 112 guidance before the simulation. | No automatic calls, real dispatch, fuel transport, gateway, SMS or emergency responder claims. |

## Acceptance walkthrough

Use synthetic users and a separate test database. For the staffed path use [the four-role setup](../FEATURES.md#four-role-walkthrough).

1. A signed-in motorist adds a car and chooses standard towing in Model Town. The garage now contains one vehicle. There is no booking yet.
2. Confirm pickup and search. The server validates ownership and returns offers. Select a verified workshop. Review all charges before confirming.
3. Confirm once. History shows a single request and simulated payment. The selected provider accepts and assigns a qualified partner. The job records the assignee and the audit records the transition.
4. The partner starts travel and marks arrival. Refresh the customer view to see the code. Submit it from the partner view. Reopen customer history, save the invoice and review once. Verify the completed state and stored review.

| Recovery trial | Expected state and safe next action |
| --- | --- |
| Invalid location or missing vehicle | No job. Correct the pin or add a vehicle and search again. |
| Session expired | No authorised mutation. Sign in and check history before resuming. Re-enter any unsaved draft. |
| Lost confirmation after commit | Treat the result as unknown. Check history first. Retry the same open confirmation with its original key. A fresh search generates a new key. |
| Provider changes the price | Old offer rejected. Return to pickup, search and approve the revised total. |
| Assignment conflict | Refresh staff history and use the winning assignment. Never overwrite it. |
| Audit write fails | Earlier job state survives. Reopen history, correct the underlying failure and retry once. |
| Driver enters an incorrect code | Check the customer screen. After lockout cancel the open job and rebook in the simulation. |

## Quality gates

All thresholds below are proposed release criteria. A passing functional test does not establish a capacity or usability result.

| ID | Condition and threshold | Check and reason |
| --- | --- | --- |
| Q01 Responsiveness | 20 concurrent signed-in sessions, 1,000 synthetic jobs, 100 local history requests. At least 95 successful responses within 2 seconds. | Count errors as misses and record p95. A stranded user needs timely status. |
| Q02 Consistency | Two competing writers, same job, simultaneous and staggered starts. Exactly one change and audit entry per trial. Zero partial changes on audit failure. | Run [the race test](../foundation.test.js) to prevent duplicate ownership. |
| Q03 Privacy | Two customers and two partners. Zero foreign job details in unrelated accounts and zero staff-visible OTPs. | Inspect state responses and try cross-account transitions. Protect location and handover. |
| Q04 Usability | At least four of five first-time users correctly identify helper, price and status. At 390 px and desktop, complete the flow by keyboard with zero focus traps. | Observe without coaching. Repeat with reduced motion and no WebGL. Check errors are conveyed in text. |
| Q05 Recovery | On a local disk database, all 10 committed fixture jobs survive restart and a backup restore. No duplicate on a retained-key retry. | Compare IDs, payment states and assignees in an isolated restore. A page reload alone is insufficient. |
| Q06 Freshness | Foreground account on loopback, 20 manual transitions. At least 19 visible within five seconds. | Time committed changes to displayed updates. Reconsider polling if updates are missed. |
| Q07 Cost and maintenance | Zero paid dispatch or payment dependencies. A fresh developer can run tests and the local app in 15 minutes with prerequisites. | Inspect outbound calls, time a clean setup and record blockers. No uptime promise for a local demo. |

### V6 lab acceptance criteria · simulation only

- F16. Suggest a service from symptoms with a manual alternative. Clearly limit photo/video evidence to English text and audio analysis to sound peaks. Offer speech where supported.
- F17. Compare itemized price estimates and trust factors. Account for road direction, detours and compatible demo stock. Prevent double reservation of the last unit.
- F18. Allow consent-based family access and revocation. Require approval for extras and demonstrate cancellation, reassignment, delay credit, towing, revisit and dispute outcomes.
- F19. Maintain a per-vehicle passport with due dates, history and health estimates from manual readings. Preview route coverage and stops using illustrative journey data.
- F20. Save offline rescue drafts and acknowledge queued items on local reconnect without sending SMS or initiating dispatch.
