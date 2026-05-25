/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Layers, User, Calendar, ExternalLink, ShieldCheck, Tag, Info } from "lucide-react";
import { ServiceNowData } from "../types";

interface ServiceNowViewProps {
  data: ServiceNowData | null;
}

export default function ServiceNowView({ data }: ServiceNowViewProps) {
  if (!data) {
    return (
      <div className="bg-slate-900/50 border border-slate-800/60 rounded-xl p-8 text-center" id="snow-view-empty">
        <Layers className="w-8 h-8 mx-auto text-slate-500 mb-2 opacity-50" />
        <h3 className="text-slate-400 font-medium text-sm">ServiceNow integration unselected</h3>
        <p className="text-xs text-slate-500 mt-1">This telemetry channel is omitted from the search.</p>
      </div>
    );
  }

  // Priority color selectors
  const priorityColor = (pri: string) => {
    if (pri.includes("1 - Critical")) return "bg-rose-500/15 text-rose-300 border-rose-500/30";
    if (pri.includes("2 - High")) return "bg-orange-500/15 text-orange-300 border-orange-500/30";
    if (pri.includes("3 - Moderate")) return "bg-yellow-500/15 text-yellow-300 border-yellow-500/30";
    return "bg-slate-500/15 text-slate-300 border-slate-500/30";
  };

  const stateColor = (st: string) => {
    if (st === "New") return "bg-blue-500/15 text-blue-300 border-blue-500/30";
    if (st === "In Progress") return "bg-indigo-500/15 text-indigo-300 border-indigo-500/30";
    if (st === "On Hold") return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl" id="snow-ticket-view">
      {/* Visual Header */}
      <div className="border-b border-slate-800 bg-slate-900/50 px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-mono text-xs text-emerald-400 font-bold uppercase tracking-widest">ServiceNow Agent Extractor</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-slate-500">SYS_ID: {data.sysId}</span>
          <a
            href={`https://servicenow.infra/nav_to.do?uri=incident.do?sys_id=${data.sysId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-500 hover:text-slate-300"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Ticket ID & Main metadata */}
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-2">
            <span className="text-sm font-semibold text-blue-400 font-mono tracking-wider">{data.number}</span>
            <span className={`text-[11px] font-mono px-2 py-0.5 border rounded-full font-semibold ${priorityColor(data.priority)}`}>
              {data.priority}
            </span>
            <span className={`text-[11px] font-mono px-2 py-0.5 border rounded-full font-semibold ${stateColor(data.state)}`}>
              {data.state}
            </span>
          </div>
          <h3 className="text-base font-medium text-slate-100 mt-2 leading-relaxed">
            {data.shortDescription}
          </h3>
          <p className="text-xs text-slate-400 mt-2 p-3 bg-slate-950/60 rounded-lg font-mono border border-slate-850/50 leading-relaxed whitespace-pre-wrap">
            {data.description}
          </p>
        </div>

        {/* CI & Support mapping structure */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="bg-slate-950/30 border border-slate-800/40 rounded-lg p-3">
            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-1.5">
              <Tag className="w-3.5 h-3.5 text-slate-400" />
              Configuration Item (CMDB CI)
            </p>
            <p className="text-xs font-mono font-bold text-slate-200 truncate">{data.cmdbCi}</p>
          </div>

          <div className="bg-slate-950/30 border border-slate-800/40 rounded-lg p-3">
            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-1.5">
              <User className="w-3.5 h-3.5 text-slate-400" />
              Ownership & Assignment
            </p>
            <p className="text-xs text-slate-200 font-medium truncate">
              {data.assignedTo ? `${data.assignedTo}` : "Unassigned"}
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5 truncate">{data.assignmentGroup}</p>
          </div>
        </div>

        {/* Target interest fields auto-extracted */}
        <div>
          <div className="flex items-center gap-1.5 mb-3">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <h4 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold">
              Auto-Extracted Diagnostic Indicators
            </h4>
          </div>
          <div className="space-y-2">
            {data.extractedFields && data.extractedFields.length > 0 ? (
              data.extractedFields.map((field, idx) => (
                <div
                  key={idx}
                  className="flex flex-col sm:flex-row sm:items-center justify-between bg-slate-950/60 border border-slate-800/50 rounded-lg p-2.5 gap-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold bg-slate-800 px-1.5 py-0.5 rounded text-slate-300">
                      {field.key}
                    </span>
                    <span className="text-xs font-mono text-emerald-400 font-semibold break-all">
                      {field.value}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 sm:text-right italic">
                    {field.description}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 italic">No operational telemetry hooks identified in ticket.</p>
            )}
          </div>
        </div>

        {/* Footer timestamp */}
        <div className="pt-2 border-t border-slate-800/60 flex items-center gap-1.5 text-[10px] text-slate-500">
          <Calendar className="w-3.5 h-3.5" />
          <span>Ticket opened timestamp: {new Date(data.openedAt).toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}
