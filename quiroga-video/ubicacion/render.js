// node render.js preview <outdir> f1 f2 ...   |   node render.js segment <out.mkv> <from> <to>
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
(async () => {
  const [mode, outp, ...rest] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--force-color-profile=srgb', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.addInitScript(`window.__META=${fs.readFileSync(path.resolve(__dirname, '../build/ubic/meta.json'), 'utf8')}`);
  page.on('pageerror', e => { console.error('PAGE ERROR', e); process.exit(1); });
  await page.goto('file://' + path.resolve(__dirname, 'video.html')); await page.evaluate(() => window.ready);
  const clip = { x: 0, y: 0, width: 1080, height: 1920 };
  if (mode === 'preview') { fs.mkdirSync(outp, { recursive: true });
    for (const f of rest.map(Number)) { await page.evaluate(f => renderFrame(f), f); await page.screenshot({ path: path.join(outp, `f_${String(f).padStart(4, '0')}.png`), clip }); } }
  else { const from = +rest[0], to = Math.min(+rest[1], await page.evaluate(() => NFRAMES));
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-', '-c:v', 'libx264rgb', '-qp', '0', '-preset', 'ultrafast', outp], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = from; f < to; f++) { await page.evaluate(f => renderFrame(f), f); const buf = await page.screenshot({ type: 'png', clip }); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
  await browser.close();
})();
