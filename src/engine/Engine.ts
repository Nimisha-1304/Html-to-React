import {
  MigrationJobConfig,
  MigrationJobProgress,
  MigrationLogMessage,
  DiscoveredPage,
  RenderedPageData,
  DetectedComponent,
  ConvertedPage,
  GeneratedProjectFile,
  EnginePluginContext,
} from './types.js';
import { PluginRegistry } from './PluginRegistry.js';
import { CrawlerPlugin } from './plugins/CrawlerPlugin.js';
import { RendererPlugin } from './plugins/RendererPlugin.js';
import { HTMLNormalizerPlugin } from './plugins/HTMLNormalizerPlugin.js';
import { ComponentDetectorPlugin } from './plugins/ComponentDetectorPlugin.js';
import { TailwindConverterPlugin } from './plugins/TailwindConverterPlugin.js';
import { ProjectGeneratorPlugin } from './plugins/ProjectGeneratorPlugin.js';
import { ExportPlugin } from './plugins/ExportPlugin.js';

export class Engine {
  private registry: PluginRegistry;
  private progress: MigrationJobProgress;
  private onProgressCallback?: (progress: MigrationJobProgress) => void;
  private onLogCallback?: (log: MigrationLogMessage) => void;

  private discoveredPagesMap = new Map<string, DiscoveredPage>();
  private renderedPagesMap = new Map<string, RenderedPageData>();
  private detectedComponentsMap = new Map<string, DetectedComponent>();
  private convertedPagesMap = new Map<string, ConvertedPage>();
  private generatedFiles: GeneratedProjectFile[] = [];

  constructor(jobId: string, config: MigrationJobConfig) {
    this.registry = new PluginRegistry();
    
    // Register default core plugins
    this.registry.registerPlugin(CrawlerPlugin);
    this.registry.registerPlugin(RendererPlugin);
    this.registry.registerPlugin(HTMLNormalizerPlugin);
    this.registry.registerPlugin(ComponentDetectorPlugin);
    this.registry.registerPlugin(TailwindConverterPlugin);
    this.registry.registerPlugin(ProjectGeneratorPlugin);
    this.registry.registerPlugin(ExportPlugin);

    this.progress = {
      jobId,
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
    };
  }

  public setCallbacks(
    onProgress: (progress: MigrationJobProgress) => void,
    onLog: (log: MigrationLogMessage) => void
  ) {
    this.onProgressCallback = onProgress;
    this.onLogCallback = onLog;
  }

  public getProgress(): MigrationJobProgress {
    return { ...this.progress };
  }

  public getGeneratedFileContent(relativePath: string): string | null {
    const f = this.generatedFiles.find(file => file.relativePath === relativePath);
    return f ? f.content : null;
  }

  public async start(config: MigrationJobConfig): Promise<MigrationJobProgress> {
    this.progress.status = 'running';
    this.progress.startTime = Date.now();
    this.emitProgress({});

    const context: EnginePluginContext = {
      jobConfig: config,
      log: (level, stage, message, details) => {
        const logMsg: MigrationLogMessage = {
          id: Math.random().toString(36).substring(2, 9),
          timestamp: new Date().toLocaleTimeString(),
          level,
          stage,
          message,
          details,
        };
        this.progress.logs.push(logMsg);
        if (this.onLogCallback) this.onLogCallback(logMsg);
      },
      updateProgress: (partial) => {
        this.emitProgress(partial);
      },
      discoveredPagesMap: this.discoveredPagesMap,
      renderedPagesMap: this.renderedPagesMap,
      detectedComponentsMap: this.detectedComponentsMap,
      convertedPagesMap: this.convertedPagesMap,
      generatedFiles: this.generatedFiles,
    };

    try {
      await this.registry.runPipeline(context);
      this.progress.status = 'completed';
      this.progress.endTime = Date.now();
      this.emitProgress({});
    } catch (err: any) {
      this.progress.status = 'failed';
      this.progress.endTime = Date.now();
      context.log('error', 'export', `Migration engine failed: ${err.message}`);
      this.emitProgress({});
    }

    return this.getProgress();
  }

  private emitProgress(partial: Partial<MigrationJobProgress>) {
    Object.assign(this.progress, partial);
    if (this.onProgressCallback) {
      this.onProgressCallback({ ...this.progress });
    }
  }
}
