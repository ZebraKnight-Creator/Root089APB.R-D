import React, { useState } from 'react';
import { Shield, Users, RefreshCw, Layers, CheckCircle, Database } from 'lucide-react';
import { RootExtractorEngine, ExtractedPayload } from '../lib/extractorCore';

export function ExtractorConsole() {
  const [engine] = useState(() => new RootExtractorEngine());
  const [ingestVolume, setIngestVolume] = useState<number>(1000);
  const [selectedSource, setSelectedSource] = useState<'Search' | 'Ads' | 'Cloud' | 'Legacy'>('Search');
  const [logs, setLogs] = useState<any[]>([
    {
      id: 1,
      source: 'Search',
      rawVolume: 1250,
      normalized: 1437.5,
      allocations: { builderShare: 1221.875, systemMaintenance: 143.75, founderRoyalty: 71.875 },
      shield: 'SHIELD-ENGAGED-BADENHORST-1717025812345'
    },
    {
      id: 2,
      source: 'Cloud',
      rawVolume: 420,
      normalized: 483,
      allocations: { builderShare: 410.55, systemMaintenance: 48.3, founderRoyalty: 24.15 },
      shield: 'SHIELD-ENGAGED-BADENHORST-1717025899999'
    }
  ]);

  const handleSimulateExtraction = () => {
    const payload: ExtractedPayload = {
      siloSource: selectedSource,
      rawVolume: ingestVolume,
      metadataCleaned: true,
      contributionUnits: ingestVolume
    };

    const result = engine.executeSiloExtraction(payload);
    
    const newLog = {
      id: Date.now(),
      source: selectedSource,
      rawVolume: ingestVolume,
      normalized: result.unitsNormalized,
      allocations: result.allocations,
      shield: result.jargonShieldWatermark
    };

    setLogs((prev) => [newLog, ...prev]);
  };

  const totalRaw = logs.reduce((sum, item) => sum + item.rawVolume, 0);
  const totalBuilder = logs.reduce((sum, item) => sum + item.allocations.builderShare, 0);
  const totalMaint = logs.reduce((sum, item) => sum + item.allocations.systemMaintenance, 0);
  const totalRoyalty = logs.reduce((sum, item) => sum + item.allocations.founderRoyalty, 0);

  return (
    <div className="w-full max-w-5xl mx-auto p-6 bg-[#090b0e] text-gray-100 font-sans rounded-2xl border border-white/5 shadow-2xl" id="extractor-console">
      {/* Topology Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-white/10 pb-5 mb-6 text-left">
        <div>
          <div className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full mb-2">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
            Phase I-IV Extractor Status: Fused
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white font-mono flex items-center gap-2">
            <Layers className="w-5 h-5 text-purple-500 animate-spin" style={{ animationDuration: '3s' }} />
            SYSTEM_CONTROL_CENTER // Root Layer
          </h2>
        </div>
        <div className="mt-4 md:mt-0 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs font-mono">
          <span className="text-zinc-400">Lineage Alpha:</span> <span className="text-white font-semibold">Badenhorst // Sipho</span>
        </div>
      </div>

      {/* Grid status cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 text-left">
        <div className="bg-white/5 border border-white/5 rounded-xl p-5 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full transform translate-x-8 -translate-y-8 pointer-events-none" />
          <p className="text-[10px] font-mono uppercase text-zinc-400 tracking-wider mb-1">Root Authority Anchor</p>
          <h3 className="text-base font-bold text-white tracking-tight">Andries Petrus Badenhorst</h3>
          <p className="text-xs font-mono text-purple-400 mt-2 flex items-center gap-1.5">
            <CheckCircle className="w-3.5 h-3.5" />
            Sovereign Hash: Root089APB
          </p>
        </div>

        <div className="bg-white/5 border border-white/5 rounded-xl p-5 shadow-xl">
          <p className="text-[10px] font-mono uppercase text-zinc-400 tracking-wider mb-1">Key Node Connector</p>
          <h3 className="text-base font-bold text-white tracking-tight">Sipho Network Link</h3>
          <p className="text-xs font-mono text-cyan-400 mt-2 flex items-center gap-1.5">
            <span className="inline-block w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping"></span>
            Lineage Status: Active Syncing
          </p>
        </div>

        <div className="bg-white/5 border border-emerald-500/20 rounded-xl p-5 shadow-xl bg-gradient-to-br from-white/5 to-emerald-950/10">
          <p className="text-[10px] font-mono uppercase text-zinc-400 tracking-wider mb-1 font-semibold text-emerald-400">Safety Override Protection</p>
          <h3 className="text-base font-bold text-emerald-400 tracking-tight flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-emerald-400" />
            Jargon Shield Enabled
          </h3>
          <p className="text-[10px] font-mono text-zinc-400 mt-2">
            Corporate extraction models blocked.
          </p>
        </div>
      </div>

      {/* Interactive simulation controls */}
      <div className="bg-zinc-950/40 border border-white/5 rounded-xl p-5 mb-8 text-left">
        <h4 className="text-xs font-mono uppercase tracking-wider font-bold text-purple-400 mb-4 flex items-center gap-1.5">
          <Database className="w-4 h-4" /> INGESTION PIPELINE EMULATOR
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-2">
          {/* Silo Selection */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-mono tracking-wide text-zinc-400">TARGET SILO SOURCE</label>
            <select
              value={selectedSource}
              onChange={(e: any) => setSelectedSource(e.target.value)}
              className="bg-zinc-900 border border-white/10 text-zinc-200 text-xs p-2.5 rounded-lg outline-none focus:border-purple-500 transition-all"
            >
              <option value="Search">Search Silo</option>
              <option value="Ads">Ads Silo</option>
              <option value="Cloud">Cloud Silo</option>
              <option value="Legacy">Legacy Silo</option>
            </select>
          </div>

          {/* Volume Tracker */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-mono tracking-wide text-zinc-400">INGEST VOLUME (CU)</label>
            <input
              type="number"
              value={ingestVolume}
              onChange={(e) => setIngestVolume(Math.max(10, Number(e.target.value)))}
              className="bg-zinc-900 border border-white/10 text-white text-xs p-2.5 rounded-lg outline-none focus:border-purple-500 transition-all font-mono"
            />
          </div>

          {/* Trigger button */}
          <div className="flex items-end">
            <button
              onClick={handleSimulateExtraction}
              className="w-full bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs uppercase font-bold tracking-wider py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 shadow-lg shadow-purple-600/10 active:scale-[0.98]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Ingest & Normalize
            </button>
          </div>
        </div>
      </div>

      {/* Physics split table */}
      <div className="bg-white/5 border border-white/5 rounded-xl shadow-2xl overflow-hidden text-left">
        <div className="bg-white/5 px-5 py-4 border-b border-white/10 flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-xs font-mono uppercase tracking-wider font-bold text-white">Extracted Contribution Unit Physics</h3>
          <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 px-2.5 py-0.5 rounded border border-emerald-500/20">Protocol 85 / 10 / 5</span>
        </div>
        
        <div className="p-5 overflow-x-auto">
          <table className="w-full text-left text-xs font-mono min-w-[600px]">
            <thead>
              <tr className="text-zinc-400 border-b border-white/10">
                <th className="pb-3 font-medium">Silo Source Target</th>
                <th className="pb-3 font-medium text-right">Raw Ingest Volume</th>
                <th className="pb-3 font-medium text-right">85% Creator Share</th>
                <th className="pb-3 font-medium text-right">10% Maintenance</th>
                <th className="pb-3 font-medium text-right">5% Blueprint Root</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-zinc-300">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-3 font-semibold text-white flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0"></span>
                    {log.source} Silo
                  </td>
                  <td className="py-3 text-right">{log.rawVolume.toFixed(2)} CU</td>
                  <td className="py-3 text-right text-emerald-400 font-semibold">{log.allocations.builderShare.toFixed(2)} CU</td>
                  <td className="py-3 text-right text-zinc-400">{log.allocations.systemMaintenance.toFixed(2)} CU</td>
                  <td className="py-3 text-right text-cyan-400">{log.allocations.founderRoyalty.toFixed(2)} CU</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-zinc-500">
                    No active contribution transmissions registered in current compile context. Use Pipeline Emulator.
                  </td>
                </tr>
              )}
            </tbody>
            {logs.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-white/10 font-bold bg-white/5">
                  <td className="py-3 px-2 text-white uppercase">Ledger Totals</td>
                  <td className="py-3 text-right text-white font-mono">{totalRaw.toFixed(2)} CU</td>
                  <td className="py-3 text-right text-emerald-400 font-mono">{totalBuilder.toFixed(2)} CU</td>
                  <td className="py-3 text-right text-zinc-400 font-mono">{totalMaint.toFixed(2)} CU</td>
                  <td className="py-3 text-right text-cyan-400 font-mono">{totalRoyalty.toFixed(2)} CU</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        
        <div className="bg-white/[0.02] border-t border-white/5 px-5 py-3 text-center text-[10px] font-mono text-zinc-500 select-all">
          Watermark Hash: SHIELD-ENGAGED-BADENHORST-SYSTEM-ACTIVE
        </div>
      </div>
    </div>
  );
}
