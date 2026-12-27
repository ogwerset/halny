// Caly serwer Halnego na wlasnym komputerze, w tym samym silniku co na Cloudflare: node tools/serwer.mjs [--port 8787]. Najpierw npm run build. Program wrangler bierze sie z npx albo ze zmiennej WRANGLER.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

/** -> { url, log(), stop() } gdy serwer odpowiada */
export async function startServer({ port = 8787, state = mkdtempSync(`${tmpdir()}/halny-`) } = {}) {
  if (process.env.HALNY_URL) return { url: process.env.HALNY_URL, log: () => '', stop() {} }; // jeden wlaczony serwer dla kilku narzedzi naraz: node tools/serwer.mjs --port 8787, potem HALNY_URL=http://127.0.0.1:8787
  const own = process.env.WRANGLER, root = fileURLToPath(new URL('..', import.meta.url)), url = `http://127.0.0.1:${port}`; let log = '', gone = false;
  const p = spawn(own ?? 'npx', [...(own ? [] : ['--yes', 'wrangler@4']), 'dev', '--port', port, '--ip', '127.0.0.1', '--persist-to', state, '--var', 'OBSZAR:', '--show-interactive-dev-session=false'], { cwd: root, detached: true, env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' } });
  for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { log += d; }); p.on('exit', () => { gone = true; });
  const stop = () => { if (!gone) try { process.kill(-p.pid); } catch { /* juz nie zyje */ } };
  for (let i = 0; i < 120 && !gone; i++) { await new Promise((r) => setTimeout(r, 500)); try { if ((await (await fetch(`${url}/api/stan`)).json()).ok) return { url, log: () => log, stop }; } catch { /* jeszcze wstaje */ } }
  stop(); throw new Error(`Serwer nie wstal:\n${log.slice(-1500)}`);
}
if (import.meta.url === `file://${process.argv[1]}`) { const at = process.argv.indexOf('--port'), s = await startServer({ port: at > 0 ? +process.argv[at + 1] : 8787 }); console.log(`Halny: ${s.url}`); for (const e of ['SIGINT', 'SIGTERM']) process.on(e, () => { s.stop(); process.exit(); }); process.stdin.resume(); }
