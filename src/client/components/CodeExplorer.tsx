import React, { useState } from 'react';
import { Folder, FileCode, Copy, Check, ChevronRight, ChevronDown } from 'lucide-react';
import { GeneratedProjectFile } from '../../engine/types';

interface Props {
  jobId: string;
  convertedPages: any[];
  components: any[];
}

export const CodeExplorer: React.FC<Props> = ({ jobId, convertedPages, components }) => {
  const [selectedFile, setSelectedFile] = useState<string>('app/page.tsx');
  const [fileContent, setFileContent] = useState<string>('// Select a generated file to preview code');
  const [copied, setCopied] = useState(false);

  // Layered project tree structure
  const fileTree = [
    {
      folder: 'app',
      files: [
        'app/layout.tsx',
        'app/page.tsx',
        'app/globals.css',
        ...convertedPages
          .filter((p) => p.routePath !== '/')
          .map((p) => `app/${p.routePath}/page.tsx`),
      ],
    },
    {
      folder: 'components/layout',
      files: components
        .filter(c => ['Navbar', 'Footer', 'Sidebar', 'Drawer'].includes(c.category))
        .map((c) => `components/layout/${c.name}.tsx`),
    },
    {
      folder: 'components/sections',
      files: components
        .filter(c => !['Navbar', 'Footer', 'Sidebar', 'Drawer', 'Cards', 'Buttons', 'Forms', 'Tables', 'Modal'].includes(c.category))
        .map((c) => `components/sections/${c.name}.tsx`),
    },
    {
      folder: 'components/ui',
      files: components
        .filter(c => ['Cards', 'Buttons', 'Forms', 'Tables', 'Modal'].includes(c.category))
        .map((c) => `components/ui/${c.name}.tsx`),
    },
    {
      folder: 'lib & types',
      files: ['lib/constants.ts', 'types/index.ts', 'MIGRATION_AUDIT.md'],
    },
    {
      folder: 'config',
      files: ['package.json', 'tsconfig.json', 'tailwind.config.js', 'postcss.config.js', 'next.config.js', 'README.md'],
    },
  ];

  const fetchFile = async (path: string) => {
    setSelectedFile(path);
    if (!jobId) {
      setFileContent(`// Migration engine ready. Click "Start Migration Engine" above to view generated files for ${path}`);
      return;
    }
    try {
      const res = await fetch(`http://localhost:5000/api/migration/file/${jobId}?path=${encodeURIComponent(path)}`);
      if (res.ok) {
        const data = await res.json();
        setFileContent(data.content);
      } else {
        setFileContent(`// Error loading file content for ${path}`);
      }
    } catch {
      setFileContent(`// Unable to fetch file content for ${path}`);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(fileContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="glass-panel rounded-2xl p-5 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            Generated Next.js Project Explorer
            <span className="px-2 py-0.5 text-xs bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full font-mono">
              App Router
            </span>
          </h3>
          <p className="text-xs text-slate-400">Inspect converted TSX components, routes, and config files</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-950 rounded-xl border border-slate-800 p-3 min-h-[350px]">
        {/* Sidebar File Tree */}
        <div className="md:col-span-1 border-r border-slate-800 pr-3 space-y-3 font-mono text-xs">
          {fileTree.map((section) => (
            <div key={section.folder} className="space-y-1">
              <div className="flex items-center space-x-1.5 text-slate-400 font-bold px-2 py-1">
                <Folder className="w-3.5 h-3.5 text-indigo-400" />
                <span>{section.folder}/</span>
              </div>
              <div className="pl-4 space-y-0.5">
                {section.files.map((file) => (
                  <button
                    key={file}
                    onClick={() => fetchFile(file)}
                    className={`w-full text-left px-2 py-1 rounded flex items-center space-x-1.5 transition-colors ${
                      selectedFile === file
                        ? 'bg-indigo-600/30 text-indigo-300 font-semibold'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                    }`}
                  >
                    <FileCode className="w-3 h-3 text-slate-500 shrink-0" />
                    <span className="truncate">{file.split('/').pop()}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Code Content Viewer */}
        <div className="md:col-span-3 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
            <span className="text-xs font-mono text-slate-300 font-bold">{selectedFile}</span>
            <button
              onClick={handleCopy}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs flex items-center space-x-1 font-mono"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <pre className="p-4 bg-slate-900/90 rounded-lg font-mono text-xs text-slate-200 overflow-x-auto max-h-[380px] flex-1">
            <code>{fileContent}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
