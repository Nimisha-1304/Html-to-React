import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import { EnginePlugin, EnginePluginContext } from '../types.js';

export const ExportPlugin: EnginePlugin = {
  name: 'ExportPlugin',
  version: '1.0.0',
  description: 'Writes generated Next.js codebase to disk and archives into downloadable .zip file.',
  execute: async (context: EnginePluginContext) => {
    const { jobConfig, log, updateProgress, generatedFiles } = context;

    log('info', 'export', `Exporting project to disk and archiving as ZIP.`);

    const outputBaseDir = path.resolve(process.cwd(), 'output');
    if (!fs.existsSync(outputBaseDir)) {
      fs.mkdirSync(outputBaseDir, { recursive: true });
    }

    const safeProjectName = jobConfig.outputProjectName.replace(/[^a-zA-Z0-9_-]/g, '_');
    const projectDir = path.join(outputBaseDir, safeProjectName);
    const zipPath = path.join(outputBaseDir, `${safeProjectName}.zip`);

    if (fs.existsSync(projectDir)) {
      fs.rmSync(projectDir, { recursive: true, force: true });
    }
    fs.mkdirSync(projectDir, { recursive: true });

    const zip = new JSZip();

    for (const file of generatedFiles) {
      const fullPath = path.join(projectDir, file.relativePath);
      const dirName = path.dirname(fullPath);

      if (!fs.existsSync(dirName)) {
        fs.mkdirSync(dirName, { recursive: true });
      }

      fs.writeFileSync(fullPath, file.content, 'utf-8');
      zip.file(file.relativePath, file.content);
    }

    // Generate ZIP archive file
    const zipContent = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    fs.writeFileSync(zipPath, zipContent);

    updateProgress({
      currentStage: 'finished',
      status: 'completed',
      outputZipPath: zipPath,
      outputDir: projectDir,
    });

    log('success', 'export', `Migration complete! Next.js project created at ${projectDir} and packaged into ${zipPath}`);
  },
};
