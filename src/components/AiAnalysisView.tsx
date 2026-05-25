/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Sparkles, Megaphone, CheckCircle2, Copy, FileText, ChevronRight, AlertTriangle, AlertCircle, RefreshCw } from "lucide-react";
import { SreAiAnalysis } from "../types";

interface AiAnalysisViewProps {
  analysis: SreAiAnalysis | null;
  incidentId: string;
}

export default function AiAnalysisView({ analysis, incidentId }: AiAnalysisViewProps) {
  const [postMortemDraft, setPostMortemDraft] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  if (!analysis) {
    return null;
  }

  // Generate dynamic, extremely polished post-mortem markdown on-the-fly
  const handleGeneratePostMortem = () => {
    const draft = `# [POST-MORTEM DRAFT] Incident ${incidentId} - ${analysis.incidentCategory}

## 1. Executive Summary
On ${new Date().toLocaleDateString()}, an automated page alert identified a critical block on affected nodes, categorized as **${analysis.incidentCategory}**. SRE diagnostic mapping confirmed corresponding telemetry failures in related transactions.

*   **Incident ID:** ${incidentId}
*   **Severity Rating:** P1 - Critical Outage
*   **Identified Category:** ${analysis.incidentCategory}
*   **Resolution Strategy Runbook:** ${analysis.recommendedRunbookTitle}

## 2. Technical Root Cause Breakdown
Detailed SRE and telemetry trace analysis revealed:
> ${analysis.probableRootCause}

## 3. Timeline & Diagnostic Triggers
*   **[T-0 mins]** Outage metric triggered in third-party gateway monitoring. ServiceNow ticket initialized automatic indexing.
*   **[T+5 mins]** AppDynamics metric streams reported latency limits exceeded. CPU and connection queues saturated.
*   **[T+10 mins]** Splunk diagnostic trace search matches exact SQL log lock exceptions.
*   **[T+15 mins]** Gemini AI SRE Co-Pilot parsed parameters, compiling resolution runbooks to contain the outage.

## 4. Immediate Corrective Action Plan Executed
${analysis.suggestedActionPlan.map((step, idx) => `${idx + 1}. [Active] ${step}`).join("\n")}

## 5. Escalation Routing Details
Incident handoff compiled and routed to the **${analysis.escalationTeam}** support desk.
`;
    setPostMortemDraft(draft);
  };

  const handleCopy = () => {
    if (postMortemDraft) {
      navigator.clipboard.writeText(postMortemDraft);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-700/80 rounded-xl overflow-hidden shadow-2xl relative" id="ai-diagnostics-card">
      {/* Background neon border accent top */}
      <div className="h-1 w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500" />
      
      <div className="p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-400 fill-blue-500/15" />
            <h2 className="text-base font-bold font-mono text-slate-100 uppercase tracking-wider">
              Gemini SRE Co-Pilot Diagnostics
            </h2>
          </div>
          <span className="text-[10px] bg-blue-950 text-blue-300 px-2 py-0.5 rounded font-mono uppercase tracking-wider border border-blue-900/40">
            Intelligent Model Output
          </span>
        </div>

        {/* Alert Summary Box */}
        <div className="bg-blue-950/20 border border-blue-900/30 rounded-lg p-4">
          <p className="text-xs font-medium text-slate-350 leading-relaxed text-slate-300">
            <strong className="text-blue-400 uppercase font-mono text-[11px] block mb-1 tracking-wider">Telemetry Assessment Summary</strong>
            {analysis.alertSummary}
          </p>
        </div>

        {/* Diagnostic Metadata Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Category */}
          <div className="bg-slate-950/50 border border-slate-850 rounded-lg px-3.5 py-3">
            <span className="block text-[10px] uppercase font-mono font-bold tracking-wider text-slate-500">Service Category</span>
            <span className="block text-xs font-semibold text-slate-300 mt-1 truncate">{analysis.incidentCategory}</span>
          </div>
          
          {/* Confidence bar */}
          <div className="bg-slate-950/50 border border-slate-850 rounded-lg px-3.5 py-3 space-y-1">
            <span className="block text-[10px] uppercase font-mono font-bold tracking-wider text-slate-500">Root Cause Confidence</span>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs font-mono font-extrabold text-[#7DD3FC]">{analysis.confidenceScorePercent}%</span>
              <div className="flex-grow h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                <div 
                  className="bg-sky-400 h-full rounded-full" 
                  style={{ width: `${analysis.confidenceScorePercent}%` }} 
                />
              </div>
            </div>
          </div>

          {/* Escalation desk */}
          <div className="bg-slate-950/50 border border-slate-850 rounded-lg px-3.5 py-3">
            <span className="block text-[10px] uppercase font-mono font-bold tracking-wider text-slate-500">Escalation Desk</span>
            <span className="block text-xs font-semibold text-slate-300 mt-1 truncate" title={analysis.escalationTeam}>{analysis.escalationTeam}</span>
          </div>
        </div>

        {/* Root cause long detail */}
        <div className="space-y-2">
          <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold">
            Root Cause Investigation
          </h4>
          <p className="text-xs text-slate-300 leading-relaxed font-mono bg-slate-950/40 p-3.5 rounded-lg border border-slate-850">
            {analysis.probableRootCause}
          </p>
        </div>

        {/* Suggested Action Plan steps */}
        <div className="space-y-3">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold">
              SRE Recommended Action Steps
            </span>
          </div>
          
          <div className="space-y-2">
            {analysis.suggestedActionPlan.map((action, idx) => (
              <div key={idx} className="flex items-start gap-3 bg-slate-950/60 p-3 border border-slate-850 rounded-lg">
                <span className="w-5 h-5 flex items-center justify-center font-mono text-[10px] bg-slate-850 text-slate-400 rounded-full font-bold flex-shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <p className="text-xs text-slate-300 font-mono leading-relaxed">{action}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Risk rollback recommended alert bar */}
        {analysis.isUrgentRollbackRecommended && (
          <div className="bg-rose-950/30 border border-rose-900/40 rounded-lg p-3.5 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="block text-xs font-bold text-rose-300 font-mono">Urgent Deployment Rollback Recommended</span>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Primary exception patterns match structural bugs introduced during recent code releases. SRE recommends immediate microservice rollback deployment to protect SLAs.
              </p>
            </div>
          </div>
        )}

        {/* Action interactive Post-Mortem section */}
        <div className="pt-4 border-t border-slate-850 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2.5">
            <div className="space-y-0.5">
              <span className="block text-xs font-medium text-slate-200">Incident Post-Mortem Draft</span>
              <span className="block text-[10px] text-slate-500">Instantly generate structured incident post-mortem markdown for Confluence</span>
            </div>
            
            <button
              onClick={handleGeneratePostMortem}
              className="bg-slate-950 hover:bg-slate-850 border border-slate-800 text-xs font-medium text-slate-200 px-4 py-2 rounded-lg transition-colors flex items-center gap-2 font-mono uppercase tracking-wider"
            >
              <FileText className="w-3.5 h-3.5 text-blue-400" />
              <span>Generate Draft</span>
            </button>
          </div>

          {postMortemDraft && (
            <div className="bg-slate-950 border border-slate-850 rounded-lg overflow-hidden flex flex-col mt-4">
              <div className="bg-slate-900 px-3 py-2 border-b border-slate-850 flex items-center justify-between font-mono text-[10px] text-slate-400">
                <span>POST_MORTEM_TEMPLATE.MD</span>
                <button
                  onClick={handleCopy}
                  className="text-slate-450 hover:text-slate-200 transition-colors flex items-center gap-1 bg-slate-950 px-2.5 py-1 rounded"
                >
                  <Copy className="w-3 h-3" />
                  <span>{isCopied ? "Copied!" : "Copy Markdown"}</span>
                </button>
              </div>
              <pre className="p-4 font-mono text-[11px] leading-relaxed text-slate-350 overflow-auto max-h-60 select-all scrollbar-thin text-slate-300 whitespace-pre-wrap">
                {postMortemDraft}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
