# SolveEtCalibra

[DE](README.md) | **EN**

[Open workspace](https://upgrade92.github.io/SolveEtCalibra/?lang=en) · [Go straight to the editor](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=en) · [Start the isolated Winter Trial](https://upgrade92.github.io/SolveEtCalibra/?demo=winter&lang=en) · [Open the learning centre](https://upgrade92.github.io/SolveEtCalibra/?learn=01&lang=en)

SolveEtCalibra is a local, browser-based calibration workbench. Explore A2L parameters, compare variants, resolve changes and follow a revision through review and release to a vehicle configuration.

**Development build 0.1.0** uses synthetic Orion GT data and locally simulated roles. It does not connect to a vehicle or establish regulatory compliance. Keep independent backups outside the browser. Deleting site data can remove all local projects.

## Learning centre · 6 episodes and 4 short videos

[**Start with Orion GT**](https://upgrade92.github.io/SolveEtCalibra/?learn=01&lang=en) or jump straight to a question. One player covers six episodes in the English interface (11:30) and four short videos in the German interface (3:37). All 119 chapters include written instructions and subtitles in English and German. The videos are silent.

| Episode | Time | What to check |
| --- | --- | --- |
| [01 · Getting Started](https://upgrade92.github.io/SolveEtCalibra/?learn=01&lang=en) | 1:30 | Find `IdleSpeed` and return to an unfinished edit. |
| [02 · Calibration & Variants](https://upgrade92.github.io/SolveEtCalibra/?learn=02&lang=en) | 2:00 | Compare Basis with Winter and inspect a preview for 200 variants. |
| [03 · Vehicle Integration](https://upgrade92.github.io/SolveEtCalibra/?learn=03&lang=en) | 1:30 | Add the missing `THM_01` and check the Winter Trial manifest. |
| [04 · Review & Release](https://upgrade92.github.io/SolveEtCalibra/?learn=04&lang=en) | 2:00 | Separate approval from release and read the SUMS audit trail. |
| [05 · End-to-End Traceability](https://upgrade92.github.io/SolveEtCalibra/?learn=05&lang=en) | 2:30 | Find out why withdrawing `BENCH-02` affects B and C while A is unaffected. |
| [06 · Pilot & Evidence](https://upgrade92.github.io/SolveEtCalibra/?learn=06&lang=en) | 2:00 | Spot a duplicate event, a unit mismatch and an unresolved finding in the returned archive. |

Read the steps without fetching a video. **Play video** loads the selected video. **Save offline** keeps it in this browser. You can also download the video and subtitles separately. [Playback and offline use](docs/LEARNING_CENTRE.md#english-quick-start) · [Four short videos](#four-short-guides)

## Try the Orion GT sample

Select **Projects → Create Orion GT sample**, choose a local name and open it in a new tab. Your existing projects stay intact. This also works if you started with an earlier sample.

- **Calibrate → Calibration data** shows 32 engine values. Open **Map · TorqueMap** and select 335 Nm at 4000 rpm and 100% pedal position. This opens `TorqueMap[10]` in the editor. **Curve · FanDuty** shows six cooling fan values.
- **Review & release → Tasks** shows three tasks in **Basis**. Select **Entire project** to see the completed transmission task as well.
- Under **Review & release → Review**, choose **Type Approval Authority** and explain your decision in the comment. **Reject review** blocks the exact revision on every branch using it. A correction requires a new review. The previous decision and its reason remain in the audit log.

Hover, focus or tap a disabled action to find out what is missing. **Escape** dismisses the hint.

## Where to start

- **Work on a project** – Choose **Open calibration** or pick a local copy under **Projects**. Use **Workspace** and **Resume** to return to an edit in the same tab. Save before reloading or changing variants. Only the last area is remembered for each project.
- **Find a specific item** – Press **Ctrl + K** or **⌘ + K** and try `StartSpeed`, `Startdrehzahl` or `CR-291`. Use the arrow keys to choose a hit, Enter to open it and Escape to cancel. **Back to …** returns to the previous form with its draft intact. Parameter results cover the active variant. Work orders and evidence cover the active project. Other projects appear by catalogue name and ID only. Other projects open in a separate tab when selected. The learning centre and examples open in the current tab. Use **Back to workbench** to resume your draft before reloading or closing the tab.
- **Work by keyboard** – After opening a parameter result, press **Tab** and **Enter** on **Go to selected parameter**. The raw value field gives the parameter ID, physical limits and preview. **Escape** closes the current dialog and restores focus. [Keyboard guide and test scope](docs/ACCESSIBILITY.md#keyboard-guide)
- **Investigate a block** – Select **Blocked variants** under **Saved variants** to see the affected variants. **Open tasks** covers the whole project.
- **Try a guided example** – **Start Winter Trial**, [**Trace a change**](https://upgrade92.github.io/SolveEtCalibra/?guide=CR-291&lang=en) and **Check pilot archive** use synthetic data in the current tab. Find the evidence index and handoff under **Pilot & evidence**.
- **Observe first use** – Share only the [assignment](https://upgrade92.github.io/SolveEtCalibra/?first-use=task&lang=en) with the participant. Open the [moderator view](https://upgrade92.github.io/SolveEtCalibra/?first-use=observe&lang=en) on a separate screen. It starts in rehearsal mode. Save the private record locally before closing the tab. The [five-person field test](docs/FIRST_USE.md#moderator-quick-start) is still pending.

Use the first Tab stop to skip navigation. Escape closes the mobile menu and returns focus to the menu button. Use Ctrl-click or Cmd-click to open a link alongside the workbench.

## Why do two vehicles need another review?

[Trace a change](https://upgrade92.github.io/SolveEtCalibra/?guide=CR-291&lang=en) · [Go to revocation](https://upgrade92.github.io/SolveEtCalibra/?guide=CR-291&step=withdrawal&vehicle=C&lang=en) · [Keyboard walkthrough](docs/GUIDED_TRACE.md#english-walkthrough)

Follow cold-start order `CR-291` through two value changes to the pilot archive. In step 4, choose **Try winter.cdfx**. All seven values match, but this is the outgoing file. Choose **Check return.cdfx** to continue.

In step 6, select **Vehicle C**, open the order and return to the vehicle. Revoking `BENCH-02` affects B and C. A still uses the earlier revision. Replaying the archive reproduces the original decision and leaves the new review open.

## One second past the escalation deadline

[Open Incident and rollback](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&runbook=1&lang=en) · [Example protocol](examples/e8/pilot-runbook.json) · [Test cases](tests/pilot-runbook.test.ts)

The update fails its startup check. Select **Late escalation**, focus the slider and press Left to move from 181 to 180 seconds. Both runs verify the previous version after 1,080 seconds. Only the second meets the escalation deadline. Choose **Save protocol**, then **Open protocol** in a fresh offline session to repeat the checks. The protocol includes the pilot archive.

This synthetic rehearsal for `INC-291` changes no system and grants no operating approval. Run `npm run --silent check:runbook -- examples/e8/pilot-runbook.json` to reproduce the result locally.

## Verify a pilot archive in a fresh session

[Open the archive checker](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&archive=1&lang=en) · [Example archive](examples/e8/pilot-archive.json) · [Digest](examples/e8/pilot-archive.sha256) · [Guide and CLI in German](docs/PILOT_ARCHIVE.md)

Choose **Open deviation**. All twelve files match and all six items have evidence, yet `OBS-01` still blocks the handoff. **Foreign evidence** shows why rebuilding the inventory after replacing a record still fails the check.

To try a round trip, use **Save pilot archive** and **Save digest** in the synthetic handoff form. In a fresh session, choose **Open archive**, then **Load digest** using the digest received separately. The review runs locally without a saved project. A matching digest confirms the file bytes only. It cannot establish the sender’s identity.

## Review a pilot handoff

[Open the handoff form](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&lang=en) · [Blank form](examples/e8/pilot-handoff-template.json) · [Complete example](examples/e8/pilot-handoff.json) · [Test cases and limits in German](docs/PILOT_HANDOFF.md)

Choose **Open deviation**. All six items pass, yet the missing closure record for the return receipt blocks handoff. **RTO exceeded by 1 s** shows why finishing a restore before the deadline can still leave too little time for verification.

Choose **Fill in form**, link the records, select a recovery run and check each item. Close the deviation after checking the replacement receipt. Save the form and report separately before reloading. To verify the example locally, run `npm run --silent check:handoff -- examples/e8/pilot-handoff.json`. This synthetic exercise grants no licence, operating approval or independent signature.

## Qualification kit for the pilot case

[Open the kit](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&kit=1&lang=en) · [Blank template](examples/e7/qualification-template.json) · [Completed example](examples/e7/qualification-kit.json) · [Test plan](contracts/e7/qualification-plan.json)

Select **Incorrect finding** to see how `REQ-07` catches a reference to `BENCH-01` when the withdrawn report is `BENCH-02`. The other six pairs remain available for review. Choose **Fill in template** to document scope, impact, error detection and changes. **Run test pairs** generates fresh evidence from the synthetic `CR-291` case. Save the kit and report locally or check the downloaded JSON with `npm run --silent check:kit -- qualification-draft.json`.

This exercise checks completeness. Independent assessment, the Tool Confidence Level and release approval remain open.

## Compare teams across twelve cases

[Open the pilot trial](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&pilot=1&lang=en) · [Trial protocol in German](docs/PILOT_CASES.md) · [Tests](tests/pilot-cases.test.ts)

Which vehicles use the report, and is it still valid on the specified date? **Team North** and **Team South** start in separate tabs using the same trial code. Each team reviews twelve cases in a different order. For each case one team reads the sources separately while the other compares them side by side.

Choose **Save team file** after the last case. On the start page choose **Review submissions** and select both JSON files together. The review shows every finding against the expected answer. Any error or aborted case blocks the time comparison. The synthetic exercise cannot establish gains over a customer workflow.

## One order, two vehicle configurations

[Open the pilot case](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&trace=1&lang=en) · [Sample archive](examples/e7/cold/trace.json) · [Plan](contracts/e7/change-plan.json) · [Tests](tests/change-trace.test.ts)

Select **After revocation**, then **Vehicle C**. Vehicles B and C share the new ECM revision and bench report `BENCH-02`. A keeps its production baseline. Use **Trace from** to look up either report. The **Historical decision** stays unchanged.

Select **EgrLimit outside scope** to see a valid calibration rejected because order `CR-291` only allows IdleSpeed and one StartSpeed operating point. The offline case uses synthetic data and leaves your project untouched.

```sh
npm run --silent check:trace -- examples/e7/cold/trace.json
npm run --silent check:trace -- --after-revocation examples/e7/cold/trace.json
```

The second command deliberately returns exit code `2` with `REVOKED`. The optional second reader `python3 scripts/check-trace.py` needs `jsonschema`. The exercise grants no real vehicle approval.

## Compare variants and export a backup

1. From the workspace choose **Calibrate → Calibration data** with **Basis** selected. Check `IdleSpeed` and its raw value of 800 rpm in the fresh example.
2. Open **Variants → Comparison** and compare **Basis** with **Winter**. The winter value is 100 rpm higher. Return to **Calibration data** to make an edit and explain it in the comment.
3. Open **Review & release → Audit log** to inspect the revision, its predecessor and its SHA-256 hash. **Print / PDF** includes all entries matching your search.
4. Choose **Export → Project as JSON** or **Project as SQLite** to save the complete history. Keep the checksum separately. A local copy shares the same browser storage.

## Explore the API contract across two sites

[Open the interactive contract](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&lang=en) · [OpenAPI document](contracts/e6/openapi.json) · [Contract tests](tests/enterprise-contract.test.ts)

Graz imports a revision based on version 7. The response is lost. Compare **Request** and **Response** to see how a retry returns version 8, why reusing the import ID with a different build fails and how Ingolstadt detects a stale offline revision. Follow the remaining steps through rule checks and release evidence.

The guide displays synthetic messages without reading projects or calling an API. Run `npm run check:contract` locally. Identity verification, signing and the service belong to a separate private deployment.

### Check response sequences

[Compare 18 responses](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&trace=1&lang=en) · [Reference transcript](examples/e6/orion-responses.json) · [Sequence tests](tests/enterprise-conformance.test.ts)

Choose **Changed retry**. At step 13 the server would return the current version 9, even though the original request returned version 8. Both messages pass individual schema checks. The sequence check shows the first mismatch. A reference run and six deliberately altered cases are available offline after installation.

Select **Download transcript** and run `npm run --silent check:conformance -- orion-retry.json` from the repository root, using the path to your download. This example should exit with code `2`. The included `examples/e6/orion-responses.json` should exit with `0`. Use synthetic data only. This check cannot establish identity or verify a signature.

### Check recovery after an outage

[Compare four checkpoints](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&recovery=1&lang=en) · [Synthetic snapshots](examples/e6/orion-recovery.json) · [Recovery tests](tests/enterprise-recovery.test.ts)

Choose **Duplicate approval**. All 18 responses are valid, yet `release-042` appears twice after a retry. Switch between **Restored** and **Retried** to locate the first mismatch. Save the responses and snapshots separately.

Run the reference check below. Replace the second path with your downloaded `orion-recovery-duplicate.json` to reproduce `DUPLICATE` and exit code `2`. These synthetic checks leave projects untouched. A production restore still requires separate verification.

```sh
npm run --silent check:recovery -- examples/e6/orion-responses.json examples/e6/orion-recovery.json
```

## Check ALM events for Orion GT

[Compare deliveries](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&lang=en) · [JSON schema](contracts/e7/alm-events.schema.json) · [Reference file](examples/e7/orion-events.json) · [Contract tests](tests/alm-events.test.ts)

At **step 5**, Jira retries version 41 after the item has reached version 42. Compare **Acknowledgement** with **Current state**. The original reply is still available and the item stays at version 42. Seven deliveries produce four changes and three retries.

Choose **Version gap** and **Save events**. Run the command below for the reference file. Substitute the path to `orion-alm-gap.json` to reproduce `GAP` at step 4 with exit code `2`.

```sh
npm run --silent check:alm -- examples/e7/orion-events.json
```

These synthetic Jira and Codebeamer examples work offline after installation. No external system is connected. Verifying an item cannot authorize a vehicle release.

## Cross-check addresses, values and affected vehicles

[Independent review](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&review=1&lang=en) · [Sample files](examples/e7/review/boreal) · [CLI and procedure in German](docs/INDEPENDENT_REVIEW.md)

Open **Pilot & evidence → Independent review**. Select **Shifted address**. The display still reads 300 Nm at `Torque[4]`, but the second reading points to `0x1000A` instead of `0x10008`. **Reference run** compares both maps and shows how revoking either report affects the three vehicles. Download the machine-readable JSON or a text report.

The standalone Python reader receives the package and two notices without the expected findings. The browser compares its recorded output with the workbench and the separately frozen reference. These are synthetic data. Independent field acceptance remains open.

## Hand over evidence and review a revocation

[Evidence package & revocation](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&package=1&lang=en) · [Sample inputs](examples/e7/packages/boreal) · [Instructions in German](docs/EVIDENCE_PACKAGE.md)

Open **Pilot & evidence → Evidence package & revocation**. Select **Apply revocation**. Only `V-17A` and `V-17B` depend on `BENCH-02`. `V-16` uses its own report. **Replay history** reproduces the original approvals.

Use **Save package** and open **Sample files** to download the agreement, notice and digest. In a separate session select **Open package** and load the agreement and package, then add the notice and digest together. The example uses synthetic data. In an actual handover retain the agreement and notice digest independently. The package contains unencrypted originals. Review its scope before sharing.

## Trace a work order to the vehicle and back

[Verify evidence chain](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&plan=1&lang=en) · [Sample files](examples/e7/plans) · [File contract in German](docs/EVIDENCE_PLAN.md)

Open **Pilot & evidence → Verify evidence chain**. In Boreal, select `V-17B` and **Back to order** to trace the 280 to 300 Nm edit to `WO-17`. Solstice uses the same report ID for a pump. Choose **Report swapped** to see why `BENCH-02` from the other project stops the check.

**Local files** accepts a separately retained plan digest, a versioned plan and the actual sources, up to 256 KiB each. For the same check in the CLI, run the following from the repository root.

```sh
d=examples/e7/plans/solstice
npm run check:evidence-plan -- "$d/plan.sha256" "$d/plan.json" "$d/sources.json"
```

Both trials are synthetic. Field acceptance and an independent readback in the target tool remain open.

## Prepare a tool readback

[Verify tool readback](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&readback=1&lang=en) · [Test files](examples/e7/readback) · [File contract and CLI in German](docs/TOOL_READBACK.md)

Open **Integration & API → Verify tool readback → Axes swapped**. Both readings show 300 Nm. The target places temperature on the speed axis. The check stops at `Torque[4]` with `AXES` even though ten of the eleven cells match.

For local trials, select the independently retained plan digest and the six files together. The checker compares the A2L and parameter image with the CDFX handoff, receipt and separately captured values. The offline example uses synthetic data. Field acceptance in a named INCA or CANape release remains open.

## Calibration round trip

[Compare the map](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&roundtrip=1&lang=en) · [Mapping](contracts/e7/bench-map.json) · [Return schema](contracts/e7/bench-return.schema.json) · [Contract tests](tests/exchange-roundtrip.test.ts)

Select **300 Nm** at 1,500 rpm and 30 °C. Follow `Torque[4]` to `TQ[1,1]` and compare the raw value, type, address and axes. Then choose **Same text, different raw value**. Both sides display “Hot” for `Band`. The change from 22 to 23 still stops the comparison.

Download **Handoff · CDFX** and **Return · JSON**. Expand **Files and checksums** for both SHA-256 values. Run the command below for the reference pair.

```sh
npm run --silent check:roundtrip -- examples/e7/bench.cdfx examples/e7/bench-return.json
```

Replace the second path with your downloaded `bench-return-raw.json` to reproduce `RAW` and exit code `2`. All eleven cases use synthetic data. Validation with specific INCA and CANape versions remains open.

## Evidence index for tool qualification and SUMS

[Inspect the evidence](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&evidence=1&lang=en) · [Test plan](contracts/e7/orion-evidence-plan.json) · [Example index](examples/e7/orion-evidence.json) · [Contract tests](tests/qualification-evidence.test.ts)

In the **Reference run**, switch from **As recorded** to **After revocation**. Three of five references remain valid. Choose **Work items** to trace the link to the revoked proof. Expand **Files and checksums** to save the report.

```sh
npm run --silent check:qualification -- examples/e7/orion-evidence.json
npm run --silent check:qualification -- --after-revocation examples/e7/orion-evidence.json
```

The second command deliberately returns exit code `2` with `REVOKED`. Both runs use identical index bytes. This synthetic check covers completeness only. It grants no tool qualification or vehicle approval.

## Apply one change to 200 variants

1. Choose **Variant series → Example with 200 variants**. Import `GT-200.json` under a new project name, then select **Switch here**. Your original project stays separate.
2. As **Calibration Pilot**, open **Variant series**. Rule `GT_Cold` proposes 850 rpm for `IdleSpeed`. The mandatory check catches 790 rpm. The statistical check misses that violation and flags the permitted 1,100 rpm.
3. Review all eleven pages, confirm the targets, add a comment and choose **Commit entire batch**. Expect 200 unchanged targets and one excluded reference after the commit. A single blocked target prevents the entire batch.

Under **Review**, the **Type Approval Authority** can require a test bench report for an xCU. The report must match the exact revision and policy. Obtain the expected SHA-256 separately. A checksum alone cannot identify the tester. [Rule and report details in German](docs/VARIANT_SERIES.md)

## Find calibration values in a full image

In [Calibration data](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=en) choose **Import → Inspect full image → HEX example**. Search for `Torque[4]` to find 300 Nm at `0x00010008`, split across two records. The **S19 example** reproduces all 14 cells. The calibration segment contains 24 parameter bytes, 8 other bytes and 16 unoccupied addresses.

In the **BIN example**, expand **File ranges and target addresses**. File offsets 37 and 38 belong to different blocks and together yield the same 300 Nm. The [BIN map](examples/partial-image/orion.bin.map.json) binds all seven ranges to their addresses and SHA-256 digests. Truncation or swapped blocks stop the check.

For **Check local files**, supply a single-module A2L, a segment map and an image. Confirm the target identifier, base address and map digest separately. This read-only check leaves the project and any draft unchanged. [Sample files](examples/partial-image) · [Instructions and limits](docs/PARTIAL_IMAGE.md#english-quick-start)

## Compare a full image with a separate readback

Open [Compare full image](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&imageReadback=1&lang=en). Switch from **Reference run** to **Wrong operating point**. The address `0x00010008` and the value of 300 Nm still match, but the readback reports 2000 rpm instead of 1500 rpm. The check stops with 13 of 14 cells matching. Expand **Sample files** to download the inputs.

[Local files and CLI](docs/IMAGE_READBACK.md#english-quick-start) · [Fixtures](examples/e7/image-readback) · [Second reader](scripts/check-image-readback.py). Local results contain status, field names and counts only. A real INCA or CANape readback is still pending.

## Check three readbacks for one tool version

Open [**Check readback corpus**](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&corpus=1&lang=en) under **Integration & API**. The synthetic `RC-31` case checks a map, an indirect curve and a full image. Select **Shifted axis**. The torque is still 300 Nm, yet only 30 of 31 cells match. Run 03 fails the whole corpus. **Missing run** shows why the denominator stays fixed when a delivery is incomplete.

[Local files and CLI](docs/READBACK_CORPUS.md#english-quick-start) · [Fixtures](examples/e7/readback-corpus) · [Second reader](scripts/check-readback-corpus.py). Field acceptance requires three approved sources per target version and independent readback at the operator’s site.

## Check an A2L before importing it

Open [Calibration data](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=en) and choose **Import → Check A2L compatibility → Three outcomes**. One of three objects and three of six cells are technically writable. Search for `Flow[1]` and expand the row to check its source line and address. The missing inverse blocks the entire import. **Save report as JSON** exports all findings without changing the project.

Use **Check local files** to select your A2L, includes and any required parameter image. Percentages appear only after a complete match against an independently prepared `*.reference.json` inventory. If parsing stops, coverage remains unknown. [Examples](examples/a2l-compatibility) · [Profile and limits in German](docs/A2L_COMPATIBILITY.md)

## Set a pump flow in engineering units

In a project copy, open [Calibration data](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=en) as **Calibration Pilot**. Choose **Import → Formula conversion · FORMULA → Without inverse**. The preview shows raw code 120 as 144 l/h. The missing `FORMULA_INV` blocks the entire import. Close the dialog, reopen the same section and choose **With inverse**. Add `PumpBench` as a new variant with a comment.

For `PumpFlow`, enter `144.001` in **Physical setpoint**. This falls between two codes and is rejected. Enter `225` l/h and choose **Use raw value · 150**. Check the preview and save with a comment. A HEX or S-record export now contains `96` instead of `78` at `0x3000` in hexadecimal. The temperature bytes remain `01 40`.

The local formula subset requires a strictly monotonic conversion and a verified inverse for every code of an 8- or 16-bit integer type. Wider types and one-way conversions are preview-only. [Examples](examples/a2l-formula) · [Profile and test vectors in German](docs/A2L_FORMULA.md)

## Try one curve with two lengths

In a project copy, open [Calibration data](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=en) as **Calibration Pilot**. Choose **Import → Dynamic curve · NO_AXIS_PTS_X**. Compare the two direct examples. The same A2L allows four points. With two active points, `FNC_VALUES` starts at `0x2008`. With three, it starts at `0x200A`.

Choose **3 points · PWORD / PLONG** to inspect the pointer slots and their targets. Import `CurveIndirect` as a new variant with a comment. `Torque[1]` holds 200 Nm at 2,000 rpm at address `0x2082`. Changing it to 520 replaces the two bytes `C8 00` with `08 02`. Patching stops if the target has a different count or pointer, even if the values match.

For your own data, select the A2L, any includes and one complete HEX or S-record parameter image together. This imports all values in one revision. Only absolute 16- and 32-bit pointers within the same declared data segment are supported. Keep the original image with the A2L. [Synthetic examples](examples/a2l-dynamic) · [Storage plan and limits in German](docs/A2L_DYNAMIC_LAYOUT.md)

## Try a shared word

Open [Calibration data](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=en) in a project copy as **Calibration Pilot**. Choose **Import → Shared word · BIT_MASK → 1 · Check structure · flags.a2l**. Keep the new variant `BitFields`, add a comment and confirm. Open **Import** again, choose **2 · Check values · flags.hex** and confirm with a comment.

At address `0x1234`, change `FanDuty` from raw 3 to 5. The duty cycle rises from 30% to 50%. `HeatLevel` stays at 6. The exported word changes from `A6 5B` to `A6 6B`. A patch applied to the separate synthetic target changes `C6 5A` to `C6 6A`. The different unassigned bits belong to the target.

The local profile supports disjoint masks on direct unsigned scalars. Keep the original parameter image. CDFX carries the defined fields only. After an A2L migration, reimport the matching parameter image to restore any unassigned bits before exporting HEX or S19. [Sample files](examples/a2l-mask) · [Test vectors and limits in German](docs/A2L_BIT_MASK.md)

## Try embedded axes

In a project copy, open [Calibration data](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=en) as **Calibration Pilot**. Choose **Import → Embedded axes · STD_AXIS → 1 · Check structure** and add `DirectMap` as a new variant with a comment. Open **Import** again. The empty sample offers **2 · Check values**. Confirm the eleven entries with a comment.

Select the 300 Nm cell, `Torque[4]`, at 1,500 rpm and 30 °C. Change the raw value of `Torque.X[1]` from 150 to 165. The middle column now applies at 1,650 rpm. The torque value stays at 300 Nm. CDFX carries the axis values inside the map. A patch that would leave the embedded axes inconsistent with the released revision is blocked.

This profile accepts direct curves and maps with fixed point counts declared by `FIX_NO_AXIS_PTS_X` or `FIX_NO_AXIS_PTS_Y`. For counters, explicit padding or pointers, use the [paired image import](#try-one-curve-with-two-lengths). The [examples](examples/a2l-std) are synthetic. Read the [storage plan and patch exercise in German](docs/A2L_STD_AXIS.md) or the [pilot roadmap](docs/PRODUCT_ROADMAP.md#vom-ersten-datensatz-zum-bezahlten-piloten).

## Load a multi-file A2L

Open [Calibration data](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=en) and choose **Import → Multiple A2L files · /include → Preview four sample files**. Expect **11 parameters** in module `ECU`. Expand **Sources and checksums (4)** to trace each include and check the SHA-256 digests. Close the preview to leave the project unchanged.

For your own data, select the master file and its fragments together. Use **Switch to folder selection** for nested paths. Choose the master and module if prompted. The importer resolves only supplied files and stops on missing, ambiguous, cyclic or unused sources. The local profile accepts up to 32 UTF-8 files, 8 MB, 16 levels and 64 includes. Vendor `#include` syntax is outside this profile.

After import, inspect a parameter to find its original file, line and column. **Export → ASAM A2L** saves the expanded module. Use **Save original** for each source. Project backups and audit JSON contain all originals, including other modules.

[Sample files](examples/a2l) · [Profile, examples and limits in German](docs/A2L_INCLUDES.md) · [Round-trip checks](tests/a2l-project.test.ts)

## Try the exchange workbench

Open **Import → E4 · Sample files** in a project copy. As **Calibration Pilot**, add [bench.a2l](examples/e4/bench.a2l) as a new variant and import [values.hex](examples/e4/values.hex). Search for `Torque[4]`. The expected value is 300 Nm at 1,500 rpm and 30 °C.

- Save **Export → CDFX · Profile 1**. Change `Mode` to `Off & idle` and save with a comment. Import the file to restore `Drive`. Text that represents an interval, such as `Hot` for `Band`, requires an explicit raw value.
- Release the revision under **Review**. In **Export → HEX / S-record · Patch an existing file**, select [bench.hex](examples/e4/bench.hex) or [bench.s19](examples/e4/bench.s19) and enter `Torque[0], Torque[1]`. Expect four changed bytes in three records. Save the verified copy. Stop if the scope of any signature or additional integrity check is unclear.

[Profile 1 (DE)](docs/EXCHANGE_PROFILE.md) accepts exact SEC-CDFX/1 documents for the same xCU and A2L source. Interoperability with third-party CDF tools remains unverified. Only use the provided synthetic images for this exercise.

## Check an integration rule

Use a fresh copy of the Orion GT example. Under **Review**, confirm the review for **Basis** as **Type Approval Authority**, then release it as **Calibration Pilot**. Each decision needs a comment.

1. Open **Vehicle → New configuration → Integration rules** as **Type Approval Authority**. Load the [sample model](examples/e3/orion-model.json), inspect its rules and give a reason for activation. Activation binds every new vehicle in this project. Only a higher version for the same target can replace it.
2. Switch to **Calibration Pilot**. Select **Basis** and **Getriebe**. Load the [blocked pair](examples/e3/workshop-blocked.json). Rule `GT-01` prohibits combining those two software releases.
3. Load the [allowed pair](examples/e3/workshop-pass.json), enter a vehicle ID and comment, then create the configuration. Save its manifest and export the project as JSON. For CI, use `--model-sha256` with the independently approved model digest. [Format and CLI example (DE)](docs/INTEGRATION_RULES.md)

The sample uses synthetic measurements. The workbench compares submitted evidence with the model. It does not read hardware or verify deployment on a vehicle.

## Four short guides

Each guide has an English step list synchronized with the original German screen recording. Use the arrows to pause at a chapter. The 50 steps remain readable offline once the app is cached. To keep the videos offline, choose **Save offline** while connected.

| Guide | What to look for |
| --- | --- |
| [01 · Winter Trial](https://upgrade92.github.io/SolveEtCalibra/?film=01&lang=en) | Add the missing `THM_01`, inspect `EgrLimit` and `ShiftUp`, then verify the saved manifest. |
| [02 · Delta and three-way merge](https://upgrade92.github.io/SolveEtCalibra/?film=02&lang=en) | Compare **Basis** and **Winter** and resolve a conflict as Calibration Pilot. |
| [03 · Review and SUMS audit](https://upgrade92.github.io/SolveEtCalibra/?film=03&lang=en) | Follow the engineer, Type Approval Authority and pilot through separate review and release steps. |
| [04 · Project copy and recovery](https://upgrade92.github.io/SolveEtCalibra/?film=04&lang=en) | Work in two tabs and restore a backup under a new project ID. |

## Language and data

**DE | EN** switches language in place, including in dialogs. A valid `?lang=en` or `?lang=de` takes precedence over the saved browser preference. German is the default. Changing the display language preserves draft inputs, IDs, original notes, project files and checksums. The built-in examples have translated display labels and English readings of the 15 original Orion GT notes. Their original identifiers remain available in the evidence.

## Run locally

Use Node.js 24 or later. The tests also require Python 3.9+ as `python3`. The optional `npm run check:exchange` uses GNU `objcopy` to cross-check the fixture addresses. Run `npm ci --ignore-scripts` and `npm run dev`. For verification, run `npm test`, `npm run build`, `npx playwright install chromium` and `npm run e2e`.

[Validation report (DE)](docs/VALIDATION.md) · [CI results](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml) · [AGPL-3.0-only](LICENSE) · [Commercial licensing](COMMERCIAL.md)
