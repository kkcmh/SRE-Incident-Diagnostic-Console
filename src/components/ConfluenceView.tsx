/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { BookOpen, AlertCircle, CheckCircle2, Bookmark, ExternalLink, RefreshCw } from "lucide-react";
import { ConfluencePage } from "../types";

interface ConfluenceViewProps {
  data: ConfluencePage[] | null;
}

export default function ConfluenceView({ data }: ConfluenceViewProps) {
  // Store ticked checklist items state for operators
  const [completedSteps, setCompletedSteps] = useState<{ [key: string]: boolean }>({});

  if (!data) {
    return (
      <div className="bg-slate-900/50 border border-slate-800/60 rounded-xl p-8 text-center" id="confluence-view-empty">
        <BookOpen className="w-8 h-8 mx-auto text-slate-500 mb-2 opacity-50" />
        <h3 className="text-slate-400 font-medium text-sm">Confluence integration unselected</h3>
        <p className="text-xs text-slate-500 mt-1">This telemetry channel is omitted from the search.</p>
      </div>
    );
  }

  const toggleChecklist = (pageId: string, idx: number) => {
    const key = `${pageId}-${idx}`;
    setCompletedSteps(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const clearChecklist = () => {
    setCompletedSteps({});
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl" id="confluence-runbooks-view">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-900/50 px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Bookmark className="w-4 h-4 text-sky-400" />
          <span className="font-mono text-xs text-sky-400 font-bold uppercase tracking-widest">Confluence Knowledge Runbooks</span>
        </div>
        <button
          onClick={clearChecklist}
          title="Reset active solution checklist"
          className="text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1 text-[10px] uppercase font-mono tracking-wider bg-slate-950 px-2 py-1 rounded border border-slate-800"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Reset Steps</span>
        </button>
      </div>

      <div className="p-5 space-y-6">
        <p className="text-xs text-slate-400 leading-relaxed">
          The search term matched the following internal SRE support runbooks. Go through the active interactive solution checklists in sequence:
        </p>

        {data.length === 0 ? (
          <div className="flex items-center gap-3 p-4 bg-slate-950/40 border border-slate-800/50 rounded-lg">
            <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0" />
            <p className="text-xs text-slate-400">No matching Confluence runbooks identified for this search criteria.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {data.map((page) => (
              <div key={page.pageId} className="border border-slate-800/80 rounded-xl bg-slate-950/20 p-4 space-y-4">
                {/* Meta details */}
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-850 pb-3">
                  <div>
                    <span className="font-mono text-[10px] font-bold bg-sky-950 text-sky-300 border border-sky-850 px-1.5 py-0.5 rounded uppercase">
                      [{page.spaceKey}] {page.spaceName}
                    </span>
                    <h3 className="text-sm font-semibold text-slate-200 mt-2 flex items-center gap-1.5">
                      {page.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-slate-500 italic">
                      Modified by {page.lastModifiedBy} ({new Date(page.lastModifiedDate).toLocaleDateString()})
                    </span>
                    <a
                      href={page.viewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-500 hover:text-slate-300 transition-colors"
                      title="View original Confluence page"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                {/* Runbook Snippet */}
                <div>
                  <p className="text-xs text-slate-400 leading-relaxed border-l-2 border-slate-800 pl-3">
                    {page.snippet}
                  </p>
                </div>

                {/* Checklist steps */}
                {page.solutionSteps && page.solutionSteps.length > 0 && (
                  <div className="bg-slate-950/60 rounded-lg p-3.5 border border-slate-850/50">
                    <span className="block text-[10px] uppercase font-mono font-bold tracking-wider text-slate-400 mb-3">
                      Active Runbook Checklist (Troubleshooter)
                    </span>
                    <div className="space-y-2.5">
                      {page.solutionSteps.map((step, idx) => {
                        const isChecked = !!completedSteps[`${page.pageId}-${idx}`];
                        return (
                          <div
                            key={idx}
                            onClick={() => toggleChecklist(page.pageId, idx)}
                            className={`flex items-start gap-3 p-2.5 rounded border transition-all cursor-pointer ${
                              isChecked
                                ? "bg-sky-950/20 border-sky-900/40 text-sky-400"
                                : "bg-slate-950/40 border-slate-850 text-slate-300 hover:border-slate-800 hover:bg-slate-950"
                            }`}
                          >
                            <div className="mt-0.5 flex-shrink-0">
                              <CheckCircle2
                                className={`w-4 h-4 transition-all ${
                                  isChecked ? "text-sky-400 fill-sky-950" : "text-slate-600"
                                }`}
                              />
                            </div>
                            <div className="font-mono text-xs leading-relaxed select-none">
                              <span className="text-slate-500 mr-2">[{idx + 1}]</span>
                              <span className={isChecked ? "line-through text-slate-500" : ""}>{step}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
