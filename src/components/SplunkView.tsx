/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Terminal, AlertCircle, AlertTriangle, Info, Search, ShieldAlert, Cpu } from "lucide-react";
import { SplunkData } from "../types";

interface SplunkViewProps {
  data: SplunkData | null;
}

export default function SplunkView({ data }: SplunkViewProps) {
  const [logFilter, setLogFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("ALL");

  if (!data) {
    return (
      <div className="bg-slate-900/50 border border-slate-800/60 rounded-xl p-8 text-center" id="splunk-view-empty">
        <Terminal className="w-8 h-8 mx-auto text-slate-500 mb-2 opacity-50" />
        <h3 className="text-slate-400 font-medium text-sm">Splunk logs unselected</h3>
        <p className="text-xs text-slate-500 mt-1">This telemetry channel is omitted from the search.</p>
      </div>
    );
  }

  // Filter logs locally based on user input
  const filteredLogs = data.logs.filter((log) => {
    const matchesKeyword =
      log.message.toLowerCase().includes(logFilter.toLowerCase()) ||
      log.service.toLowerCase().includes(logFilter.toLowerCase()) ||
      log.host.toLowerCase().includes(logFilter.toLowerCase());

    const matchesSeverity = severityFilter === "ALL" || log.level === severityFilter;

    return matchesKeyword && matchesSeverity;
  });

  const levelColor = (level: string) => {
    if (level === "FATAL") return "bg-red-950 text-red-400 border-red-800/50 font-bold";
    if (level === "ERROR") return "bg-rose-950/60 text-rose-400 border-rose-900/40";
    if (level === "WARNING") return "bg-amber-950/60 text-amber-400 border-amber-900/40";
    return "bg-slate-950 text-slate-400 border-slate-850";
  };

  const levelIcon = (level: string) => {
    if (level === "FATAL" || level === "ERROR") return <ShieldAlert className="w-3 h-3 flex-shrink-0" />;
    if (level === "WARNING") return <AlertTriangle className="w-3 h-3 flex-shrink-0" />;
    return <Info className="w-3 h-3 flex-shrink-0" />;
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl" id="splunk-analytics-view">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-900/50 px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Terminal className="w-4 h-4 text-orange-400" />
          <span className="font-mono text-xs text-orange-400 font-bold uppercase tracking-widest">Splunk Distributed Log Streaming</span>
        </div>
        <span className="text-[10px] font-mono bg-orange-950 text-orange-300 px-2 py-0.5 rounded border border-orange-900/30">
          INDEX: PROD_K8S_CLUSTERS
        </span>
      </div>

      <div className="p-5 space-y-4">
        {/* Info top banner info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-slate-950/50 border border-slate-850 rounded-lg p-3">
            <span className="block text-[10px] uppercase font-mono tracking-wider text-slate-500">Query Executed</span>
            <span className="block text-[11px] font-mono text-emerald-400 truncate mt-1" title={data.splunkQueryUsed}>
              {data.splunkQueryUsed}
            </span>
          </div>
          <div className="bg-slate-950/50 border border-slate-850 rounded-lg p-3">
            <span className="block text-[10px] uppercase font-mono tracking-wider text-slate-500">Time Filter Window</span>
            <span className="block text-xs text-slate-300 font-medium mt-1">{data.timeWindow}</span>
          </div>
          <div className="bg-slate-950/50 border border-slate-850 rounded-lg p-3">
            <span className="block text-[10px] uppercase font-mono tracking-wider text-slate-500">Total Logs Filtered</span>
            <span className="block text-xs text-slate-300 font-bold mt-1">
              {filteredLogs.length} / {data.totalLogsFound} records
            </span>
          </div>
        </div>

        {/* Error Density distribution layout */}
        {data.errorDistribution && Object.keys(data.errorDistribution).length > 0 && (
          <div className="bg-slate-950/20 border border-slate-855 rounded-lg p-3">
            <span className="block text-[10px] uppercase font-mono font-bold tracking-wider text-slate-400 mb-2 flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5 text-orange-400" />
              Trace Exceptions Service Distribution mapping
            </span>
            <div className="flex flex-wrap gap-3">
              {Object.entries(data.errorDistribution).map(([srv, count]) => (
                <div key={srv} className="bg-slate-950/80 px-2 rounded-md py-1.5 flex items-center gap-2 border border-slate-850">
                  <span className="text-[10px] font-mono text-slate-300 truncate max-w-xs">{srv}</span>
                  <span className="text-[10px] font-mono font-bold bg-rose-950 text-rose-300 px-1 rounded">
                    {count} err
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filter Toolbar */}
        <div className="flex flex-col sm:flex-row gap-2">
          {/* Quick-Filter text search */}
          <div className="relative flex-grow">
            <input
              type="text"
              value={logFilter}
              onChange={(e) => setLogFilter(e.target.value)}
              placeholder="Filter trace lines, PIDs, container IDs, hosts..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 pl-9 pr-3 text-xs placeholder-slate-500 text-slate-200 font-mono focus:border-orange-500 focus:outline-none"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
          </div>

          {/* Severity selector links */}
          <div className="flex gap-1 bg-slate-950 rounded-lg p-1 border border-slate-800">
            {["ALL", "FATAL", "ERROR", "WARNING", "INFO"].map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setSeverityFilter(level)}
                className={`px-3 py-1 rounded text-[10px] font-mono font-bold uppercase transition-colors ${
                  severityFilter === level
                    ? "bg-orange-500 text-black font-semibold"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {/* Terminal Log Console Frame */}
        <div className="bg-slate-950 border border-slate-850 rounded-lg overflow-hidden flex flex-col h-80">
          <div className="bg-slate-900 px-3 py-1.5 border-b border-slate-850 flex items-center justify-between text-[10px] font-mono text-slate-400">
            <span>TERMINAL OUTPUT VIEW</span>
            <span>SHOWN STATS: {filteredLogs.length} LOGS</span>
          </div>

          <div className="p-3 overflow-y-auto flex-grow font-mono text-xs space-y-2.5 select-text scrollbar-thin">
            {filteredLogs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center text-slate-600">
                <AlertCircle className="w-8 h-8 mb-2 stroke-1 text-slate-700" />
                <p className="font-mono text-xs">NO TRACE RECORDS MATCH FILTERING CRITERIA.</p>
              </div>
            ) : (
              filteredLogs.map((log, idx) => (
                <div key={idx} className="border-b border-slate-900/40 pb-2.5 last:border-0 hover:bg-slate-900/25 p-1 rounded transition-colors">
                  {/* Log line tag labels */}
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-[10px] text-slate-550 mr-1">
                      {new Date(log.timestamp).toISOString().split("T")[1].replace("Z", "")}
                    </span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase flex items-center gap-1 ${levelColor(log.level)}`}>
                      {levelIcon(log.level)}
                      {log.level}
                    </span>
                    <span className="text-[9px] text-[#A5C3FF] bg-[#1e293b] px-1.5 py-0.5 rounded border border-[#2e3b52]/50 max-w-xs truncate">
                      SVC: {log.service}
                    </span>
                    <span className="text-[9px] text-orange-400 border border-slate-800 px-1.5 py-0.5 rounded uppercase font-bold truncate">
                      TRACE: {log.traceId}
                    </span>
                  </div>

                  {/* Message body */}
                  <p className="text-[11px] leading-relaxed text-slate-250 font-mono whitespace-pre-wrap pl-6 bg-amber-500/2 hover:bg-amber-500/5 transition-all text-slate-300">
                    {log.message}
                  </p>

                  {/* Pod nodes / Host metadata */}
                  <div className="mt-1 pl-6 flex items-center gap-3 text-[9px] text-slate-500">
                    <span>HOST: {log.host}</span>
                    <span>CONTAINER: {log.containerId}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
