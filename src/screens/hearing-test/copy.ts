// Every word of the hearing test section, in one place for the copy pass (issue 11).
// Style: docs/COPY.md, checked with the humanizer skill. Figures: docs/FACTS.md. Alan services:
// docs/ALAN.md. " " is a no-break space, so "7 %" never breaks across two lines.

export const COPY = {
  section: {
    quiet: "What your watch can't hear.",
    title: 'Your hearing.',
    lede: 'Find out how well you follow a conversation in noise. Put on headphones and type the three digits you hear. About 2 minutes.',
    next: 'Next',
    skip: 'Skip this test',
  },

  steps: [
    { title: 'Put on headphones', text: 'A quick check that each ear hears its own side.' },
    { title: 'Set the volume', text: 'Loud enough to hear the noise clearly, and still comfortable.' },
    {
      title: 'Type the digits',
      text: (rounds: number) =>
        `${rounds} rounds of three digits in noise. The voice gets quieter when you're right, and louder when you're not.`,
    },
    { title: 'See your result', text: 'The doctor to see, and what Alan covers.' },
  ],

  // FACTS 1: Lancet Commission 2024, table 1 (hearing loss 7.0 %, high LDL cholesterol 6.9 %: both round to 7 %, the largest shares).
  why: {
    label: 'Why hearing',
    text: '7 % of dementia cases are linked to hearing loss. With high LDL cholesterol, it is the largest of the 14 factors (Lancet Commission, 2024). Hearing well keeps conversations easy.',
  },

  // Issue 04; FACTS 6c and 6e.
  disclaimer: "An orientation test inspired by the digits-in-noise test behind WHO's hearWHO app. Not a diagnosis.",

  headphones: {
    label: '01 / Headphones',
    title: 'Put on your headphones.',
    text: 'Play the sound, then tap the ear that heard it.',
    play: 'Play the sound',
    again: 'Play it again',
    which: 'Which ear heard the sound?',
    left: 'Left ear',
    right: 'Right ear',
    wrong: 'That was the other ear. Check that your headphones are on the right way round, then try again.',
    retry: 'Try again',
    passed: 'Both ears work. Now set the volume.',
  },

  volume: {
    label: '02 / Volume',
    title: 'Set a comfortable volume.',
    text: 'Play the sample: three digits in noise, as in the test. Turn the volume up until the noise is clear but comfortable, then leave it there.',
    play: 'Play the sample',
    playing: 'Playing…',
    slider: 'Volume',
    start: 'Start the test',
  },

  test: {
    label: '03 / Digits',
    round: (n: number, rounds: number) => `Round ${n} of ${rounds}`,
    listen: 'Listen.',
    type: 'Type the three digits you heard.',
    hint: "Not sure? Take a guess. It's part of the test.",
    delete: 'Delete digit',
    confirm: 'Confirm digits',
    stop: 'Stop the test',
    paused: "The sound stopped early, so this round doesn't count.",
    resume: 'Resume the test',
    slots: 'Digits typed',
  },

  result: {
    label: '04 / Result',
    green: 'Your hearing in noise looks good.',
    orange: 'Your hearing is worth an ENT check.',
    explain:
      'This is how quiet the voice could get, against the noise, while you still got half the rounds right. Lower is better.',
    better: 'Better',
    worse: 'Worse',
    gauge: (srt: string) =>
      `Your result, ${srt} dB, on a scale from −20 to +10 dB. Above −7.5 dB, an ENT check is worth it.`,
    whoLabel: 'Who to see',
    // FACTS 9a: only an ENT, or a GP trained in medical otology, writes the first prescription.
    whoOrange: 'An ENT doctor. Only an ENT, or a GP trained in otology, can write a first prescription for hearing aids.',
    // FACTS 1: the Lancet recommendation also says to reduce exposure to noise.
    whoGreen: 'No one for now. Protect your ears from loud noise, and see an ENT doctor if dinners out get harder to follow.',
    coversLabel: 'What Alan covers',
    // ALAN, Hearing, and FACTS 9a: class I at €950 per ear, €240 + €710, renewal every 4 years.
    covers: [
      "Class I hearing aids are €0 with Alan, through 100 % Santé (France's zero out-of-pocket scheme).",
      'The price is capped at €950 per ear: the Sécurité sociale (public health insurance) pays €240 and Alan pays €710.',
      'You can renew them every 4 years.',
    ],
    // ALAN, Access to doctors: Alan Map shows fees and estimates the reimbursement.
    map: 'Find an ENT on Alan Map',
    mapNote: "Alan Map shows each ENT's fees and estimates your reimbursement before you book.",
    mapDemo: 'In the Alan app, this button opens Alan Map.',
    retake: 'Retake the test',
  },

  demo: (rounds: number) => `Demo · ${rounds} rounds`,
  soundFailed: "The sound didn't play. Check your headphones and the volume, then try again.",
  noAudio: "This browser can't play the test sound. Try Chrome on a computer.",
} as const
