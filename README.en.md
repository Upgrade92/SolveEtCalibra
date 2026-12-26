# SolveEtCalibra

[DE](README.md) | **EN**

[Open the workbench](https://upgrade92.github.io/SolveEtCalibra/?lang=en) · [Start the isolated Winter Trial](https://upgrade92.github.io/SolveEtCalibra/?demo=winter&lang=en) · [Watch the guides](https://upgrade92.github.io/SolveEtCalibra/?film=01&lang=en)

SolveEtCalibra is a local, browser-based calibration workbench. Explore A2L parameters, compare variants, resolve changes and follow a revision through review and release to a vehicle configuration.

**Development build 0.1.0** uses synthetic Orion GT data and locally simulated roles. It does not connect to a vehicle or establish regulatory compliance. Keep independent backups outside the browser. Deleting site data can remove all local projects.

## Try Orion GT

1. Open **Calibration data** with **Basis** selected. Check `IdleSpeed` and its raw value of 800 rpm in the fresh example.
2. Open **Comparison** and compare **Basis** with **Winter**. The winter value is 100 rpm higher. Return to **Calibration data** to make an edit and explain it in the comment.
3. Open **Audit log** to inspect the revision, its predecessor and its SHA-256 hash. **Print / PDF** includes all entries matching your search.
4. Choose **Export → Project as JSON** or **Project as SQLite** to save the complete history. Keep the checksum separately. A local copy shares the same browser storage.

## Four short guides

Each guide has an English step list synchronized with the original German screen recording. Use the arrows to pause at a chapter. The 50 steps remain readable offline once the app is cached. To keep the videos offline, choose **Save WebM** while connected.

| Guide | What to look for |
| --- | --- |
| [01 · Winter Trial](https://upgrade92.github.io/SolveEtCalibra/?film=01&lang=en) | Add the missing `THM_01`, inspect `EgrLimit` and `ShiftUp`, then verify the saved manifest. |
| [02 · Delta and three-way merge](https://upgrade92.github.io/SolveEtCalibra/?film=02&lang=en) | Compare **Basis** and **Winter** and resolve a conflict as Calibration Pilot. |
| [03 · Review and SUMS audit](https://upgrade92.github.io/SolveEtCalibra/?film=03&lang=en) | Follow the engineer, Type Approval Authority and pilot through separate review and release steps. |
| [04 · Project copy and recovery](https://upgrade92.github.io/SolveEtCalibra/?film=04&lang=en) | Work in two tabs and restore a backup under a new project ID. |

## Language and data

**DE | EN** switches language in place, including in dialogs. A valid `?lang=en` or `?lang=de` takes precedence over the saved browser preference. German is the default. Changing the display language preserves draft inputs, IDs, original notes, project files and checksums. The built-in examples have translated display labels and English readings of the 15 original Orion GT notes. Their original identifiers remain available in the evidence.

## Run locally

Use Node.js 24 or later. Run `npm ci --ignore-scripts` and `npm run dev`. For verification, run `npm test`, `npm run build`, `npx playwright install chromium` and `npm run e2e`.

[Validation report (DE)](docs/VALIDATION.md) · [CI results](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml) · [AGPL-3.0-only](LICENSE) · [Commercial licensing](COMMERCIAL.md)
