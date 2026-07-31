import React, { useState } from 'react';
import { Globe, Play, Settings2, Shield, Layers, FileCode } from 'lucide-react';
import { MigrationJobConfig } from '../../engine/types';

interface Props {
  onStartMigration: (config: MigrationJobConfig) => void;
  isRunning: boolean;
}

export const UrlInputBar: React.FC<Props> = ({ onStartMigration, isRunning }) => {
  const [targetUrl, setTargetUrl] = useState('https://stripe.com');
  const [maxPages, setMaxPages] = useState(25);
  const [maxDepth, setMaxDepth] = useState(3);
  const [usePlaywright, setUsePlaywright] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [projectName, setProjectName] = useState('migrated-website');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUrl.trim()) return;

    let formattedUrl = targetUrl.trim();
    if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
      formattedUrl = 'https://' + formattedUrl;
    }

    onStartMigration({
      targetUrl: formattedUrl,
      maxPages,
      maxDepth,
      downloadImages: true,
      downloadFonts: true,
      downloadSvgs: true,
      usePlaywright,
      generateTailwind: true,
      outputProjectName: projectName || 'migrated-website',
    });
  };

  return (
    <div className="glass-panel rounded-2xl p-6 glow-border">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
              <Globe className="w-5 h-5" />
            </div>
            <input
              type="text"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="Paste website URL (e.g. https://example.com)"
              disabled={isRunning}
              className="w-full pl-11 pr-4 py-3.5 bg-slate-900/90 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono text-sm transition-all"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="px-4 py-3.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 flex items-center justify-center space-x-2 text-sm font-medium transition-all"
          >
            <Settings2 className="w-4 h-4 text-indigo-400" />
            <span>Options</span>
          </button>

          <button
            type="submit"
            disabled={isRunning || !targetUrl.trim()}
            className={`px-8 py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center space-x-2 transition-all shadow-lg ${
              isRunning
                ? 'bg-indigo-600/50 text-indigo-200 cursor-not-allowed'
                : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-indigo-600/25 active:scale-[0.98]'
            }`}
          >
            <Play className={`w-4 h-4 ${isRunning ? 'animate-spin' : 'fill-white'}`} />
            <span>{isRunning ? 'Migrating...' : 'Start Migration Engine'}</span>
          </button>
        </div>

        {showAdvanced && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-3 border-t border-slate-800/80 text-xs">
            <div>
              <label className="block text-slate-400 mb-1.5 font-medium">Max Pages Queue</label>
              <div className="flex items-center space-x-3">
                <input
                  type="range"
                  min={1}
                  max={140}
                  value={maxPages}
                  onChange={(e) => setMaxPages(Number(e.target.value))}
                  disabled={isRunning}
                  className="w-full accent-indigo-500 bg-slate-800 rounded-lg cursor-pointer"
                />
                <span className="font-mono text-indigo-400 font-bold bg-slate-900 px-2.5 py-1 rounded border border-slate-800 min-w-[50px] text-center">
                  {maxPages}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1.5 font-medium">Crawl Depth</label>
              <select
                value={maxDepth}
                onChange={(e) => setMaxDepth(Number(e.target.value))}
                disabled={isRunning}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
              >
                <option value={1}>1 (Homepage only)</option>
                <option value={2}>2 (Direct internal links)</option>
                <option value={3}>3 (Deep menu & section crawl)</option>
                <option value={5}>5 (Full site crawl up to 140+ pages)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1.5 font-medium">Project Name</label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                disabled={isRunning}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
              />
            </div>

            <div className="flex items-center justify-between pt-5">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={usePlaywright}
                  onChange={(e) => setUsePlaywright(e.target.checked)}
                  disabled={isRunning}
                  className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 accent-indigo-500"
                />
                <span className="text-slate-300 font-medium">Playwright Engine</span>
              </label>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};
