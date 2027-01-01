import originals from '../demos.json' with { type: 'json' }

// Keyed by film and start time so a language change never changes the media or the timeline.
type Guide = {
  title: string
  summary: string
  steps: Record<number, readonly [label: string, instruction: string]>
}

export const guides: Record<string, Guide> = {
  '01': {
    title: 'Winter Trial',
    summary: 'Compare five control units and verify the manifest locally.',
    steps: {
      0: [
        'Preflight check',
        'THM_01 is missing from the isolated Winter Trial. The evidence is still locked.',
      ],
      5: [
        'Add thermal management',
        'Select Thermal management (Thermik) to include all five control units.',
      ],
      10: ['View evidence', 'Compare Winter_02 with Serie_01. Two revisions have changed.'],
      15: ['Check the engine', 'Expand ECM_01 and check the new value of EgrLimit.'],
      20: [
        'Interpret the change',
        'EgrLimit drops from 28% to 26%. The RXSWIN identifier changes too.',
      ],
      25: ['Check the transmission', 'Expand TCM_01. How has the shift point changed?'],
      30: [
        'Read the shift point',
        'ShiftUp increases from 3,200 to 3,300 rpm, a difference of 100 rpm.',
      ],
      35: ['Save the manifest', 'Download the JSON file and keep its SHA-256 checksum separately.'],
      40: ['Compare the file', 'Select the saved manifest again to verify it locally.'],
      45: [
        'Interpret the result',
        'The bytes match. You still need independent evidence of the file’s origin.',
      ],
    },
  },
  '02': {
    title: 'Delta and three-way merge',
    summary: 'Compare Basis with Winter, resolve a value conflict and record your reasoning.',
    steps: {
      0: ['Compare revisions', 'As Calibration Pilot, open Comparison for Basis and Winter.'],
      4: ['Read the difference', 'IdleSpeed is 100 rpm higher in Winter. This view is read-only.'],
      9: ['Select the target', 'Return to Calibration data. Basis is the active variant.'],
      13: ['Edit the value', 'Change the idle speed in Basis from 800 to 820 rpm.'],
      17: ['Explain the change', 'Describe the trial in the comment field.'],
      21: ['Save the revision', 'Save the change on the target branch. Winter remains unchanged.'],
      25: [
        'Open the source branch',
        'Open Variants → Branch & merge and check that Winter is the source.',
      ],
      29: [
        'Identify the conflict',
        'Compare both branches with their common starting value of 780 rpm.',
      ],
      34: [
        'Resolve the conflict',
        'The two values for IdleSpeed are 820 and 900 rpm. Choose the Winter value.',
      ],
      39: ['Record the decision', 'Explain why the Winter value takes priority for this trial.'],
      43: ['Merge the changes', 'Apply your resolution together with the uncontested values.'],
      47: ['Open the result', 'Open Calibration data for Basis again.'],
      51: [
        'Verify the merge',
        'Basis now shows 900 rpm. The next review applies to this new revision.',
      ],
    },
  },
  '03': {
    title: 'Review and SUMS audit',
    summary: 'Follow a local review and release across roles in a UN ECE R156 example.',
    steps: {
      0: [
        'Understand the roles',
        'Select Calibration Engineer. All roles in this example are simulated locally.',
      ],
      5: [
        'Open the review',
        'Open Review & release → Review and inspect the CB Warning for Basis.',
      ],
      10: [
        'Check the release block',
        'A review is pending. The engineer cannot release the revision.',
      ],
      15: [
        'Select the reviewer',
        'Switch to Type Approval Authority and check the exact revision.',
      ],
      20: ['Document the finding', 'Explain your decision for the parameter that requires review.'],
      24: ['Confirm the review', 'Confirm the review. Release is a separate step.'],
      29: ['Switch roles', 'Switch to Calibration Pilot and check the review status.'],
      33: [
        'Explain the release',
        'Refer to the review when documenting why the sample revision can be released.',
      ],
      37: ['Release the revision', 'Release the reviewed revision and check the confirmation.'],
      42: [
        'Open the SUMS audit',
        'Open the audit log. The release and review have separate entries.',
      ],
      46: [
        'Inspect the release',
        'Expand the release and compare the revision with its predecessor.',
      ],
      51: [
        'Interpret the evidence',
        'The history supports SUMS documentation. The demonstration does not establish compliance.',
      ],
    },
  },
  '04': {
    title: 'Project copy and recovery',
    summary: 'Work in two tabs and restore an external backup under a new project ID.',
    steps: {
      0: ['Open Projects', 'Open project management for the main project.'],
      3: ['Create a copy', 'Choose a local copy for the second trial setup.'],
      6: ['Name the copy', 'Enter Winter Nord as the local project name.'],
      9: ['Save the copy', 'Copy the saved history into a separate project.'],
      12: ['Open in parallel', 'Open Winter Nord in a second tab. Both variants are called Basis.'],
      16: ['Edit the copy', 'In Winter Nord, save 824 rpm and explain the change.'],
      20: [
        'Edit the main project',
        'Return to the first tab and save 819 rpm for Basis independently.',
      ],
      24: ['Prepare a backup', 'Open Projects in the main project where you saved 819 rpm.'],
      27: ['Choose Export', 'Create a backup outside the browser.'],
      30: ['Save the file', 'Download the project as JSON and keep the checksum separately.'],
      34: [
        'Simulate file damage',
        'The recording uses a test profile to simulate damage to the main file. The project fails to open.',
      ],
      38: ['Start recovery', 'Choose to restore from an external backup.'],
      42: [
        'Select the backup',
        'Load the saved JSON file and name the restored project Rückspiel.',
      ],
      46: ['Assign a new ID', 'Open the backup as a new project. The damaged file is preserved.'],
      50: [
        'Compare the projects',
        'Rückspiel contains 819 rpm. Winter Nord retains its own value of 824 rpm.',
      ],
    },
  },
}

const translated = originals.map((film) => {
  const { title, summary, steps } = guides[film.id]!
  const chapters = film.chapters.map(({ start }) => {
    const [label, instruction] = steps[start]!
    return { start, label, instruction }
  })
  return { ...film, title, summary, chapters }
})

export const demos = { de: originals, en: translated }
