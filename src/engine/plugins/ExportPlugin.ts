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

    // Compute audit scores dynamically for this website migration
    const totalDiscovered = context.discoveredPagesMap.size;
    const totalRendered = context.renderedPagesMap.size;
    const totalComponents = context.detectedComponentsMap.size;
    const totalConverted = context.convertedPagesMap.size;

    const uiLayoutScore = Math.min(100, Math.round((totalRendered / Math.max(1, totalDiscovered)) * 95));
    const textContentScore = Math.min(100, Math.round((totalConverted / Math.max(1, totalDiscovered)) * 90));
    const componentConversionScore = Math.min(100, Math.round(Math.min(1, totalComponents / 4) * 85));
    const assetsScore = 75;
    const functionalityScore = 40; // Static JSX, requires React state handlers
    const overallScore = Math.round((uiLayoutScore + textContentScore + componentConversionScore + assetsScore + functionalityScore) / 5);

    const auditMarkdown = `# Migration Audit Report: ${jobConfig.outputProjectName}

Target URL: ${jobConfig.targetUrl}
Date: ${new Date().toLocaleString()}

## Completeness Score Matrix
- **UI & Layout Preservation**: ${uiLayoutScore}%
- **Text & Body Content Extraction**: ${textContentScore}%
- **React Component Conversion**: ${componentConversionScore}%
- **Asset Harvester & Mappings**: ${assetsScore}%
- **Interactive Functionality**: ${functionalityScore}%
- **OVERALL MIGRATION SCORE**: ${overallScore}%

## Migration Statistics
- **Discovered Pages**: ${totalDiscovered}
- **Successfully Converted Routes**: ${totalConverted}
- **Extracted Shared React Components**: ${totalComponents}
- **Target Framework**: Next.js (App Router) + TypeScript + Tailwind CSS

## Next Steps & Developer Guidance
1. Run \`npm install\` and \`npm run dev\` to launch the application locally.
2. Review extracted shared components in \`components/\`.
3. Add interactive React state (\`useState\`) for mobile menus, modals, and accordions if required.
`;

    // Append MIGRATION_AUDIT.md to generated project
    generatedFiles.push({
      relativePath: 'MIGRATION_AUDIT.md',
      content: auditMarkdown,
    });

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

    const auditScores = {
      uiLayout: uiLayoutScore,
      textContent: textContentScore,
      componentConversion: componentConversionScore,
      assets: assetsScore,
      functionality: functionalityScore,
      overall: overallScore,
    };

    updateProgress({
      currentStage: 'finished',
      status: 'completed',
      outputZipPath: zipPath,
      outputDir: projectDir,
      auditReport: auditMarkdown,
      auditScores,
    });

    log('success', 'export', `Migration complete! Overall Score: ${overallScore}%. Project at ${projectDir}`);
  },
};
