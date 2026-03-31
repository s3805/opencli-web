const express = require('express');
const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
const port = process.env.PORT || 3210;
const publicDir = path.join(__dirname, 'public');
const downloadsRoot = path.join(__dirname, 'downloads');

fs.mkdirSync(downloadsRoot, { recursive: true });

app.use(express.json({ limit: '1mb' }));
app.use(express.static(publicDir));
app.use('/downloads', express.static(downloadsRoot));

app.get('/api/download-files', (req, res) => {
  const targetDir = path.join(downloadsRoot, 'weixin');
  fs.mkdirSync(targetDir, { recursive: true });
  const folders = fs.readdirSync(targetDir).filter(name => {
    try {
      return fs.statSync(path.join(targetDir, name)).isDirectory();
    } catch {
      return false;
    }
  }).sort((a, b) => {
    const aTime = fs.statSync(path.join(targetDir, a)).mtimeMs;
    const bTime = fs.statSync(path.join(targetDir, b)).mtimeMs;
    return bTime - aTime;
  });

  const files = folders.map(folder => {
    const folderPath = path.join(targetDir, folder);
    const entries = fs.readdirSync(folderPath);
    const markdown = entries.find(name => name.toLowerCase().endsWith('.md')) || null;
    return {
      title: folder,
      folder,
      markdown,
      href: markdown ? `/downloads/weixin/${encodeURIComponent(folder)}/${encodeURIComponent(markdown)}` : null,
    };
  });

  res.json({ ok: true, directory: targetDir, files });
});

function runOpencli(args, timeout = 120000) {
  const opencliBin = path.join(__dirname, 'opencli', 'dist', 'main.js');
  const opencliDir = path.join(__dirname, 'opencli');
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [opencliBin, ...args], {
      timeout, maxBuffer: 10 * 1024 * 1024,
      cwd: opencliDir,
      env: { ...process.env, PATH: '/usr/bin:/bin:/usr/local/bin' }
    }, (error, stdout, stderr) => {
      if (error) {
        reject({ error, stdout, stderr });
        return;
      }
      resolve({ stdout, stderr });
    });
  });
}

app.get('/api/health', async (req, res) => {
  try {
    const { stdout } = await runOpencli(['doctor']);
    const text = stdout.trim();
    const daemon = /\[OK\]\s+Daemon/.test(text);
    const extension = /\[OK\]\s+Extension/.test(text);
    const connectivity = /\[OK\]\s+Connectivity/.test(text);
    res.json({ ok: daemon && extension && connectivity, output: text, status: { daemon, extension, connectivity } });
  } catch (result) {
    const text = ((result.stdout || '') + '\n' + (result.stderr || '')).trim();
    const daemon = /\[OK\]\s+Daemon/.test(text);
    const extension = /\[OK\]\s+Extension/.test(text);
    const connectivity = /\[OK\]\s+Connectivity/.test(text);
    res.status(200).json({ ok: false, output: text, status: { daemon, extension, connectivity } });
  }
});

app.get('/api/list', async (req, res) => {
  try {
    const { stdout } = await runOpencli(['list']);
    res.json({ ok: true, output: stdout.trim() });
  } catch (result) {
    res.status(500).json({ ok: false, output: (result.stdout || '') + '\n' + (result.stderr || '') });
  }
});

app.post('/api/run', async (req, res) => {
  const { site, command, args = [] } = req.body || {};
  if (!site || !command) {
    res.status(400).json({ ok: false, message: 'site and command are required' });
    return;
  }

  try {
    const { stdout, stderr } = await runOpencli([site, command, ...args]);
    res.json({ ok: true, stdout, stderr });
  } catch (result) {
    res.status(500).json({
      ok: false,
      stdout: result.stdout || '',
      stderr: result.stderr || '',
      message: result.error?.message || 'opencli command failed',
    });
  }
});

app.get('/api/open-download-dir', (req, res) => {
  const targetDir = path.join(downloadsRoot, 'weixin');
  execFile('open', [targetDir], (error) => {
    if (error) {
      res.status(500).json({ ok: false, message: error.message });
      return;
    }
    res.json({ ok: true, directory: targetDir });
  });
});

app.post('/api/weixin/download', async (req, res) => {
  const { url } = req.body || {};
  if (!url) {
    res.status(400).json({ ok: false, message: 'url is required' });
    return;
  }

  const targetDir = path.join(downloadsRoot, 'weixin');
  fs.mkdirSync(targetDir, { recursive: true });

  try {
    const before = new Set(fs.readdirSync(targetDir));
    const { stdout, stderr } = await runOpencli(['weixin', 'download', '--url', url, '--output', targetDir]);
    const after = fs.readdirSync(targetDir);
    const created = after.filter(name => !before.has(name));
    const combined = `${stdout || ''}\n${stderr || ''}`;
    const cleaned = combined
      .split('\n')
      .filter(line => !line.includes('Extension v') || !line.includes('CLI v'))
      .join('\n')
      .trim();

    // Check if output contains error indicators (opencli exits 0 even on download failure)
    const isFailed = /\bError\b/i.test(cleaned) || cleaned.includes('invalid URL') || cleaned.includes('下载失败');
    res.json({ ok: !isFailed, stdout: cleaned, stderr: '', directory: targetDir, files: created, allFiles: after, isFailed });
  } catch (result) {
    res.status(500).json({
      ok: false,
      stdout: result.stdout || '',
      stderr: result.stderr || '',
      message: result.error?.message || 'download failed',
    });
  }
});

app.listen(port, () => {
  console.log(`OpenCLI Web running at http://localhost:${port}`);
});
