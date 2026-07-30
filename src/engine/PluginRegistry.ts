import { EnginePlugin, EnginePluginContext } from './types.js';

export class PluginRegistry {
  private plugins: EnginePlugin[] = [];

  public registerPlugin(plugin: EnginePlugin): void {
    const exists = this.plugins.find(p => p.name === plugin.name);
    if (exists) {
      console.warn(`Plugin ${plugin.name} is already registered. Overwriting.`);
      this.plugins = this.plugins.filter(p => p.name !== plugin.name);
    }
    this.plugins.push(plugin);
  }

  public getPlugins(): EnginePlugin[] {
    return [...this.plugins];
  }

  public async runPipeline(context: EnginePluginContext): Promise<void> {
    context.log('info', 'discovery', `Starting Plugin Pipeline with ${this.plugins.length} active plugins.`);
    
    for (const plugin of this.plugins) {
      context.log('info', 'discovery', `Running plugin: ${plugin.name} (v${plugin.version})`);
      try {
        await plugin.execute(context);
        context.log('success', 'discovery', `Completed plugin: ${plugin.name}`);
      } catch (err: any) {
        context.log('error', 'discovery', `Error in plugin ${plugin.name}: ${err.message}`, { stack: err.stack });
        throw err;
      }
    }
  }
}
