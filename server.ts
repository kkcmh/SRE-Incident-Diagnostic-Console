/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());
const PORT = 3000;

// Initialize Gemini safely to prevent crash if key is missing
let aiClient: any = null;
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Preset incident templates for fast offline fallback and reliable demo experiences
const PRESET_ALERT_TEMPLATES: Record<string, any> = {
  "ALRT-911-DB-POOL": {
    alertId: "ALRT-911-DB-POOL",
    query: "ALRT-911-DB-POOL",
    timestamp: new Date().toISOString(),
    sourcesSearched: ["snow", "confluence", "splunk", "appd"],
    snow: {
      sysId: "sn_inc_911002",
      number: "INC0091102",
      shortDescription: "ALERT: Database Connection Pool Exhausted on checkout-db-pool-prod",
      description: "Alert received at 14:46 from Prometheus. Active database connections reached 100% limit (max: 200). App servers showing increased response latency of >8000ms.",
      priority: "1 - Critical",
      state: "In Progress",
      cmdbCi: "checkout-db-postgresql-cluster-01",
      assignmentGroup: "Database Administration SRE",
      assignedTo: "Terry K. (DevOps Lead)",
      openedAt: new Date(Date.now() - 3600000).toISOString(),
      extractedFields: [
        { key: "DB_HOST", value: "postgresql-prod-db-01.infra.local", source: "SNOW Extractor", description: "Target database host server" },
        { key: "AFFECTED_SERVICE", value: "payment-checkout-gateway", source: "SNOW Extractor", description: "Vulnerable service layer client" },
        { key: "MAX_POOL_LIMIT", value: "200", source: "SNOW Extractor", description: "Configured JDBC max active clients" }
      ]
    },
    confluence: [
      {
        pageId: "conf_page_db_01",
        title: "PostgreSQL Database Connection Issues & Troubleshooting Manual",
        spaceKey: "INFRA",
        spaceName: "Infrastructure Runbooks",
        snippet: "When the postgres connection pool gets exhausted, check pg_stat_activity to clear idle locked transactions. Use the recovery commands to kill hanging idle clients immediately.",
        lastModifiedBy: "SRE Database Team",
        lastModifiedDate: "2026-03-12T08:12:00Z",
        solutionSteps: [
          "Connect to postgresql-prod-db-01 inside the admin jumpbox.",
          "Run query: SELECT count(*), state FROM pg_stat_activity GROUP BY state;",
          "If idle-in-transaction is high (>100), execute the pg_terminate_backend command on older PIDs.",
          "Double-check connection pool configurations in Consul / AppDynamics config panel."
        ],
        viewUrl: "https://confluence.infra/display/INFRA/Postgres+Runbook",
        relativeScore: 98
      },
      {
        pageId: "conf_page_db_02",
        title: "Microservices Release Notes & DB Configuration Reference v3.2",
        spaceKey: "RELEASE",
        spaceName: "Product Releases",
        snippet: "Known issue: Hibernate config in version v3.2.1 has strict unclosed session pointers on Checkout endpoint inside the order-routing microservice.",
        lastModifiedBy: "David Chen (Core Dev)",
        lastModifiedDate: "2026-05-18T10:45:00Z",
        solutionSteps: [
          "Verify checkout microservice version is running v3.2.1-hotfix or lower.",
          "Apply JVM parameter override -Dspring.datasource.hikari.idleTimeout=30000 to drop idle leaks."
        ],
        viewUrl: "https://confluence.infra/display/RELEASE/Checkout+Hibernate+Leak",
        relativeScore: 84
      }
    ],
    splunk: {
      totalLogsFound: 247,
      splunkQueryUsed: "index=prod_k8s_logs service=payment-checkout-gateway status=500 OR Exception",
      timeWindow: "Last 30 Minutes",
      logs: [
        {
          timestamp: new Date(Date.now() - 1200000).toISOString(),
          level: "FATAL",
          message: "org.postgresql.util.PSQLException: FATAL: remaining connection slots are reserved for non-replication superuser connections at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:238)",
          service: "payment-checkout-gateway",
          host: "k8s-node-checkout-prod-7ffb2c9",
          traceId: "tr-911-3032-aa8f",
          containerId: "docker://checkout-api-pod-998"
        },
        {
          timestamp: new Date(Date.now() - 1100000).toISOString(),
          level: "ERROR",
          message: "HikariPool-1 - Connection is not available, request timed out after 30000ms (active=200, idle=0, waiting=124)",
          service: "payment-checkout-gateway",
          host: "k8s-node-checkout-prod-7ffb2c9",
          traceId: "tr-911-3032-aa8f",
          containerId: "docker://checkout-api-pod-998"
        },
        {
          timestamp: new Date(Date.now() - 900000).toISOString(),
          level: "WARNING",
          message: "Database ping query failed. Target latency: 30015ms. Retrying connection...",
          service: "payment-checkout-gateway",
          host: "k8s-node-checkout-prod-7ffb2c9",
          traceId: "tr-911-3051-bd2c",
          containerId: "docker://checkout-api-pod-999"
        }
      ],
      errorDistribution: {
        "payment-checkout-gateway": 224,
        "order-router-service": 23
      }
    },
    appd: {
      applicationName: "Retail Checkout Suite",
      tierName: "Web Checkout API Pods",
      nodeName: "checkout-prod-node-02-k8s",
      callsPerMinute: 1420,
      averageResponseTimeMs: 8250,
      errorRatePercent: 12.8,
      cpuUsagePercent: 42.5,
      heapMemoryUsageMb: { current: 1840, max: 2048 },
      gcOverheadPercent: 4.2,
      slowTransactions: [
        {
          name: "POST /api/v2/checkout/submit",
          durationMs: 30000,
          status: "Error",
          userMessage: "HikariPool timeout exception. Database connection timed out.",
          databaseQuery: "SELECT p.*, u.profile_data FROM checkout_payment_profiles p INNER JOIN users u ON p.user_id = u.id WHERE p.status = 'ACTIVE' FOR UPDATE",
          httpMethod: "POST"
        },
        {
          name: "GET /api/v2/checkout/history",
          durationMs: 12500,
          status: "Very Slow",
          databaseQuery: "SELECT * FROM checkout_transactions WHERE user_id = ? LIMIT 10",
          httpMethod: "GET"
        }
      ]
    },
    aiAnalysis: {
      alertSummary: "Critical postgresql pool starvation on 'checkout-db-postgresql-cluster-01'. The main payment gateway cannot resolve active connections from HikariPool.",
      probableRootCause: "An unclosed transaction lock occurs on the submit endpoint: 'SELECT ... FOR UPDATE' is acquiring exclusive entity rows without committing immediately. This holds active sessions indefinitely, causing catastrophic cascading timeouts for subsequent users.",
      confidenceScorePercent: 96,
      incidentCategory: "Database Starvation / Connection Leak",
      suggestedActionPlan: [
        "Kill the oldest PostgreSQL backend PID executing the FOR UPDATE statement on 'postgresql-prod-db-01.infra.local'.",
        "Instruct the development team to review the Checkout payment Hibernate session boundary to ensure correct transaction completion.",
        "Temorarily scale up maximum Hikari connection parameters to 350 to withstand peak queue loads."
      ],
      recommendedRunbookTitle: "PostgreSQL Database Connection Issues Runbook",
      escalationTeam: "DBA Operations & Checkout Core Software Team",
      isUrgentRollbackRecommended: false
    }
  },
  "ALRT-404-AUTH-LEAK": {
    alertId: "ALRT-404-AUTH-LEAK",
    query: "ALRT-404-AUTH-LEAK",
    timestamp: new Date().toISOString(),
    sourcesSearched: ["snow", "confluence", "splunk", "appd"],
    snow: {
      sysId: "sn_inc_404112",
      number: "INC0404112",
      shortDescription: "ALERT: JVM OutOfMemoryError in auth-session-prod-v2",
      description: "Severe heap exhaustion alert. Garbage collection overhead exceeds 98%. Service memory usage climbed to 99% in less than 3 hours since deployment v2.1.4.",
      priority: "2 - High",
      state: "In Progress",
      cmdbCi: "auth-session-manager-group",
      assignmentGroup: "DevOps Core Platforms",
      assignedTo: "Sarah Jenkins (Security Operations)",
      openedAt: new Date(Date.now() - 1800000).toISOString(),
      extractedFields: [
        { key: "SERVICE_NAME", value: "auth-session-v2", source: "SNOW Extractor", description: "Affected JWT auth middleware service" },
        { key: "RELEASE_VERSION", value: "v2.1.4", source: "SNOW Extractor", description: "Target deploy code patch revision" }
      ]
    },
    confluence: [
      {
        pageId: "conf_page_auth_01",
        title: "Session Manager Garbage Collection Memory Leaks & Memory Tuning Guide",
        spaceKey: "SEC",
        spaceName: "Security Platform Runbooks",
        snippet: "v2 session caching utilizes thread-local static HashMaps which do not release pointers unless session termination is explicitly triggered. Scale heap allocations if traffic spikes occur.",
        lastModifiedBy: "Alex Mercer (Principal SRE)",
        lastModifiedDate: "2026-02-28T14:22:00Z",
        solutionSteps: [
          "Check memory dump configuration parameters in your Helm chart.",
          "Identify class leaks using Eclipse MAT or AppDynamics JVM profiler.",
          "Perform a safe rollout restart of the auth-session pod group using kubectl: kubectl rollout restart deployment/auth-session-v2."
        ],
        viewUrl: "https://confluence.infra/display/SEC/Tuning+Auth+Session+Memory",
        relativeScore: 92
      }
    ],
    splunk: {
      totalLogsFound: 1120,
      splunkQueryUsed: "index=prod_security service=auth-session-v2 level=ERROR OR Fatal OR OutOfMemory",
      timeWindow: "Last 1 Hour",
      logs: [
        {
          timestamp: new Date(Date.now() - 90000).toISOString(),
          level: "FATAL",
          message: "java.lang.OutOfMemoryError: Java heap space. Dumping heap to java_pid1.hprof ... Heap utilization 99.8% (max: 4096MB). GC overhead limit exceeded.",
          service: "auth-session-v2",
          host: "k8s-node-auth-8f2c-ee9",
          traceId: "tr-auth-9ff12c",
          containerId: "docker://auth-session-662f5da"
        },
        {
          timestamp: new Date(Date.now() - 250000).toISOString(),
          level: "ERROR",
          message: "Internal Thread Error: Failed to allocate 4096 bytes for user object wrapper reference cache entry.",
          service: "auth-session-v2",
          host: "k8s-node-auth-8f2c-ee9",
          traceId: "tr-auth-9ff12a",
          containerId: "docker://auth-session-662f5da"
        }
      ],
      errorDistribution: {
        "auth-session-v2": 1115,
        "api-security-gateway": 5
      }
    },
    appd: {
      applicationName: "Identity Management Suite",
      tierName: "Authentication Session Services",
      nodeName: "auth-session-pod-v2-replica-2",
      callsPerMinute: 3120,
      averageResponseTimeMs: 1450,
      errorRatePercent: 8.5,
      cpuUsagePercent: 94.2,
      heapMemoryUsageMb: { current: 4094, max: 4096 },
      gcOverheadPercent: 98.4,
      slowTransactions: [
        {
          name: "POST /auth/oauth/token/exchange",
          durationMs: 4800,
          status: "Very Slow",
          userMessage: "Thread suspension occurring due to constant manual garbage collection cycles.",
          databaseQuery: "SELECT token_hash FROM credentials_cache WHERE user_uuid = ?",
          httpMethod: "POST"
        }
      ]
    },
    aiAnalysis: {
      alertSummary: "Catastrophic JVM Garbage Collection memory lock occurring in auth-session-v2, triggered by Java Heap Space exhaustion.",
      probableRootCause: "The microservice release v2.1.4 introduced a static ConcurrentHashMap session reference store which fails to eject expired JWT tokens correctly. Each incoming authentication session leaks 1.2KB in the Heap, leading directly to garbage collector blockages and OOM states under sustained load.",
      confidenceScorePercent: 94,
      incidentCategory: "JVM Heap Memory Leak",
      suggestedActionPlan: [
        "Initiate a graceful rolling restart of the auth-session-v2 microservice tier immediately to clear the leaked Heap and restore production availability.",
        "Roll back the recent deployment from version v2.1.4 to stable version v2.1.3.",
        "Increase JVM heap allocation from 4GB to 8GB inside the environment's Helm template until the static HashMap leak has been patched in code."
      ],
      recommendedRunbookTitle: "JVM Memory Leaks & Rollback Deployment Manual",
      escalationTeam: "Core Platform SRE & Identity Development Team",
      isUrgentRollbackRecommended: true
    }
  },
  "ALRT-303-REDIS-OOM": {
    alertId: "ALRT-303-REDIS-OOM",
    query: "ALRT-303-REDIS-OOM",
    timestamp: new Date().toISOString(),
    sourcesSearched: ["snow", "confluence", "splunk", "appd"],
    snow: {
      sysId: "sn_inc_303011",
      number: "INC0030301",
      shortDescription: "ALERT: Redis Memory Limit reached on cache-server-cluster-04",
      description: "App cache tier reporting Redis error: 'OOM command not allowed when used memory > 'maxmemory''. Key-value cache eviction is failing, resulting in heavy database fallback streams.",
      priority: "2 - High",
      state: "New",
      cmdbCi: "redis-cache-cluster-04",
      assignmentGroup: "Caching & Middleware Ops",
      assignedTo: "N/A (Unassigned)",
      openedAt: new Date(Date.now() - 600000).toISOString(),
      extractedFields: [
        { key: "REDIS_HOST", value: "redis-cache-prd-04.infra.local", source: "SNOW Extractor", description: "Target cache server cluster" },
        { key: "ERROR_TYPE", value: "maxmemory", source: "SNOW Extractor", description: "Configured allocation overflow" }
      ]
    },
    confluence: [
      {
        pageId: "conf_page_redis_01",
        title: "Redis Cluster Maxmemory Policy Adjustment & Eviction Runbook",
        spaceKey: "CACHE",
        spaceName: "Caching Systems",
        snippet: "If Redis cluster reports maxmemory exceptions, check the volatile-lru configuration policy. Force-clear old metadata items or issue safe volatile key flushing protocols.",
        lastModifiedBy: "Middleware SRE Architect",
        lastModifiedDate: "2025-11-20T11:00:00Z",
        solutionSteps: [
          "Connect to Redis console via: redis-cli -h redis-cache-prd-04.infra.local",
          "Verify configuration policy with command: CONFIG GET maxmemory-policy",
          "If policy is set to 'noeviction', immediately update to 'volatile-lru' using CONFIG SET maxmemory-policy volatile-lru",
          "Verify memory footprint statistics via the info memory CLI command."
        ],
        viewUrl: "https://confluence.infra/display/CACHE/Redis+Maxmemory+Policy",
        relativeScore: 96
      }
    ],
    splunk: {
      totalLogsFound: 512,
      splunkQueryUsed: "index=prod_cache host=redis-cache-prd-04 maxmemory",
      timeWindow: "Last 15 Minutes",
      logs: [
        {
          timestamp: new Date(Date.now() - 120000).toISOString(),
          level: "ERROR",
          message: "RedisException: Command 'SET' not allowed: OOM command not allowed when used memory > 'maxmemory' of 16106127360 bytes.",
          service: "customer-cache-client",
          host: "redis-cache-prd-04",
          traceId: "tr-303-cca8102",
          containerId: "docker://redis-node-01"
        },
        {
          timestamp: new Date(Date.now() - 300000).toISOString(),
          level: "WARNING",
          message: "Eviction system failed. 0 idle keys removed because maxmemory policy is set to 'noeviction'. System memory is completely saturated.",
          service: "customer-cache-client",
          host: "redis-cache-prd-04",
          traceId: "tr-303-cca8102",
          containerId: "docker://redis-node-01"
        }
      ],
      errorDistribution: {
        "customer-profile-service": 441,
        "recommendation-engine": 71
      }
    },
    appd: {
      applicationName: "User Profile & Loyalty Platform",
      tierName: "Cache Services Tier",
      nodeName: "redis-node-04-primary",
      callsPerMinute: 8900,
      averageResponseTimeMs: 450,
      errorRatePercent: 4.8,
      cpuUsagePercent: 68.1,
      heapMemoryUsageMb: { current: 15360, max: 15360 },
      gcOverheadPercent: 0,
      slowTransactions: [
        {
          name: "GET /profile/loyalty/points",
          durationMs: 3800,
          status: "Slow",
          userMessage: "Cache miss fallback. Sub-optimal query fetching profile stats directly from downstream relational profile database...",
          databaseQuery: "SELECT t.*, loyalty_points FROM member_profiles p LEFT JOIN transactions t ON p.profile_id = t.profile_uuid",
          httpMethod: "GET"
        }
      ]
    },
    aiAnalysis: {
      alertSummary: "Redis Memory Saturated. Write query 'SET' command is blocked due to OOM 'maxmemory' restriction policy.",
      probableRootCause: "The caching instance has completely exhausted its 16GB allocation because the eviction structure was misconfigured as 'noeviction'. This prevents automatic cleanup of keys when the limits are peaked, blocking essential session parameters.",
      confidenceScorePercent: 99,
      incidentCategory: "Caching Squeeze / Memory Policy Violation",
      suggestedActionPlan: [
        "Access Redis CLI on 'redis-cache-prd-04' and update the caching policy config dynamically to volatile-lru: 'CONFIG SET maxmemory-policy volatile-lru'.",
        "Instruct Cache Admins to review standard cache ttl structures on new loyalty point profiles to prevent persistent storage of garbage metrics.",
        "Trigger a force-clear cleanup command for temporary web banner cache keys to regain instant write space."
      ],
      recommendedRunbookTitle: "Redis Cluster Maxmemory Policy Adjustment & Eviction Runbook",
      escalationTeam: "DBA Middleware & Loyalty Infrastructure Operations Team",
      isUrgentRollbackRecommended: false
    }
  }
};

// API Endpoint: /api/search
// Triggers ServiceNow, Confluence, Splunk, AppDynamics aggregation + Gemini AI SRE Analysis
app.post("/api/search", async (req, res) => {
  const { query, sources = ["snow", "confluence", "splunk", "appd"] } = req.body;

  if (!query) {
    return res.status(400).json({ error: "Missing query or alertId parameter to proceed with diagnostic compilation." });
  }

  const normalizedQuery = query.trim().toUpperCase();

  // 1. If it's a direct matches for a preset template, return it instantly
  if (PRESET_ALERT_TEMPLATES[normalizedQuery]) {
    const rawTemplate = PRESET_ALERT_TEMPLATES[normalizedQuery];
    // Filter sources as requested
    const filteredResult = {
      ...rawTemplate,
      timestamp: new Date().toISOString(),
      sourcesSearched: sources,
      snow: sources.includes("snow") ? rawTemplate.snow : null,
      confluence: sources.includes("confluence") ? rawTemplate.confluence : null,
      splunk: sources.includes("splunk") ? rawTemplate.splunk : null,
      appd: sources.includes("appd") ? rawTemplate.appd : null,
      aiAnalysis: rawTemplate.aiAnalysis
    };
    return res.json(filteredResult);
  }

  // Check if Gemini Client is initialized, else fall back to generating a realistic mock dynamically
  const ai = getGeminiClient();

  if (!ai) {
    console.warn("GEMINI_API_KEY is not configured or setup. Falling back to dynamic mock generator.");
    // Generate a high-quality mock response dynamically based on keywords in user input
    const generatedMock = generateDynamicMock(query, sources);
    return res.json(generatedMock);
  }

  try {
    // Elegant system instruction to construct structured JSON matching types.ts schema exactly!
    const prompt = `You are a professional SRE Copilot and Incident Analyst.
The user is an operations SRE engineer investigating a service alert query: "${query}".
Build a highly realistic, high-fidelity simulated diagnostic dataset across ServiceNow (INC ticket), Confluence (runbooks), Splunk (log entries with exception traces, services, hosts), and AppDynamics (app/tier cpu metrics, heap MB, GC, slow transactions with actual sql queries).
The simulated system records and log traces must look extremely realistic, with correct tech stacks (e.g. HikariPool, JVM OOM, Redis connection exceptions, Postgres errors, node exhaustion) based on the keywords inside "${query}".

Return a single JSON block conforming exactly to this schema:
{
  "alertId": "Generate a visual Alert ID e.g. ALRT-XXXX-YYY based on query",
  "query": "The original query: ${query}",
  "timestamp": "ISO timestamp of incident",
  "sourcesSearched": ${JSON.stringify(sources)},
  "snow": {
    "sysId": "generated sysId string",
    "number": "INC00XXXXX",
    "shortDescription": "Incident short description matching the alert query",
    "description": "Longer ticket description describing diagnostic triggers and logs",
    "priority": "one of: '1 - Critical', '2 - High', '3 - Moderate', '4 - Low'",
    "state": "one of: 'New', 'In Progress', 'On Hold', 'Resolved'",
    "cmdbCi": "Name of configuration item e.g. service-db-node-01",
    "assignmentGroup": "SRE Support Group, e.g. Core Systems Team",
    "assignedTo": "Name of assigned SRE or 'N/A (Unassigned)'",
    "openedAt": "ISO date string",
    "extractedFields": [
      { "key": "e.g. DB_CONN", "value": "extracted parameter", "source": "SNOW Extractor", "description": "What this values is" }
    ]
  },
  "confluence": [
    {
      "pageId": "conf_xxxx",
      "title": "A highly relevant runbook or onboarding title matching the incident context",
      "spaceKey": "Space Code e.g. COR",
      "spaceName": "Space full name e.g. Core Architecture",
      "snippet": "Runbook snippet highlighting the problem resolution strategy",
      "lastModifiedBy": "Author SRE",
      "lastModifiedDate": "ISO date",
      "solutionSteps": [
        "Detailed instruction step 1",
        "Detailed instruction step 2"
      ],
      "viewUrl": "https://confluence.infra/display/...",
      "relativeScore": 95
    }
  ],
  "splunk": {
    "totalLogsFound": 128,
    "splunkQueryUsed": "The search string e.g. index=prod_k8s ERROR",
    "timeWindow": "Last 20 Minutes",
    "logs": [
      {
        "timestamp": "ISO date close to now",
        "level": "one of: 'ERROR', 'WARNING', 'INFO', 'FATAL'",
        "message": "Actual realistic SRE log line with stacktraces detailing the exception (e.g. HikariPool time outs, java.lang.OutOfMemory, Connection Refused, SQL lock timeouts, etc)",
        "service": "affected-microservice-name",
        "host": "k8s-pod-xxxx",
        "traceId": "tr-xxxx",
        "containerId": "docker://pod-xxxx"
      }
    ],
    "errorDistribution": { "affected-service-name": 120, "other-dependent-service": 8 }
  },
  "appd": {
    "applicationName": "Parent application Suite e.g. Billing Platform",
    "tierName": "Microservice container tier",
    "nodeName": "Active web replica pod node name",
    "callsPerMinute": 850,
    "averageResponseTimeMs": 4250,
    "errorRatePercent": 14.5,
    "cpuUsagePercent": 82.4,
    "heapMemoryUsageMb": { "current": 2040, "max": 4096 },
    "gcOverheadPercent": 18.5,
    "slowTransactions": [
      {
        "name": "HTTP Method + route e.g. GET /api/v1/billing",
        "durationMs": 4500,
        "status": "Very Slow",
        "userMessage": "Description of why transaction slowed",
        "databaseQuery": "SELECT * FROM billing_accounts WHERE uuid = ...",
        "httpMethod": "GET"
      }
    ]
  },
  "aiAnalysis": {
    "alertSummary": "An expert AI summary of this incident, contextualizing the alert ID and the log anomalies",
    "probableRootCause": "A detailed technical breakdown of what is actually broken, why the logs show exception signals, and how the ServiceNow config corresponds to the metric anomalies",
    "confidenceScorePercent": 94,
    "incidentCategory": "Service Squeeze / Resource Starvation / Connection Lock etc",
    "suggestedActionPlan": [
      "Concrete step 1 matching standard SRE procedures",
      "Concrete step 2 (eg rollback deployment command format)",
      "Concrete step 3 (e.g. increase specific parameters or flush cache)"
    ],
    "recommendedRunbookTitle": "Main recommended runbook title from Confluence",
    "escalationTeam": "Specific team responsible e.g. Middleware Engineering",
    "isUrgentRollbackRecommended": true_or_false
  }
}

Do not return any extra markdown styling around the JSON block, just the raw JSON object. Use responseMimeType "application/json" and valid formatting. No backticks.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const textResult = response.text || "";
    const parsedPayload = JSON.parse(textResult.trim());

    // Filter out sources that user unselected
    const filteredPayload = {
      ...parsedPayload,
      sourcesSearched: sources,
      snow: sources.includes("snow") ? parsedPayload.snow : null,
      confluence: sources.includes("confluence") ? parsedPayload.confluence : null,
      splunk: sources.includes("splunk") ? parsedPayload.splunk : null,
      appd: sources.includes("appd") ? parsedPayload.appd : null
    };

    return res.json(filteredPayload);

  } catch (error: any) {
    console.error("Gemini SRE Analyst call failed:", error);
    // Gracefully fallback to dynamic mock so the application is bulletproof
    const backupMock = generateDynamicMock(query, sources);
    return res.json(backupMock);
  }
});

// Helper: Generates a highly realistic mock on-the-fly to support beautiful offline operations
function generateDynamicMock(query: string, sources: string[]) {
  const alertId = `ALRT-${Math.floor(1000 + Math.random() * 9000)}-SRE`;
  const cleanQuery = query.trim();

  return {
    alertId: alertId,
    query: cleanQuery,
    timestamp: new Date().toISOString(),
    sourcesSearched: sources,
    snow: sources.includes("snow") ? {
      sysId: `sn_inc_${Math.floor(100000 + Math.random() * 900000)}`,
      number: `INC0${Math.floor(100000 + Math.random() * 900000)}`,
      shortDescription: `ALERT: Active incident compiled on query '${cleanQuery}'`,
      description: `Telemetry incident triggered via alert ID ${alertId}. System anomalies detected during automatic cron logs auditing. Keywords gathered: '${cleanQuery}'.`,
      priority: "2 - High",
      state: "New",
      cmdbCi: `${cleanQuery.toLowerCase().replace(/[^a-z0-9]/g, "-")}-service-node`,
      assignmentGroup: "DevOps Core Platforms Support",
      assignedTo: "N/A (Unassigned)",
      openedAt: new Date().toISOString(),
      extractedFields: [
        { key: "TARGET_NODE", value: "node-k8s-pod-prd-01", source: "SNOW Extractor", description: "Affected compute host infrastructure" },
        { key: "EXTRACTED_QUERY_TERM", value: cleanQuery, source: "SNOW Extractor", description: "Search keyword provided by investigator" }
      ]
    } : null,
    confluence: sources.includes("confluence") ? [
      {
        pageId: "conf_page_dyn_01",
        title: `Standard Resolution Runbook for ${cleanQuery} Issues`,
        spaceKey: "OPERATIONS",
        spaceName: "Global Infrastructure Services",
        snippet: `Incident manual details steps to solve ${cleanQuery} exceptions. If logs contain standard connection metrics or trace signals, execute restart tasks or configuration checks in sequence.`,
        lastModifiedBy: "Terry K. (DevOps Principal)",
        lastModifiedDate: "2026-01-20T15:44:00Z",
        solutionSteps: [
          `Connect to terminal client accessing the target service tier.`,
          `Analyze heap, gc logs, or connection count limits dynamically representing '${cleanQuery}'.`,
          `Rollout deploy rollback or scale up instances count if container load exceeds 85%.`
        ],
        viewUrl: "https://confluence.infra/display/OPERATIONS/Diagnostic+Incident+Manual",
        relativeScore: 90
      }
    ] : null,
    splunk: sources.includes("splunk") ? {
      totalLogsFound: 42,
      splunkQueryUsed: `index=prod_k8s_service query="${cleanQuery}" level=ERROR`,
      timeWindow: "Last 15 Minutes",
      logs: [
        {
          timestamp: new Date().toISOString(),
          level: "ERROR",
          message: `NetworkException: Connection refused unexpectedly on target daemon service during action on '${cleanQuery}'. Trace payload logged successfully.`,
          service: `${cleanQuery.toLowerCase().replace(/[^a-z0-9]/g, "")}-gateway`,
          host: "k8s-node-generic-pod-ea10",
          traceId: `tr-gen-${Math.floor(100000 + Math.random() * 900000)}`,
          containerId: "docker://kubernetes-runtime-generic"
        }
      ],
      errorDistribution: {
        "core-system-gateway": 38,
        "logging-forwarder": 4
      }
    } : null,
    appd: sources.includes("appd") ? {
      applicationName: "Enterprise Global Commerce Suite",
      tierName: "Dynamic Diagnostic Service Pods",
      nodeName: "generic-prod-node-01-k8s",
      callsPerMinute: 620,
      averageResponseTimeMs: 2450,
      errorRatePercent: 8.4,
      cpuUsagePercent: 78.2,
      heapMemoryUsageMb: { current: 1540, max: 2048 },
      gcOverheadPercent: 12.4,
      slowTransactions: [
        {
          name: `POST /api/v1/diagnostic/${cleanQuery.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
          durationMs: 4200,
          status: "Slow",
          userMessage: `Slow downstream connection response encountered during search mapping for criteria '${cleanQuery}'.`,
          databaseQuery: `SELECT s.*, metadata FROM incidents s WHERE s.alert_id = '${cleanQuery}' OR s.category LIKE '%${cleanQuery}%'`,
          httpMethod: "POST"
        }
      ]
    } : null,
    aiAnalysis: {
      alertSummary: `Analyzed telemetry pattern for search '${cleanQuery}' with computed ID ${alertId}.`,
      probableRootCause: `Local diagnostic aggregation shows resource latency on nodes tracking '${cleanQuery}'. Outbound connector ports or memory structures appear constrained in the generic workspace replica.`,
      confidenceScorePercent: 82,
      incidentCategory: "General Service Interruption Network Probe",
      suggestedActionPlan: [
        `Examine connection configurations for configuration item matched: '${cleanQuery.toLowerCase().replace(/[^a-z0-9]/g, "-")}-service-node'.`,
        `Extract full stack logs utilizing Splunk logs filter for traceId context.`,
        `Execute standard Confluence recovery checklist step-by-step to flush memory queues.`
      ],
      recommendedRunbookTitle: `Standard Resolution Runbook for ${cleanQuery} Issues`,
      escalationTeam: "Level 2 Platform Support & Ops Middleware Team",
      isUrgentRollbackRecommended: false
    }
  };
}

// Vite integration middleware configuration
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development Mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production Mode serving compiled assets
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server successfully started running on port ${PORT}`);
  });
}

startServer();
