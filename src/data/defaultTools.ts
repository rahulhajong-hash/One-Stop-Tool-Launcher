import {AgentTool} from '../types/tools';

/**
 * Built-in tools shown to every agent.
 *
 * TODO: Replace each placeholder URL below with the real link for that tool.
 * The `id` values are referenced by the default pinned list in App.tsx, so keep them unchanged.
 */
export const DEFAULT_AGENT_TOOLS: AgentTool[] = [
  {
    id: 'kpi-audit-form',
    name: 'KPI Audit Form',
    url: 'https://example.com/replace-me/kpi-audit-form',
    category: 'Audit & QA',
    description: 'Submit and review KPI audits for agent interactions.',
    buttonLabel: 'Open Audit Form',
    iconKey: 'clipboard-check',
    isDefault: true,
  },
  {
    id: 'login-exception-tracker',
    name: 'Login Exception Tracker',
    url: 'https://example.com/replace-me/login-exception-tracker',
    category: 'Operations',
    description: 'Log and track agent login exceptions and late logins.',
    buttonLabel: 'Open Tracker',
    iconKey: 'shield-alert',
    isDefault: true,
  },
  {
    id: 'vertex-outlier-finder',
    name: 'Vertex Outlier Finder',
    url: 'https://example.com/replace-me/vertex-outlier-finder',
    category: 'Analytics',
    description: 'Spot performance outliers across teams and metrics.',
    buttonLabel: 'Find Outliers',
    iconKey: 'radar',
    isDefault: true,
  },
  {
    id: 'canned-responses',
    name: 'Canned Responses',
    url: 'https://example.com/replace-me/canned-responses',
    category: 'Support',
    description: 'Approved response templates for common customer scenarios.',
    buttonLabel: 'Open Responses',
    iconKey: 'message-square-text',
    isDefault: true,
  },
  {
    id: 'cd-issues-handbook',
    name: 'CD Issues Handbook',
    url: 'https://example.com/replace-me/cd-issues-handbook',
    category: 'Support',
    description: 'Reference guide for resolving CD issues step by step.',
    buttonLabel: 'Open Handbook',
    iconKey: 'book-open',
    isDefault: true,
  },
  {
    id: 'rebuttal-sheet',
    name: 'Rebuttal Sheet',
    url: 'https://example.com/replace-me/rebuttal-sheet',
    category: 'Support',
    description: 'Rebuttals for handling common customer objections.',
    buttonLabel: 'Open Sheet',
    iconKey: 'file-spreadsheet',
    isDefault: true,
  },
  {
    id: 'roster-attendance-desk',
    name: 'Roster & Attendance Desk',
    url: 'https://example.com/replace-me/roster-attendance-desk',
    category: 'Operations',
    description: 'Check rosters, shifts, and attendance records.',
    buttonLabel: 'Open Desk',
    iconKey: 'calendar-days',
    isDefault: true,
  },
];
