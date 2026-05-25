/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ExtractedField {
  key: string;
  value: string;
  source: string;
  description: string;
}

export interface ServiceNowData {
  sysId: string;
  number: string;
  shortDescription: string;
  description: string;
  priority: '1 - Critical' | '2 - High' | '3 - Moderate' | '4 - Low';
  state: 'New' | 'In Progress' | 'On Hold' | 'Resolved' | 'Closed';
  cmdbCi: string; // Configuration Item
  assignmentGroup: string;
  assignedTo: string;
  openedAt: string;
  extractedFields: ExtractedField[];
}

export interface ConfluencePage {
  pageId: string;
  title: string;
  spaceKey: string;
  spaceName: string;
  snippet: string;
  lastModifiedBy: string;
  lastModifiedDate: string;
  solutionSteps: string[];
  viewUrl: string;
  relativeScore: number;
}

export interface SplunkLogEntry {
  timestamp: string;
  level: 'ERROR' | 'WARNING' | 'INFO' | 'FATAL' | 'DEBUG';
  message: string;
  service: string;
  host: string;
  traceId: string;
  containerId: string;
}

export interface SplunkData {
  totalLogsFound: number;
  splunkQueryUsed: string;
  timeWindow: string;
  logs: SplunkLogEntry[];
  errorDistribution: { [service: string]: number };
}

export interface TransactionSnapshot {
  name: string;
  durationMs: number;
  status: 'Normal' | 'Slow' | 'Very Slow' | 'Error';
  userMessage?: string;
  databaseQuery?: string;
  httpMethod: string;
}

export interface AppDynamicsData {
  applicationName: string;
  tierName: string;
  nodeName: string;
  callsPerMinute: number;
  averageResponseTimeMs: number;
  errorRatePercent: number;
  cpuUsagePercent: number;
  heapMemoryUsageMb: { current: number; max: number };
  gcOverheadPercent: number;
  slowTransactions: TransactionSnapshot[];
}

export interface SreAiAnalysis {
  alertSummary: string;
  probableRootCause: string;
  confidenceScorePercent: number;
  incidentCategory: string;
  suggestedActionPlan: string[];
  recommendedRunbookTitle: string;
  escalationTeam: string;
  isUrgentRollbackRecommended: boolean;
}

export interface SearchResultPayload {
  alertId: string;
  query: string;
  timestamp: string;
  sourcesSearched: string[];
  snow: ServiceNowData | null;
  confluence: ConfluencePage[] | null;
  splunk: SplunkData | null;
  appd: AppDynamicsData | null;
  aiAnalysis: SreAiAnalysis | null;
}

export interface SearchRequest {
  query: string; // The search raw input, e.g. "INC0032942" or a query/ID
  sources: string[]; // ['snow', 'confluence', 'splunk', 'appd']
  customParams?: {
    logTimeWindow?: string;
    metricsDurationMinutes?: number;
  };
}
