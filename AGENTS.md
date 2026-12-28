# Working in FuelSOS-Lab

1. Read [README](README.md), [AI context](AI_CONTEXT.md), [progress](docs/PROGRESS.md) and the relevant [requirements](docs/REQUIREMENTS.md). Inspect the current branch, diff and surrounding code before editing.
2. For substantial work, name the affected requirement, scope and checks. If documents disagree, distinguish shipped behaviour from a proposal. Follow the current authorised request and surface material conflicts before changing scope.
3. Keep experimental work isolated. Do not merge V4 into the stable version without explicit approval. Preserve previous files and user changes. Never commit local configuration, credentials, databases or private archives.
4. Simulations only. If asked to add a real checkout alongside demo bookings, flag D01 and keep the existing simulation boundary. No real dispatch, payment or fuel handling. Preserve immediate emergency guidance.
5. Prefer installed tools. Explain a new dependency's purpose, alternatives and maintenance cost. Obtain approval for paid services, irreversible migrations or publication outside the requested scope.
6. Use disposable fixtures. Follow [the test checklist](docs/BEST_PRACTICES.md). If a check fails, isolate the failure, correct issues introduced by the change and rerun. Report any remaining failure and what it blocks.
7. Update the owning document and dated progress entry. Report files, checks, untested paths and local commit ID. Never claim a deployment from local results.
