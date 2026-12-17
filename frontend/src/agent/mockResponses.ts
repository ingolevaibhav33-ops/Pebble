import type { MicroStep, RescheduleTarget } from './types';

export interface GeneratedStepDraft {
  title: string;
  estimatedMinutes: number;
  tinyNudge?: string;
}

interface GoalTemplate {
  keywords: string[];
  steps: GeneratedStepDraft[];
  encouragement: string;
}

const TEMPLATES: GoalTemplate[] = [
  {
    keywords: ['clean', 'room', 'desk', 'kitchen', 'tidy', 'organize', 'laundry'],
    encouragement:
      "We don't have to clean everything at once. Let's just clear a little breathing room together.",
    steps: [
      {
        title: 'Pick up 5 obvious items (cups, wrappers, or clothes)',
        estimatedMinutes: 3,
        tinyNudge: 'Just five things—no sorting required yet.',
      },
      {
        title: 'Clear one small surface corner',
        estimatedMinutes: 5,
        tinyNudge: 'A single clear patch makes the whole space feel lighter.',
      },
      {
        title: 'Group loose papers or tools into one neat pile',
        estimatedMinutes: 5,
        tinyNudge: 'You do not have to file them, just gather them.',
      },
      {
        title: 'Do a quick 3-minute wipe or sweep of the main spot',
        estimatedMinutes: 3,
        tinyNudge: 'Stop as soon as the timer chimes—done is better than spotless.',
      },
    ],
  },
  {
    keywords: ['write', 'essay', 'blog', 'report', 'email', 'doc', 'draft', 'proposal'],
    encouragement:
      'Blank pages are the hardest part. Let’s sneak past perfectionism with tiny, messy drafts.',
    steps: [
      {
        title: 'Open the document and write a 1-line working title',
        estimatedMinutes: 2,
        tinyNudge: 'It can be silly or temporary—just break the blank page.',
      },
      {
        title: 'Jot down 3 rough bullet points of what you want to say',
        estimatedMinutes: 5,
        tinyNudge: 'Fragments and typos are completely welcome here.',
      },
      {
        title: 'Expand just the first bullet into 3–4 sentences',
        estimatedMinutes: 8,
        tinyNudge: 'Pretend you are explaining it to a friend over tea.',
      },
      {
        title: 'Read it once and fix only the biggest rough edge',
        estimatedMinutes: 5,
        tinyNudge: 'Save polishing for later; momentum is the win.',
      },
    ],
  },
  {
    keywords: ['code', 'bug', 'build', 'feature', 'app', 'refactor', 'test', 'pr', 'api'],
    encouragement:
      'Big engineering tasks shrink fast once we isolate the very first small experiment.',
    steps: [
      {
        title: 'Open the relevant file and read just the entry point',
        estimatedMinutes: 4,
        tinyNudge: 'No need to trace the whole codebase yet.',
      },
      {
        title: 'Write down the smallest reproducible case or acceptance check',
        estimatedMinutes: 5,
        tinyNudge: 'One clear sentence of what "working" looks like.',
      },
      {
        title: 'Make the minimal first change or stub',
        estimatedMinutes: 10,
        tinyNudge: 'Keep it small enough to test in under two minutes.',
      },
      {
        title: 'Run the check/test and note what changed',
        estimatedMinutes: 5,
        tinyNudge: 'Even a useful error message counts as progress.',
      },
    ],
  },
  {
    keywords: ['study', 'learn', 'read', 'exam', 'course', 'homework', 'chapter'],
    encouragement:
      'Your brain absorbs more in calm, bite-sized sips than in a marathon.',
    steps: [
      {
        title: 'Set up your notes and skim just the headings',
        estimatedMinutes: 3,
        tinyNudge: 'Get the map before walking the trail.',
      },
      {
        title: 'Read or watch one short section (5–8 minutes)',
        estimatedMinutes: 7,
        tinyNudge: 'Pause at the end of the section, not mid-thought.',
      },
      {
        title: 'Write 2 takeaways in your own words',
        estimatedMinutes: 4,
        tinyNudge: 'If you can explain it simply, you already own it.',
      },
      {
        title: 'Try one practice question or example',
        estimatedMinutes: 6,
        tinyNudge: 'Getting it wrong now is just free feedback.',
      },
    ],
  },
  {
    keywords: ['tax', 'bill', 'budget', 'finance', 'invoice', 'paperwork', 'form'],
    encouragement:
      'Admin tasks feel heavy because they are vague. Let’s turn this into four tiny checkboxes.',
    steps: [
      {
        title: 'Gather the 1–2 documents or logins you need',
        estimatedMinutes: 4,
        tinyNudge: 'Just having them in front of you is half the battle.',
      },
      {
        title: 'Open the form or spreadsheet and fill in the easy header info',
        estimatedMinutes: 3,
        tinyNudge: 'Start with the fields that require zero thinking.',
      },
      {
        title: 'Complete the first main section or 3 line items',
        estimatedMinutes: 8,
        tinyNudge: 'Take a breath after three items.',
      },
      {
        title: 'Save a draft or mark what is left for next time',
        estimatedMinutes: 3,
        tinyNudge: 'Future-you will thank you for leaving a clean bookmark.',
      },
    ],
  },
];

export function mockBreakdownGoal(goal: string): {
  steps: GeneratedStepDraft[];
  encouragement: string;
} {
  const lower = goal.toLowerCase();
  const matched = TEMPLATES.find((tpl) =>
    tpl.keywords.some((kw) => lower.includes(kw)),
  );

  if (matched) {
    return {
      steps: matched.steps.map((s) => ({ ...s })),
      encouragement: matched.encouragement,
    };
  }

  const trimmed = goal.trim().replace(/[.?!]+$/, '');
  return {
    steps: [
      {
        title: `Set up your space & open what you need for "${trimmed}"`,
        estimatedMinutes: 3,
        tinyNudge: 'Just getting to the starting line counts as a real step.',
      },
      {
        title: 'Do the smallest 5-minute warm-up piece',
        estimatedMinutes: 5,
        tinyNudge: 'Pick the easiest or least intimidating corner first.',
      },
      {
        title: 'Work steadily on the core part for one short block',
        estimatedMinutes: 10,
        tinyNudge: 'Keep it light—stop and check in when the timer ends.',
      },
      {
        title: 'Wrap up & leave a clear note for where to pick up next',
        estimatedMinutes: 3,
        tinyNudge: 'A gentle landing makes coming back effortless.',
      },
    ],
    encouragement:
      "I broke this into four low-friction pebbles. You can tweak any of them or ask me to make them even gentler.",
  };
}

export function mockMakeGentler(
  currentSteps: MicroStep[],
  gentlenessLevel: number,
): {
  steps: GeneratedStepDraft[];
  reassurance: string;
} {
  const softerSteps: GeneratedStepDraft[] = [];

  for (const step of currentSteps) {
    if (step.status === 'done') {
      softerSteps.push({
        title: step.title,
        estimatedMinutes: step.estimatedMinutes,
        tinyNudge: step.tinyNudge,
      });
      continue;
    }

    if (step.estimatedMinutes >= 6) {
      const halfA = Math.max(2, Math.floor(step.estimatedMinutes / 2));
      const halfB = Math.max(2, step.estimatedMinutes - halfA);
      softerSteps.push({
        title: `Start tiny: ${step.title.charAt(0).toLowerCase()}${step.title.slice(1)} (just the first 2–3 mins)`,
        estimatedMinutes: halfA,
        tinyNudge: 'You are allowed to stop right after this warm-up.',
      });
      softerSteps.push({
        title: `Continue gently: finish the rest of "${step.title}"`,
        estimatedMinutes: halfB,
        tinyNudge: 'Only if you still have energy—otherwise we can pause.',
      });
    } else {
      softerSteps.push({
        title: step.title,
        estimatedMinutes: Math.max(2, step.estimatedMinutes - 1),
        tinyNudge:
          step.tinyNudge ?? 'Take a slow breath before starting this tiny step.',
      });
    }
  }

  const messages = [
    "No rush at all. I split the heavier steps into smaller, softer bites.",
    "Let's lower the bar even further—tiny steps still move you forward.",
    "Ultra-gentle mode: each step is just a couple of calm minutes. You've got this.",
  ];

  return {
    steps: softerSteps.slice(0, 8),
    reassurance: messages[Math.min(gentlenessLevel, messages.length - 1)],
  };
}

export function mockCelebrateStep(
  completedTitle: string,
  remainingCount: number,
): {
  celebrationMessage: string;
  nextPrompt?: string;
} {
  const cheers = [
    `Lovely! "${completedTitle}" is done.`,
    `Look at that—"${completedTitle}" is checked off!`,
    `One smooth pebble placed: "${completedTitle}".`,
    `Nice and steady! You finished "${completedTitle}".`,
  ];
  const celebrationMessage =
    cheers[completedTitle.length % cheers.length];

  if (remainingCount === 0) {
    return {
      celebrationMessage: `You finished every step! Take a moment to enjoy that calm accomplishment.`,
    };
  }

  return {
    celebrationMessage,
    nextPrompt:
      remainingCount === 1
        ? 'Just one tiny step left whenever you feel ready.'
        : `${remainingCount} gentle steps remaining. Ready for the next one, or want a breather?`,
  };
}

export function mockRescheduleStep(
  stepTitle: string,
  target: RescheduleTarget,
): { kindNote: string } {
  const labelMap: Record<RescheduleTarget, string> = {
    later_today: 'later today',
    tomorrow: 'tomorrow',
    next_week: 'next week',
  };
  return {
    kindNote: `Zero guilt—I tucked "${stepTitle}" safely into ${labelMap[target]}. Resting or shifting gears is part of pacing yourself.`,
  };
}
