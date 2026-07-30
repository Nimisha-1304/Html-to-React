import express, { Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { Engine } from '../src/engine/Engine.js';
import { MigrationJobConfig, MigrationJobProgress, MigrationLogMessage } from '../src/engine/types.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Store active migration jobs in memory
const activeJobs = new Map<string, { engine: Engine; progress: MigrationJobProgress }>();
// SSE clients connected to live job updates
const sseClients = new Map<string, Response[]>();

// Route: Get current status or create new migration job
app.post('/api/migration/start', async (req: Request, res: Response) => {
  const config: MigrationJobConfig = req.body;
  if (!config.targetUrl) {
    return res.status(400).json({ error: 'Target URL is required.' });
  }

  const jobId = `job_${Date.now()}`;
  const engine = new Engine(jobId, config);

  const initialProgress = engine.getProgress();
  activeJobs.set(jobId, { engine, progress: initialProgress });
  sseClients.set(jobId, []);

  engine.setCallbacks(
    (progress) => {
      activeJobs.set(jobId, { engine, progress });
      // Broadcast SSE update
      const clients = sseClients.get(jobId) || [];
      clients.forEach(client => {
        client.write(`event: progress\ndata: ${JSON.stringify(progress)}\n\n`);
      });
    },
    (logMsg) => {
      const clients = sseClients.get(jobId) || [];
      clients.forEach(client => {
        client.write(`event: log\ndata: ${JSON.stringify(logMsg)}\n\n`);
      });
    }
  );

  // Start migration asynchronously
  engine.start(config).catch(err => {
    console.error(`Migration job ${jobId} failed:`, err);
  });

  return res.json({ jobId, message: 'Migration job started successfully.', progress: initialProgress });
});

// Route: Stream real-time logs and progress via SSE
app.get('/api/migration/stream/:jobId', (req: Request, res: Response): void => {
  const jobId = String(req.params.jobId);
  const job = activeJobs.get(jobId);

  if (!job) {
    res.status(404).json({ error: 'Job not found.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  // Send current state immediately
  res.write(`event: progress\ndata: ${JSON.stringify(job.engine.getProgress())}\n\n`);

  const clients = sseClients.get(jobId) || [];
  clients.push(res);
  sseClients.set(jobId, clients);

  req.on('close', () => {
    const updated = (sseClients.get(jobId) || []).filter(c => c !== res);
    sseClients.set(jobId, updated);
  });
});

// Route: Get job details
app.get('/api/migration/job/:jobId', (req: Request, res: Response) => {
  const jobId = String(req.params.jobId);
  const job = activeJobs.get(jobId);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  return res.json(job.engine.getProgress());
});

// Route: Get generated code file content
app.get('/api/migration/file/:jobId', (req: Request, res: Response) => {
  const jobId = String(req.params.jobId);
  const filePath = req.query.path as string;
  const job = activeJobs.get(jobId);

  if (!job || !filePath) return res.status(400).json({ error: 'Invalid parameters' });

  const content = job.engine.getGeneratedFileContent(filePath);
  if (content === null) return res.status(404).json({ error: 'File not found' });

  return res.json({ relativePath: filePath, content });
});

// Route: Download generated ZIP project
app.get('/api/migration/download/:jobId', (req: Request, res: Response) => {
  const jobId = String(req.params.jobId);
  const job = activeJobs.get(jobId);

  if (!job || !job.progress.outputZipPath) {
    return res.status(404).json({ error: 'Project zip archive not found or not ready yet.' });
  }

  const zipPath = job.progress.outputZipPath;
  if (!fs.existsSync(zipPath)) {
    return res.status(404).json({ error: 'ZIP file missing on server disk.' });
  }

  const fileName = path.basename(zipPath);
  return res.download(zipPath, fileName);
});

// Serve frontend build in production if available
const distPath = path.join(process.cwd(), 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (_, res) => res.sendFile(path.join(distPath, 'index.html')));
}

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(` Website Migration Engine API listening on port ${PORT} `);
  console.log(`=======================================================`);
});
