/** Canonical domain of the creation refactor. Storage and presentation are adapters. */
// eslint-disable-next-line sonarjs/redundant-type-aliases -- semantic identifier across domain commands
export type Id = string;
// eslint-disable-next-line sonarjs/redundant-type-aliases -- validated ISO calendar day, not a timestamp
export type Day = string;
export type Priority = "critical" | "high" | "normal" | "low";
export type Availability = "unknown" | "wanted" | "available" | "upcoming";
export type ContentKind = "main" | "extra" | "custom";
export type SlotId = "first" | "second" | "secondary" | "flexible";

export interface NamedCatalogEntry {
  id: Id;
  name: string;
  retired?: boolean;
}

export interface Resource extends NamedCatalogEntry {
  kind?: string;
  priority?: Priority;
  cover?: string;
  notes?: string;
}

export interface Channel extends NamedCatalogEntry {
  /** Absent = unrestricted; [] = no compatible resources. */
  allowedResourceIds?: Id[];
  cover?: string;
}

export type AccessMethod = NamedCatalogEntry;

export interface Access {
  id: Id;
  label?: string;
  channelId?: Id;
  accessMethodId?: Id;
  /** Absent = inherit channel; [] = no resources enabled. */
  allowedResourceIds?: Id[];
  retired?: boolean;
  priority?: Priority;
  preferredSlot?: SlotId;
  notes?: string;
}

export interface Content {
  id: Id;
  title: string;
  kind: ContentKind;
  retired?: boolean;
  notes?: string;
}

export type Scope =
  | { kind: "activity" }
  | { kind: "content"; contentId: Id }
  /** Historical content that is not part of the current catalogue. */
  | { kind: "historical-content"; title: string; contentKind?: ContentKind };

/** Omitted = not recorded; null = explicitly not applicable. */
export interface ExecutionContext {
  accessId?: Id | null;
  resourceId?: Id | null;
}

/** Only historical facts have descriptive snapshots, never the current live relationship. */
export interface ContextSnapshot {
  scopeTitle: string;
  accessLabel?: string;
  channelName?: string;
  accessMethodName?: string;
  resourceName?: string;
}

export interface PreviousContext {
  endedOn: Day;
  context: ExecutionContext;
  snapshot: ContextSnapshot;
}

export interface AgendaSlot {
  weekday: number;
  slotId: SlotId;
}
export interface AgendaException {
  id: Id;
  date: Day;
  slotId: SlotId;
  action: "add" | "skip";
  changeId?: Id;
  notes?: string;
  durationMin?: number;
  durationMax?: number;
}
export interface Agenda {
  slots: AgendaSlot[];
  durationMin: number;
  durationMax: number;
  exceptions: AgendaException[];
}

export type OpenState = "planned" | "active" | "paused" | "deferred";
export type Outcome = "finished" | "completed" | "abandoned";
interface JourneyBase {
  id: Id;
  ordinal: number;
  scope: Scope;
  context: ExecutionContext;
  previousContexts: PreviousContext[];
  startedOn?: Day;
  notes?: string;
  checkpoint?: string;
  agenda?: Agenda;
}
export type Journey =
  | (JourneyBase & { state: OpenState; endedOn?: never; completion?: never; snapshot?: never })
  | (JourneyBase & {
      state: Outcome;
      /** Unknown dates are valid for a deliberately registered past execution. */
      endedOn?: Day;
      completion: "activity" | "content" | "none";
      snapshot: ContextSnapshot;
    });

export interface ActualSession {
  id: Id;
  date: Day;
  minutes: number;
  journeyId?: Id;
  notes?: string;
}

export interface ActivityGoal {
  id: Id;
  title: string;
  done: boolean;
}
export interface ActivityField {
  id: Id;
  label: string;
  value: string;
  type?: "text" | "number" | "date" | "boolean" | "select";
  options?: string[];
}

export interface Activity {
  id: Id;
  title: string;
  kind?: string;
  cover?: string;
  priority: Priority;
  availability: Availability;
  availableFrom?: Day;
  archived?: boolean;
  favorite?: boolean;
  private?: boolean;
  notes?: string;
  tags: string[];
  dependencies: Id[];
  accesses: Access[];
  contents: Content[];
  journeys: Journey[];
  sessions: ActualSession[];
  goals?: ActivityGoal[];
  customFields?: ActivityField[];
  measuredProgress?: { unit: string; current?: number; target?: number };
  /** Manually recorded information not attributable to a specific execution. */
  checkpoint?: string;
  /** Real aggregate facts without individual journeys, not a mirror of journey counts. */
  untrackedCompletions: number;
}

/** Array order is the list order; execution state is never stored in this entry. */
export interface QueueEntry {
  activityId: Id;
  intent: "next" | "repeat" | "maybe" | "later" | "none";
  preferredContext?: ExecutionContext;
  deviceFixed?: boolean;
  preferredSlot?: SlotId;
  pinned?: boolean;
  deferredOn?: Day;
  reason?: string;
}

/** Core of one space. Themes, vocabulary, filters and storage envelope belong to adapters. */
export interface QuestModel {
  activities: Activity[];
  channels: Channel[];
  resources: Resource[];
  accessMethods: AccessMethod[];
  queue: QueueEntry[];
}

export function emptyModel(): QuestModel {
  return { activities: [], channels: [], resources: [], accessMethods: [], queue: [] };
}
