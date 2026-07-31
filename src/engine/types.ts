export interface DiscoveredPage {
  url: string;
  path: string;
  title: string;
  depth: number;
  status: 'queued' | 'crawling' | 'rendering' | 'analyzing' | 'completed' | 'failed';
  discoveredVia: 'seed' | 'sitemap' | 'robots' | 'navigation' | 'footer' | 'internal_link';
  extractedLinksCount: number;
  assetsCount: number;
  componentsDetected: string[];
  error?: string;
}

export interface ScrapedAsset {
  originalUrl: string;
  localPath: string;
  type: 'image' | 'svg' | 'font' | 'css' | 'js';
  mimeType?: string;
  sizeBytes?: number;
}

export interface RenderedPageData {
  url: string;
  path: string;
  html: string;
  cleanBodyHtml?: string;
  title: string;
  metaDescription?: string;
  styles: string[];
  assets: ScrapedAsset[];
  internalLinks: string[];
}

export type ComponentCategory =
  | 'Navbar'
  | 'Footer'
  | 'Sidebar'
  | 'Cards'
  | 'Buttons'
  | 'Hero'
  | 'Pricing'
  | 'FAQ'
  | 'Forms'
  | 'Gallery'
  | 'Tables'
  | 'Testimonials'
  | 'Breadcrumbs'
  | 'Pagination'
  | 'Search'
  | 'Modal'
  | 'Drawer'
  | 'GenericSection';

export interface DetectedComponent {
  id: string;
  name: string;
  category: ComponentCategory;
  rawHtml: string;
  jsxCode: string;
  tailwindClasses?: string;
  structuralHash: string;
  instancesCount: number;
  propsSchema: Record<string, 'string' | 'boolean' | 'array' | 'object'>;
  foundInPages: string[];
}

export interface ConvertedPage {
  url: string;
  path: string;
  routePath: string; // e.g. /about or /pricing
  title: string;
  pageJsxCode: string;
  usedComponents: string[]; // names of detected components used in this page
}

export interface GeneratedProjectFile {
  relativePath: string;
  content: string;
  isBinary?: boolean;
}

export interface MigrationJobConfig {
  targetUrl: string;
  maxPages: number;
  maxDepth: number;
  downloadImages: boolean;
  downloadFonts: boolean;
  downloadSvgs: boolean;
  usePlaywright: boolean;
  generateTailwind: boolean;
  outputProjectName: string;
}

export interface MigrationLogMessage {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'success';
  stage: 'discovery' | 'renderer' | 'normalizer' | 'component_detection' | 'tailwind' | 'project_gen' | 'export';
  message: string;
  details?: Record<string, any>;
}

export interface MigrationJobProgress {
  jobId: string;
  status: 'idle' | 'running' | 'completed' | 'failed' | 'paused';
  currentStage: 'discovery' | 'rendering' | 'normalizing' | 'detecting_components' | 'converting_tailwind' | 'generating_project' | 'exporting' | 'finished';
  totalPagesDiscovered: number;
  pagesProcessed: number;
  totalComponentsFound: number;
  totalAssetsDownloaded: number;
  discoveredPages: DiscoveredPage[];
  detectedComponents: DetectedComponent[];
  convertedPages: ConvertedPage[];
  logs: MigrationLogMessage[];
  startTime?: number;
  endTime?: number;
  outputZipPath?: string;
  outputDir?: string;
  auditReport?: string;
  auditScores?: {
    uiLayout: number;
    textContent: number;
    componentConversion: number;
    assets: number;
    functionality: number;
    overall: number;
  };
}

// Plugin Architecture Interface
export interface EnginePluginContext {
  jobConfig: MigrationJobConfig;
  log: (level: MigrationLogMessage['level'], stage: MigrationLogMessage['stage'], message: string, details?: any) => void;
  updateProgress: (partial: Partial<MigrationJobProgress>) => void;
  discoveredPagesMap: Map<string, DiscoveredPage>;
  renderedPagesMap: Map<string, RenderedPageData>;
  detectedComponentsMap: Map<string, DetectedComponent>;
  convertedPagesMap: Map<string, ConvertedPage>;
  generatedFiles: GeneratedProjectFile[];
}

export interface EnginePlugin {
  name: string;
  version: string;
  description: string;
  execute: (context: EnginePluginContext) => Promise<void>;
}
