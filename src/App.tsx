/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Sparkles, Activity, Clock, Terminal, AlertCircle, Layers, BookOpen, Cpu, RefreshCw, LayoutGrid, Eye, TerminalSquare } from "lucide-react";
import SearchControl from "./components/SearchControl";
import ServiceNowView from "./components/ServiceNowView";
import ConfluenceView from "./components/ConfluenceView";
import SplunkView from "./components/SplunkView";
import AppDynamicsView from "./components/AppDynamicsView";
import AiAnalysisView from "./components/AiAnalysisView";
import { SearchResultPayload } from "./types";

export default function App() {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SearchResultPayload | null>(null);
  const [activeTab, setActiveTab] = useState<string>("cockpit"); // "cockpit", "snow", "confluence", "splunk", "appd", "raw"
  const [utcTime, setUtcTime] = useState("");

  // UTC clock ticker ornament
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setUtcTime(now.toISOString().replace("T", " ").substring(0, 19) + " UTC");
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Sequential loading SRE simulation logs logic
  const SRE_LOADING_STEPS = [
    "Establishing encrypted SRE gateway hooks...",
    "Querying ServiceNow ticket CMDB records...",
    "Searching Confluence runbooks database catalog...",
    "Invoking Gemini 3.5 SRE models & synthesizing root cause telemetry..."
  ];

  useEffect(() => {
    let timer: any;
    if (isLoading) {
      setLoadingStep(0);
      const intervalMs = 900;
      timer = setInterval(() => {
        setLoadingStep((prev) => {
          if (prev < SRE_LOADING_STEPS.length - 1) {
            return prev + 1;
          }
          return prev;
        });
      }, intervalMs);
    }
    return () => clearInterval(timer);
  }, [isLoading]);

  const handleSearch = async (query: string, sources: string[]) => {
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, sources }),
      });

      if (!response.ok) {
        throw new Error(`Unified connector response failure. Status code: ${response.status}`);
      }

      const payload = await response.json();
      setResult(payload);
      setActiveTab("cockpit"); // Reset to main dashboard on new results
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred during incident search aggregation.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans" id="sre-console-layout-root">
      
      {/* Top Professional SRE Header */}
      <header className="border-b border-slate-900 bg-slate-950 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-100">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600/10 border border-blue-500/20 rounded-lg">
            <Activity className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h1 className="text-base font-bold font-mono uppercase tracking-wider text-slate-200">
              SRE Incident Diagnostic Console
            </h1>
            <p className="text-[11px] font-mono text-slate-500">
              AGGREGATED METADATA ROUTER // FOR SNOW & CONFLUENCE
            </p>
          </div>
        </div>

        {/* Global Operational Ornaments */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-slate-900 px-3 py-1.5 rounded-md border border-slate-800 flex items-center gap-2 font-mono text-xs">
            <Clock className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-slate-300 font-medium">{utcTime}</span>
          </div>
          <span className="text-[10px] uppercase font-mono bg-emerald-950/40 text-emerald-300 border border-emerald-900/30 px-2 py-1 rounded">
            ● Gateway: ONLINE
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-grow max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">
        
        {/* Unified Search Input Control Area */}
        <SearchControl onSearch={handleSearch} isLoading={isLoading} />

        {/* Loading overlay panel */}
        {isLoading && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center space-y-4" id="sre-loading-overlay">
            <div className="relative w-12 h-12 mx-auto">
              <div className="absolute inset-0 border-4 border-blue-500/10 rounded-full" />
              <div className="absolute inset-0 border-4 border-t-blue-400 rounded-full animate-spin" />
            </div>
            
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-sm font-semibold text-slate-200 font-mono">Aggregating Ops Indicators</h3>
              <p className="text-xs text-slate-400 min-h-[3rem] font-mono p-2 bg-slate-950 rounded border border-slate-850">
                {SRE_LOADING_STEPS[loadingStep]}
              </p>
            </div>
          </div>
        )}

        {/* Error panel */}
        {error && (
          <div className="bg-rose-950/20 border border-rose-900/40 rounded-xl p-4 flex items-start gap-3" id="sre-error-banner">
            <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-rose-300 font-mono">Incident Router Exception</p>
              <p className="text-xs text-rose-400 mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Results Block container */}
        {result && (
          <div className="space-y-6" id="sre-results-block">
            
            {/* Top overview result banner */}
            <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-slate-500 uppercase tracking-widest">Active Diagnosis</span>
                  <span className="text-xs font-bold font-mono text-emerald-400 px-1.5 py-0.5 bg-emerald-950 rounded">
                    {result.alertId}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-200">
                  Search Source Query: <span className="font-mono text-sky-400">"{result.query}"</span>
                </h3>
              </div>
              <p className="text-[10px] font-mono text-slate-500 uppercase">
                Aggregated {result.sourcesSearched.length} telemetries at {new Date(result.timestamp).toLocaleTimeString()}
              </p>
            </div>

            {/* AI Diagnostics Core analysis always pinned on top when viewing cockpit */}
            {activeTab === "cockpit" && result.aiAnalysis && (
              <AiAnalysisView analysis={result.aiAnalysis} incidentId={result.alertId} />
            )}

            {/* Tab Controller Bar */}
            <div className="flex border-b border-slate-800 overflow-x-auto scrollbar-none gap-2">
              <button
                type="button"
                id="tab-btn-cockpit"
                onClick={() => setActiveTab("cockpit")}
                className={`flex items-center gap-2 py-3 px-4 text-xs font-mono font-bold uppercase transition-all tracking-wider flex-shrink-0 border-b-2 ${
                  activeTab === "cockpit"
                    ? "border-blue-500 text-blue-400 bg-blue-950/10"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
                <span>Unified Cockpit</span>
              </button>

              <button
                type="button"
                id="tab-btn-snow"
                onClick={() => setActiveTab("snow")}
                className={`flex items-center gap-2 py-3 px-4 text-xs font-mono font-bold uppercase transition-all tracking-wider flex-shrink-0 border-b-2 ${
                  activeTab === "snow"
                    ? "border-emerald-500 text-emerald-400 bg-emerald-950/10"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>ServiceNow {result.snow ? "🟢" : "⚪"}</span>
              </button>

              <button
                type="button"
                id="tab-btn-confluence"
                onClick={() => setActiveTab("confluence")}
                className={`flex items-center gap-2 py-3 px-4 text-xs font-mono font-bold uppercase transition-all tracking-wider flex-shrink-0 border-b-2 ${
                  activeTab === "confluence"
                    ? "border-sky-500 text-sky-400 bg-sky-950/10"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Confluence Runbooks {result.confluence ? "🟢" : "⚪"}</span>
              </button>

              <button
                type="button"
                id="tab-btn-raw"
                onClick={() => setActiveTab("raw")}
                className={`flex items-center gap-2 py-3 px-4 text-xs font-mono font-bold uppercase transition-all tracking-wider flex-shrink-0 border-b-2 ${
                  activeTab === "raw"
                    ? "border-slate-500 text-slate-300 bg-slate-900/10"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <TerminalSquare className="w-4 h-4" />
                <span>Raw Aggregated JSON</span>
              </button>
            </div>

            {/* Content router area */}
            <div className="pt-2">
              
              {/* Cockpit Aggregation Grid view */}
              {activeTab === "cockpit" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* ServiceNow tile */}
                  <div className="space-y-2">
                    <h3 className="text-xs uppercase font-mono text-slate-400 tracking-wider font-bold flex justify-between items-center">
                      <span>ServiceNow Ticket Preview</span>
                      <button onClick={() => setActiveTab("snow")} className="text-[10px] text-blue-400 hover:underline flex items-center gap-0.5">
                        <Eye className="w-3 h-3" /> Dedicated Console
                      </button>
                    </h3>
                    <ServiceNowView data={result.snow} />
                  </div>

                  {/* Confluence Runbooks Checklist */}
                  <div className="space-y-2">
                    <h3 className="text-xs uppercase font-mono text-slate-400 tracking-wider font-bold flex justify-between items-center">
                      <span>Confluence Runbooks Checklist</span>
                      <button onClick={() => setActiveTab("confluence")} className="text-[10px] text-blue-400 hover:underline flex items-center gap-0.5">
                        <Eye className="w-3 h-3" /> Dedicated Console
                      </button>
                    </h3>
                    <ConfluenceView data={result.confluence} />
                  </div>
                </div>
              )}

              {/* Dedicated source views */}
              {activeTab === "snow" && (
                <ServiceNowView data={result.snow} />
              )}

              {activeTab === "confluence" && (
                <ConfluenceView data={result.confluence} />
              )}

              {activeTab === "splunk" && (
                <SplunkView data={result.splunk} />
              )}

              {activeTab === "appd" && (
                <AppDynamicsView data={result.appd} />
              )}

              {/* Aggregated Raw operations JSON format */}
              {activeTab === "raw" && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden p-5 space-y-3" id="raw-json-console">
                  <div className="flex items-center justify-between font-mono text-xs border-b border-slate-800 pb-3">
                    <span className="text-slate-400">UNIFIED_SRE_PAYLOAD_RESPONSE.JSON</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(JSON.stringify(result, null, 2));
                      }}
                      className="bg-slate-950 border border-slate-800 hover:bg-slate-850 text-[10px] px-2.5 py-1 text-slate-300 rounded uppercase font-mono tracking-wider transition-colors"
                    >
                      Copy Entire JSON Payload
                    </button>
                  </div>
                  <pre className="text-xs font-mono text-blue-300 p-4 bg-slate-950 rounded-lg overflow-auto max-h-[30rem] select-all leading-relaxed whitespace-pre scrollbar-thin">
                    {JSON.stringify(result, null, 2)}
                  </pre>
                </div>
              )}

            </div>

          </div>
        )}

      </main>

      {/* SRE Console Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 px-6 py-4 text-center text-[11px] font-mono text-slate-600 flex flex-col sm:flex-row justify-between items-center gap-2">
        <span>INCIDENT CONSOLE V2.4.0-STABLE // SYSTEM RUNNING SECURED</span>
        <span>AGGREGATED TRACING AND GEMINI API GATEWAY PROXY</span>
      </footer>

    </div>
  );
}
