/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Cpu, AlertTriangle, TrendingUp, Gauge, RefreshCw, BarChart2, ShieldCheck, Database } from "lucide-react";
import { AppDynamicsData } from "../types";

interface AppDynamicsViewProps {
  data: AppDynamicsData | null;
}

export default function AppDynamicsView({ data }: AppDynamicsViewProps) {
  if (!data) {
    return (
      <div className="bg-slate-900/50 border border-slate-800/60 rounded-xl p-8 text-center" id="appd-view-empty">
        <Cpu className="w-8 h-8 mx-auto text-slate-500 mb-2 opacity-50" />
        <h3 className="text-slate-400 font-medium text-sm">AppDynamics APM unselected</h3>
        <p className="text-xs text-slate-500 mt-1">This telemetry channel is omitted from the search.</p>
      </div>
    );
  }

  // Latency SLA highlight checks
  const getLatencyStyle = (ms: number) => {
    if (ms > 5000) return "text-rose-400 font-extrabold";
    if (ms > 2000) return "text-amber-400 font-bold";
    return "text-emerald-400 font-medium";
  };

  const getErrorStyle = (percent: number) => {
    if (percent > 10) return "bg-red-950 text-red-300 border border-red-800/40 font-bold animate-pulse";
    if (percent > 3) return "bg-amber-950 text-amber-300 border border-amber-800/40";
    return "bg-emerald-950/40 text-emerald-300 border border-emerald-900/40";
  };

  const getTransactionStatusColor = (status: string) => {
    if (status === "Error") return "text-red-400 bg-red-950";
    if (status === "Very Slow") return "text-orange-400 bg-orange-950/60";
    if (status === "Slow") return "text-amber-400 bg-amber-950/40";
    return "text-emerald-400 bg-emerald-950/40";
  };

  // Convert current RAM utilization safely
  const heapUsagePercent = data.heapMemoryUsageMb
    ? Math.min(100, Math.round((data.heapMemoryUsageMb.current / data.heapMemoryUsageMb.max) * 100))
    : 0;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl" id="appd-apm-view">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-900/50 px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Cpu className="w-4 h-4 text-purple-400" />
          <span className="font-mono text-xs text-purple-400 font-bold uppercase tracking-widest">AppDynamics performance monitor</span>
        </div>
        <span className="text-[10px] font-mono text-slate-400">APP_SUITE: {data.applicationName}</span>
      </div>

      <div className="p-5 space-y-6">
        {/* Tier Details */}
        <div className="flex justify-between items-center text-xs pb-3 border-b border-slate-800/60 text-slate-300 font-mono">
          <span>TIER: <strong className="text-purple-300 font-semibold">{data.tierName}</strong></span>
          <span>NODE: <strong className="text-slate-200">{data.nodeName}</strong></span>
        </div>

        {/* Core KPI metrics grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-950/40 border border-slate-850 rounded-lg p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Call Load Rate</span>
              <BarChart2 className="w-3.5 h-3.5 text-slate-500" />
            </div>
            <p className="text-lg font-bold font-mono text-slate-100">{data.callsPerMinute} <span className="text-[10px] text-slate-400">cpm</span></p>
          </div>

          <div className="bg-slate-950/40 border border-slate-850 rounded-lg p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Avg Latency Time</span>
              <Gauge className="w-3.5 h-3.5 text-slate-500" />
            </div>
            <p className="text-lg font-bold font-mono">
              <span className={getLatencyStyle(data.averageResponseTimeMs)}>
                {data.averageResponseTimeMs}
              </span>
              <span className="text-xs font-normal text-slate-400 ml-1">ms</span>
            </p>
          </div>

          <div className="bg-slate-950/40 border border-slate-850 rounded-lg p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Error Frequency</span>
              <AlertTriangle className="w-3.5 h-3.5 text-slate-500" />
            </div>
            <p className="text-lg font-bold font-mono">
              <span className={`px-2 py-0.5 rounded text-sm ${getErrorStyle(data.errorRatePercent)}`}>
                {data.errorRatePercent}%
              </span>
            </p>
          </div>

          <div className="bg-slate-950/40 border border-slate-850 rounded-lg p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Core CPU Usage</span>
              <Cpu className="w-3.5 h-3.5 text-slate-500" />
            </div>
            <p className="text-lg font-bold font-mono text-slate-100">
              {data.cpuUsagePercent}%
            </p>
          </div>
        </div>

        {/* JVM heap allocation chart */}
        <div className="bg-slate-950/40 border border-slate-850 rounded-lg p-4 space-y-3">
          <div className="flex justify-between text-xs font-mono text-slate-400">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Active JVM heap allocation overhead
            </span>
            <span>{data.heapMemoryUsageMb.current}MB / {data.heapMemoryUsageMb.max}MB ({heapUsagePercent}%)</span>
          </div>

          {/* JVM RAM progress slider widget */}
          <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <div
              style={{ width: `${heapUsagePercent}%` }}
              className={`h-full rounded-full transition-all duration-500 ${
                heapUsagePercent > 90 ? "bg-red-500 animate-pulse" : heapUsagePercent > 70 ? "bg-amber-500" : "bg-emerald-500"
              }`}
            />
          </div>

          <div className="flex justify-between items-center text-[10px] font-mono text-slate-500">
            <span>GC HEAP OVERHEAD TIME: {data.gcOverheadPercent}%</span>
            <span>THRESHOLD METRIC: OK</span>
          </div>
        </div>

        {/* Slow Transactions Snapshots */}
        <div>
          <div className="flex items-center gap-1.5 mb-3">
            <TrendingUp className="w-4 h-4 text-purple-400" />
            <h4 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold">
              Slow APM Transaction Snapshots Detected
            </h4>
          </div>

          <div className="space-y-3">
            {data.slowTransactions && data.slowTransactions.length > 0 ? (
              data.slowTransactions.map((tx, idx) => (
                <div key={idx} className="border border-slate-800/80 rounded-lg bg-slate-950/30 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-semibold bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-mono">
                        {tx.httpMethod}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-200">{tx.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500 font-mono">DUR: {tx.durationMs}ms</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 border border-slate-800 rounded font-mono ${getTransactionStatusColor(tx.status)}`}>
                        {tx.status}
                      </span>
                    </div>
                  </div>

                  {tx.userMessage && (
                    <p className="text-[11px] text-slate-400 italic font-mono pl-3 border-l border-purple-500/40">
                      {tx.userMessage}
                    </p>
                  )}

                  {tx.databaseQuery && (
                    <div className="bg-slate-950 border border-slate-900 rounded p-2.5 space-y-1.5">
                      <span className="flex items-center gap-1 text-[9px] uppercase font-mono tracking-wider text-slate-500">
                        <Database className="w-3 h-3 text-purple-400" />
                        Triggered Database lock query
                      </span>
                      <pre className="text-[10px] font-mono text-slate-300 leading-normal scrollbar-none select-text break-words whitespace-pre-wrap pl-2.5">
                        {tx.databaseQuery}
                      </pre>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 italic">No slow execution transactions reported during monitor window.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
