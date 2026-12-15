// Drives an installed Chrome over its own protocol, without any package: start, open a page, run code in it, stop.
// CHROME names another browser of that family, for example Chromium or Edge.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const MAC = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CHROME = process.env.CHROME ?? (process.platform === 'darwin' ? MAC : 'google-chrome');
const TIMEOUT_MS = 20_000;

function connect(address) {
  const socket = new WebSocket(address);
  const waiting = new Map();
  let lastId = 0;
  socket.addEventListener('message', ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    const { resolve, reject } = waiting.get(id) ?? {};
    waiting.delete(id);
    if (error) reject?.(new Error(error.message));
    else resolve?.(result);
  });
  const send = (method, params = {}, sessionId = undefined) => new Promise((resolve, reject) => {
    lastId += 1;
    waiting.set(lastId, { resolve, reject });
    setTimeout(() => reject(new Error(`${method} took too long`)), TIMEOUT_MS).unref();
    socket.send(JSON.stringify({ id: lastId, method, params, sessionId }));
  });
  return new Promise((resolve) => { socket.addEventListener('open', () => resolve(send)); });
}

export async function startChrome() {
  const folder = mkdtempSync(path.join(tmpdir(), 'chrome-'));
  const own = ['--remote-debugging-port=0', `--user-data-dir=${folder}`];
  const flags = ['--headless=new', '--mute-audio', '--no-first-run', ...own];
  const browser = spawn(CHROME, flags, { stdio: ['ignore', 'ignore', 'pipe'] });
  const address = await new Promise((resolve, reject) => {
    setTimeout(() => reject(new Error('Chrome did not start')), TIMEOUT_MS).unref();
    browser.on('error', reject);
    browser.stderr.on('data', (data) => {
      const match = /ws:\/\/\S+/.exec(String(data));
      if (match) resolve(match[0]);
    });
  });
  const send = await connect(address);

  return {
    /** Opens an address in a window of this size. `run` runs code in the page. */
    async open(url, { width, height }) {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      const inPage = (method, params) => send(method, params, sessionId);
      await inPage('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      const features = [{ name: 'prefers-reduced-motion', value: 'reduce' }]; // every change is there at once
      await inPage('Emulation.setEmulatedMedia', { features });
      await inPage('Page.navigate', { url });
      const run = async (code, ...values) => {
        const expression = `(${code})(...${JSON.stringify(values)})`;
        const options = { expression, awaitPromise: true, returnByValue: true };
        const { result, exceptionDetails } = await inPage('Runtime.evaluate', options);
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
        return result.value;
      };
      return { run, close: () => send('Target.closeTarget', { targetId }) };
    },

    stop() {
      const stopped = new Promise((resolve) => { browser.on('exit', resolve); });
      browser.kill();
      return stopped.then(() => rmSync(folder, { recursive: true, force: true, maxRetries: 5 }));
    },
  };
}
