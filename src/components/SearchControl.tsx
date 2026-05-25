/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Search, Loader2, Layers, BookOpen, Terminal, Cpu, Sparkles, CheckSquare, HelpCircle } from "lucide-react";

interface SearchControlProps {
  onSearch: (query: string, sources: string[]) => void;
  isLoading: boolean;
}

const PRESETS = [
  {
    id: "ALRT-911-DB-POOL",
    name: "DB Pool Starvation",
    desc: "PostgreSQL active connections 100% full",
    sources: ["snow", "confluence"],
    color: "border-red-500/30 text-red-400 hover:bg-red-500/10"
  },
  {
    id: "ALRT-404-AUTH-LEAK",
    name: "JVM Heap Memory Leak",
    desc: "OOM exceptions on auth-session-v2 service",
    sources: ["snow", "confluence"],
    color: "border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
  },
  {
    id: "ALRT-303-REDIS-OOM",
    name: "Redis Cache Squeeze",
    desc: "OOM occurred: Maxmemory policy mismatch",
    sources: ["snow", "confluence"],
    color: "border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10"
  }
];

export default function SearchControl({ onSearch, isLoading }: SearchControlProps) {
  const [query, setQuery] = useState("");
  const [sources, setSources] = useState<string[]>(["snow", "confluence"]);

  const toggleSource = (source: string) => {
    if (sources.includes(source)) {
      if (sources.length > 1) {
        setSources(sources.filter((s) => s !== source));
      }
    } else {
      setSources([...sources, source]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim(), sources);
    }
  };

  const handleApplyPreset = (presetId: string, presetSources: string[]) => {
    setQuery(presetId);
    setSources(presetSources);
    onSearch(presetId, presetSources);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl relative overflow-hidden" id="search-control-container">
      {/* Background radial highlight */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

      <h2 className="text-xl font-medium text-slate-200 tracking-tight mb-4 flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-blue-400" />
        SRE Unified Diagnostic Search
      </h2>
      
      <p className="text-sm text-slate-400 mb-6 leading-relaxed">
        Enter an alert ID, incident number, or system exception keyword. Our router extracts metadata, queries your telemetry channels simultaneously, and provides AI-driven root cause diagnosis.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Search bar inputs */}
        <div className="relative">
          <input
            type="text"
            id="alert-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search e.g., ALRT-911-DB-POOL, INC003291, or custom message 'Checkout Latency Spike'..."
            className="w-full bg-slate-950 text-slate-100 placeholder-slate-500 border border-slate-700/80 rounded-lg py-4 pl-12 pr-28 text-base focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all font-mono"
            disabled={isLoading}
          />
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          
          <button
            type="submit"
            disabled={isLoading || !query.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-medium px-5 py-2 rounded-md transition-colors flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Aggregating...
              </>
            ) : (
              <>
                <span>Search</span>
              </>
            )}
          </button>
        </div>

        {/* Source selector tags */}
        <div>
          <label className="block text-xs uppercase font-mono tracking-wider text-slate-500 mb-3">
            Target Operation Connections (Choose at least one)
          </label>
          <div className="grid grid-cols-2 gap-3 max-w-lg">
            {/* ServiceNow button */}
            <button
              type="button"
              id="source-toggle-snow"
              onClick={() => toggleSource("snow")}
              className={`p-3 outline-none border rounded-lg text-left transition-all duration-200 flex items-center gap-3 ${
                sources.includes("snow")
                  ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                  : "border-slate-800 bg-slate-950/40 text-slate-500 hover:border-slate-700 hover:text-slate-400"
              }`}
            >
              <Layers className={`w-5 h-5 ${sources.includes("snow") ? "text-emerald-400" : "text-slate-500"}`} />
              <div className="min-w-0">
                <p className="font-medium text-xs font-mono leading-none">ServiceNow</p>
                <p className="text-[10px] text-slate-400 mt-1 truncate">Ticket (SNOW)</p>
              </div>
            </button>

            {/* Confluence page button */}
            <button
              type="button"
              id="source-toggle-confluence"
              onClick={() => toggleSource("confluence")}
              className={`p-3 outline-none border rounded-lg text-left transition-all duration-200 flex items-center gap-3 ${
                sources.includes("confluence")
                  ? "border-sky-500/50 bg-sky-500/10 text-sky-300"
                  : "border-slate-800 bg-slate-950/40 text-slate-500 hover:border-slate-700 hover:text-slate-400"
              }`}
            >
              <BookOpen className={`w-5 h-5 ${sources.includes("confluence") ? "text-sky-400" : "text-slate-500"}`} />
              <div className="min-w-0">
                <p className="font-medium text-xs font-mono leading-none">Confluence</p>
                <p className="text-[10px] text-slate-400 mt-1 truncate">Knowledge Runbook</p>
              </div>
            </button>
          </div>
        </div>
      </form>

      {/* Shortcut presets */}
      <div className="mt-5 pt-5 border-t border-slate-800/80">
        <p className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5ClassName">
          <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
          Test-Drive Active Operational Playgrounds (Template Presets)
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              id={`preset-btn-${preset.id}`}
              type="button"
              onClick={() => handleApplyPreset(preset.id, preset.sources)}
              disabled={isLoading}
              className={`p-3 border rounded-lg text-left transition-all ${preset.color} bg-slate-950/20 disabled:opacity-40`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs font-mono">{preset.id}</span>
                <span className="text-[10px] font-medium bg-slate-950 px-1.5 py-0.5 rounded text-slate-400">Template</span>
              </div>
              <p className="text-xs font-medium text-slate-200 mt-1">{preset.name}</p>
              <p className="text-[10px] text-slate-400 mt-0.5 mt-1 leading-snug line-clamp-1">{preset.desc}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
