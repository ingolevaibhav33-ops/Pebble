import type { ToolName } from './types';

export interface ToolDefinition {
  type: 'function';
  function: {
    name: ToolName;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, unknown>;
      required: string[];
    };
  };
}

export const PEBBLE_TOOLS: ToolDefinition[] = [
  {
    type: 'function',
    function: {
      name: 'breakdown_goal',
      description:
        'Break a user goal into 3 to 6 small, low-friction micro-steps with realistic time estimates (2-15 minutes each) and a warm encouraging message.',
      parameters: {
        type: 'object',
        properties: {
          goal: {
            type: 'string',
            description: 'The big task or goal entered by the user.',
          },
          steps: {
            type: 'array',
            description: 'Ordered list of micro-steps.',
            items: {
              type: 'object',
              properties: {
                title: {
                  type: 'string',
                  description: 'Clear, concrete, low-friction action.',
                },
                estimatedMinutes: {
                  type: 'number',
                  description: 'Estimated time in minutes (2 to 15).',
                },
                tinyNudge: {
                  type: 'string',
                  description: 'Optional gentle tip to make starting effortless.',
                },
              },
              required: ['title', 'estimatedMinutes'],
            },
          },
          encouragement: {
            type: 'string',
            description: 'Warm, friendly message from PebblePal.',
          },
        },
        required: ['goal', 'steps', 'encouragement'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'make_gentler_breakdown',
      description:
        'Soften and split the current steps into even smaller, lower-friction micro-steps (2-6 minutes each) when the user feels overwhelmed or asks for a gentler pace.',
      parameters: {
        type: 'object',
        properties: {
          steps: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                estimatedMinutes: { type: 'number' },
                tinyNudge: { type: 'string' },
              },
              required: ['title', 'estimatedMinutes'],
            },
          },
          reassurance: {
            type: 'string',
            description: 'Kind, pressure-free message explaining the softer pace.',
          },
        },
        required: ['steps', 'reassurance'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'celebrate_step',
      description:
        'Acknowledge a completed micro-step with genuine warmth and a subtle celebration.',
      parameters: {
        type: 'object',
        properties: {
          completedTitle: { type: 'string' },
          remainingCount: { type: 'number' },
          celebrationMessage: { type: 'string' },
          nextPrompt: { type: 'string' },
        },
        required: ['completedTitle', 'remainingCount', 'celebrationMessage'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'reschedule_step',
      description:
        'Gently reschedule an unfinished micro-step to a later time without any guilt or judgment.',
      parameters: {
        type: 'object',
        properties: {
          stepTitle: { type: 'string' },
          target: {
            type: 'string',
            enum: ['later_today', 'tomorrow', 'next_week'],
          },
          kindNote: {
            type: 'string',
            description: 'Warm, guilt-free reassurance message.',
          },
        },
        required: ['stepTitle', 'target', 'kindNote'],
      },
    },
  },
];
