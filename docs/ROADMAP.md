> Historical design and progress notes. See [current feature status](../FEATURES.md) for what shipped.

# Release boundary

Release 1 is a local, end-to-end rehearsal for a stranded motorist and a verified assistance team. Priorities describe what blocks acceptance. Some lower-priority features are already available and remain supported. See [verified results](PROGRESS.md) separately.

## Must have

| Capability | Why the journey breaks without it |
| --- | --- |
| F01, F15 immediate service access and emergency guidance | Users could mistake a simulation for help or be forced to wait for 3D. |
| F02–F04 identity, vehicle, timing and pickup | The request cannot be attributed, scheduled or located. |
| F05 fuel, towing, tyre, battery and breakdown quotes with manual comparison | A motorist cannot choose an eligible helper or understand the total. |
| F06 one confirmed simulated booking | A double submission could produce two requests or uncertain payment status. |
| F07–F08, F14 verified staffing and assignment | Nobody has accountable ownership of the request. |
| F09 tracking and history | The motorist must chase status updates again. |
| F10 verified handover | A helper could close the request without customer confirmation. |
| F11 cancellation and simulated refund | A mistaken request would stay active and consume capacity. |
| Q02–Q03 consistency and privacy | An assignment could be overwritten or another person's location exposed. |

## Review list

- **Should have.** Lockout, EV assistance, recovery and scheduled servicing extend coverage. F12–F13 invoices, reviews and disputes support follow-up. Garage management, provider earnings, admin analytics, map/list synchronisation and diagnostics support repeated use. Retain them and regression-test before wider demonstrations. The core demo can use one garage entry, a preset and a single service.
- **Could have.** Optional Google identity, an immersive town and vehicle carousel improve convenience. Password login and the fast booking path remain available. Evaluate road-based estimates once a suitable source and budget are known.
- **Won't have this release.** Persistent multi-instance hosting, streaming, push alerts and live background tracking need measured demand and a privacy plan. Revisit after the quality trials. Real dispatch, fuel transportation, commercial payments and emergency response are outside the product boundary.

## One-minute demonstration

Prepare a fictional customer, saved vehicle and a second previously arrived demo booking. Use the local server with no eligible staffed providers. Explain that the second record avoids waiting through a simulated minute.

| Time | Show |
| --- | --- |
| 0–10 s | Identify the simulation notice, choose Book assistance and select towing. |
| 10–25 s | Choose the saved vehicle, confirm Model Town and compare the recommended provider with an alternative. |
| 25–40 s | Read the distance charge and total, confirm once and open the new booking. |
| 40–50 s | Show the simulated route, status and ETA. |
| 50–60 s | Switch explicitly to the earlier arrived request, demonstrate code confirmation and reopen its completed history. |

## Exit and next iteration

The short demo is a presentation aid. Run the [staffed walkthrough](REQUIREMENTS.md#acceptance-walkthrough) on one fresh job through completion, exercise the recoveries, and verify the must-have checks before declaring release acceptance. Next, measure Q01 and Q06, conduct the Q04 phone study and repeat Q05 on any storage change. A persistent hosted release requires a separate storage and security review. No calendar deadline has been agreed.
