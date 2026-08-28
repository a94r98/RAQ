export type MessageRole = 'assistant' | 'user' | 'system';

export interface ToolCallExecution {
  name: string;
  args: Record<string, any>;
  result?: any;
  status: 'pending' | 'success' | 'failed' | 'requires_confirmation';
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  toolCalls?: ToolCallExecution[];
  memoryProposed?: MemoryProposal[];
  confirmationNeeded?: ConfirmationRequest;
  isCompanionChat?: boolean;
}

export interface MemoryProposal {
  id: string;
  category: MemoryCategory;
  content: string;
  importance: 'low' | 'medium' | 'high';
  sensitivity: 'normal' | 'sensitive' | 'confidential';
}

export type MemoryCategory =
  | 'identity'
  | 'preference'
  | 'goal'
  | 'growth'
  | 'routine'
  | 'responsibility'
  | 'interest'
  | 'project'
  | 'habit'
  | 'challenge'
  | 'important_fact'
  | 'relationship'
  | 'finance'
  | 'health'
  | 'work'
  | 'general';

export interface MemoryItem {
  id: string;
  userId: string;
  category: MemoryCategory;
  content: string;
  source: 'conversation' | 'direct_command' | 'analysis' | 'manual';
  createdAt: string;
  updatedAt: string;
  importance: 'low' | 'medium' | 'high';
  sensitivity: 'normal' | 'sensitive' | 'confidential';
  userApproved: boolean;
  temporary: boolean;
  expiresAt?: string;
}

export interface PersonalUnderstanding {
  identity: {
    name?: string;
    nickname?: string;
    age?: number;
    location?: string;
    occupation?: string;
    bio?: string;
    otherFacts: Record<string, any>;
  };
  preferences: {
    tone: string;
    dialect: string;
    communicationStyle: string;
    responseLength: 'concise' | 'balanced' | 'detailed';
    uiTheme: string;
    workSchedule?: string;
    other: Record<string, any>;
  };
  routine: {
    wakeTime?: string;
    sleepTime?: string;
    workHours?: string;
    productiveHours?: string;
    dailyHabits: string[];
    otherRoutines: Record<string, any>;
  };
  workAndProjects: {
    occupation?: string;
    field?: string;
    activeProjects: string[];
    workStyle?: string;
    responsibilities: string[];
  };
  goalsAndGrowth: {
    currentGoals: string[];
    growthAreas: string[];
    interests: string[];
    challenges: string[];
    priorities: string[];
  };
  currentPriorities: string[];
  longTermPriorities: string[];
  challenges: string[];
  strengths: string[];
  interests: string[];
  habits: string[];
  routines: string[];
  responsibilities: string[];
  growthAreas: string[];
  relationships: Array<{ name: string; relation: string; notes?: string }>;
  lifeAreas: string[];
  customFields?: Record<string, any>;
}

export interface Domain {
  id: string;
  name: string;
  nameAr: string;
  icon: string;
  color: string;
  description?: string;
  isVisible: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export type FieldType =
  | 'text'
  | 'number'
  | 'date'
  | 'time'
  | 'select'
  | 'boolean'
  | 'currency'
  | 'rating'
  | 'tag_list';

export interface Field {
  id: string;
  domainId: string;
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
  required?: boolean;
  unit?: string;
  placeholder?: string;
}

export interface RecordItem {
  id: string;
  domainId: string;
  data: Record<string, any>;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface GoalItem {
  id: string;
  domainId?: string;
  title: string;
  description?: string;
  status: 'active' | 'in_progress' | 'completed' | 'paused';
  progress: number;
  targetDate?: string;
  milestones: Array<{ id: string; title: string; done: boolean }>;
  actions: Array<{ id: string; title: string; done: boolean }>;
  reviewNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export type ThemeType = 'warm-light' | 'luxury-dark' | 'emerald-calm' | 'soft-rose' | 'modern-minimal';
export type LayoutType = 'minimal' | 'dashboard' | 'compact-list' | 'cards';
export type DensityType = 'spacious' | 'comfortable' | 'compact';
export type FontScaleType = 'sm' | 'base' | 'lg';

export interface UISchema {
  activeView: 'chat' | 'workspace' | 'memory' | 'design';
  theme: ThemeType;
  layoutType: LayoutType;
  density: DensityType;
  fontSize: FontScaleType;
  visibleDomainIds: string[];
  domainOrder: string[];
  widgetSettings: Record<
    string,
    {
      colSpan?: number;
      isVisible?: boolean;
      viewType?: 'cards' | 'table' | 'list' | 'chart';
    }
  >;
}

export interface UIVersion {
  id: string;
  name: string;
  schema: UISchema;
  createdAt: string;
  note?: string;
}

export interface AuditLogItem {
  id: string;
  action: string;
  details: string;
  timestamp: string;
  actor: 'user' | 'riqqa' | 'system';
}

export interface ConfirmationRequest {
  id: string;
  actionType: string;
  title: string;
  description: string;
  payload: any;
  toolName?: string;
}

export interface FullAppState {
  messages: Message[];
  memory: MemoryItem[];
  understanding: PersonalUnderstanding;
  domains: Domain[];
  fields: Field[];
  records: RecordItem[];
  goals: GoalItem[];
  uiSchema: UISchema;
  uiVersions: UIVersion[];
  auditLogs: AuditLogItem[];
  pendingConfirmation?: ConfirmationRequest | null;
}
