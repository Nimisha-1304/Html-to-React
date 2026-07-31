import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { UrlInputBar } from './components/UrlInputBar';
import { PipelineTracker } from './components/PipelineTracker';
import { MetricsCards } from './components/MetricsCards';
import { PageQueueTable } from './components/PageQueueTable';
import { ComponentInspector } from './components/ComponentInspector';
import { LogConsole } from './components/LogConsole';
import { CodeExplorer } from './components/CodeExplorer';
import { ExportCard } from './components/ExportCard';
import { AuditReportViewer } from './components/AuditReportViewer';
import { MigrationJobConfig, MigrationJobProgress, MigrationLogMessage } from '../engine/types';

export default function App() {
  const [progress, setProgress] = useState<MigrationJobProgress>({
    jobId: '',
    status: 'idle',
    currentStage: 'discovery',
    totalPagesDiscovered: 0,
    pagesProcessed: 0,
    totalComponentsFound: 0,
    totalAssetsDownloaded: 0,
    discoveredPages: [],
    detectedComponents: [],
    convertedPages: [],
    logs: [],
  });

  const [activeTab, setActiveTab] = useState<'queue' | 'components' | 'code' | 'audit' | 'logs'>('queue');

  const startMigration = async (config: MigrationJobConfig) => {
    try {
      const res = await fetch('http://localhost:5000/api/migration/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });

      if (!res.ok) throw new Error('Failed to launch migration job');
      const data = await res.json();
      const jobId = data.jobId;
      // Subscribe to real-time Server-Sent Events (SSE) directly on port 5000
      const eventSource = new EventSource(`http://localhost:5000/api/migration/stream/${jobId}`);

      eventSource.addEventListener('progress', (e) => {
        const updatedProgress: MigrationJobProgress = JSON.parse(e.data);
        setProgress(updatedProgress);

        if (updatedProgress.status === 'completed' || updatedProgress.status === 'failed') {
          eventSource.close();
        }
      });

      eventSource.addEventListener('log', (e) => {
        const logMsg: MigrationLogMessage = JSON.parse(e.data);
        setProgress((prev) => ({
          ...prev,
          logs: [...prev.logs, logMsg],
        }));
      });

      eventSource.onerror = () => {
        eventSource.close();
      };
    } catch (err: any) {
      alert(`Error starting migration: ${err.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col font-sans">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-6 space-y-6">
        <UrlInputBar onStartMigration={startMigration} isRunning={progress.status === 'running'} />

        <PipelineTracker currentStage={progress.currentStage} status={progress.status} />

        <ExportCard progress={progress} />

        <MetricsCards progress={progress} />

        {/* Dashboard Navigation Tabs */}
        <div className="flex items-center space-x-2 border-b border-slate-800 pb-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('queue')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all shrink-0 ${
              activeTab === 'queue'
                ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Discovered Pages Queue ({progress.discoveredPages.length})
          </button>
          <button
            onClick={() => setActiveTab('components')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all shrink-0 ${
              activeTab === 'components'
                ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Detected Components ({progress.detectedComponents.length})
          </button>
          <button
            onClick={() => setActiveTab('code')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all shrink-0 ${
              activeTab === 'code'
                ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Next.js Project Explorer
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all shrink-0 ${
              activeTab === 'audit'
                ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Migration Audit Report
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all shrink-0 ${
              activeTab === 'logs'
                ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Live Logs ({progress.logs.length})
          </button>
        </div>

        {/* Tab Views */}
        {activeTab === 'queue' && <PageQueueTable pages={progress.discoveredPages} />}
        {activeTab === 'components' && <ComponentInspector components={progress.detectedComponents} />}
        {activeTab === 'code' && (
          <CodeExplorer
            jobId={progress.jobId}
            convertedPages={progress.convertedPages}
            components={progress.detectedComponents}
          />
        )}
        {activeTab === 'audit' && <AuditReportViewer progress={progress} />}
        {activeTab === 'logs' && <LogConsole logs={progress.logs} />}
      </main>

      <footer className="w-full border-t border-slate-800/80 py-4 px-6 text-center text-xs text-slate-500 font-mono">
        Website Migration Engine — Powered by Playwright, Cheerio & AST Conversion
      </footer>
    </div>
  );
}
