export type ToolCategory = 'Audit & QA' | 'Operations' | 'Analytics' | 'Support' | 'Custom';

export interface AgentTool {
  id: string;
  name: string;
  url: string;
  category: ToolCategory;
  description: string;
  buttonLabel: string;
  iconKey:
    | 'clipboard-check'
    | 'shield-alert'
    | 'radar'
    | 'message-square-text'
    | 'book-open'
    | 'file-spreadsheet'
    | 'calendar-days'
    | 'link';
  shortcut?: string;
  isDefault?: boolean;
}

export interface LaunchRecord {
  id: string;
  toolId: string;
  toolName: string;
  url: string;
  mode: 'new-tab' | 'embedded';
  timestamp: string;
}

export type SidebarSection = 'directory' | 'pinned' | 'recent';
export type ViewLayout = 'cards' | 'table';
