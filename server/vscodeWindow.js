const { execFile, spawn } = require('child_process');

const PLATFORM = process.platform;
const DIRTY = '●';

const WIN_SCRIPT = `
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public static class LtVsCodeWindows {
    delegate bool EnumProc(IntPtr h, IntPtr l);
    [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc f, IntPtr l);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
    public static List<KeyValuePair<IntPtr, string>> Find(string marker) {
        var found = new List<KeyValuePair<IntPtr, string>>();
        EnumWindows((h, l) => {
            if (!IsWindowVisible(h)) return true;
            var sb = new StringBuilder(1024);
            GetWindowText(h, sb, 1024);
            var title = sb.ToString();
            if (title.Contains(marker)) found.Add(new KeyValuePair<IntPtr, string>(h, title));
            return true;
        }, IntPtr.Zero);
        return found;
    }
    public static void Close(IntPtr h) { PostMessage(h, 0x0010, IntPtr.Zero, IntPtr.Zero); }
}
'@
$marker = $env:LT_MARKER
$dirtyWait = [int]$env:LT_DIRTY_WAIT_MS
$windows = [LtVsCodeWindows]::Find($marker)
if ($windows.Count -eq 0) { 'none'; exit }
$deadline = (Get-Date).AddMilliseconds($dirtyWait)
while (($windows | Where-Object { $_.Value.StartsWith([string][char]0x25CF) }).Count -gt 0) {
    if ((Get-Date) -gt $deadline) { 'dirty'; exit }
    Start-Sleep -Milliseconds 250
    $windows = [LtVsCodeWindows]::Find($marker)
}
foreach ($w in $windows) { [LtVsCodeWindows]::Close($w.Key) }
$deadline = (Get-Date).AddSeconds(8)
while ((Get-Date) -lt $deadline) {
    Start-Sleep -Milliseconds 300
    if ([LtVsCodeWindows]::Find($marker).Count -eq 0) { 'closed'; exit }
}
'timeout'
`;

const MAC_SCRIPT = `
on run argv
  set marker to item 1 of argv
  set mode to item 2 of argv
  set found to {}
  tell application "System Events"
    repeat with pn in {"Code", "Code - Insiders"}
      if exists process (pn as text) then
        tell process (pn as text)
          repeat with w in (every window whose name contains marker)
            if mode is "close" then
              click (first button of w whose subrole is "AXCloseButton")
            else
              set end of found to (name of w)
            end if
          end repeat
        end tell
      end if
    end repeat
  end tell
  set AppleScript's text item delimiters to linefeed
  return found as text
end run
`;

let support = { supported: PLATFORM === 'win32', note: PLATFORM === 'win32' ? 'autoclose_note_win32' : 'autoclose_unsupported_other' };

function run(cmd, args, { input, env, timeout = 15000 } = {}) {
  return new Promise(resolve => {
    const child = spawn(cmd, args, { env: env || process.env, windowsHide: true });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => child.kill(), timeout);
    child.stdout.on('data', d => (stdout += d));
    child.stderr.on('data', d => (stderr += d));
    child.on('error', err => {
      clearTimeout(timer);
      resolve({ code: -1, stdout, stderr: stderr + err.message });
    });
    child.on('close', code => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
    if (input !== undefined) child.stdin.end(input);
  });
}

async function detectWindowSupport() {
  if (PLATFORM === 'win32') support = { supported: true, note: 'autoclose_note_win32' };
  else if (PLATFORM === 'darwin') support = { supported: true, note: 'autoclose_note_darwin' };
  else if (PLATFORM === 'linux') {
    const res = await run('wmctrl', ['-m'], { timeout: 5000 });
    const x11 = Boolean(process.env.DISPLAY);
    support = res.code === 0 && x11 ? { supported: true, note: 'autoclose_note_linux' } : { supported: false, note: 'autoclose_unsupported_linux' };
  } else support = { supported: false, note: 'autoclose_unsupported_other' };
  return support;
}

function getWindowSupport() {
  return support;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

const macAdapter = {
  async list(marker) {
    const res = await run('osascript', ['-', marker, 'list'], { input: MAC_SCRIPT });
    if (res.code !== 0) return { error: /assistive|1719|25211|not allowed/i.test(res.stderr) ? 'permission' : 'error' };
    return { titles: res.stdout.split('\n').map(s => s.trim()).filter(Boolean) };
  },
  async close(marker) {
    const res = await run('osascript', ['-', marker, 'close'], { input: MAC_SCRIPT });
    if (res.code !== 0) return /assistive|1719|25211|not allowed/i.test(res.stderr) ? 'permission' : 'error';
    return null;
  },
};

const linuxAdapter = {
  async list(marker) {
    const res = await run('wmctrl', ['-l']);
    if (res.code !== 0) return { error: 'tool' };
    const windows = res.stdout
      .split('\n')
      .map(line => /^(\S+)\s+\S+\s+\S+\s+(.*)$/.exec(line))
      .filter(m => m && m[2].includes(marker))
      .map(m => ({ id: m[1], title: m[2] }));
    return { titles: windows.map(w => w.title), ids: windows.map(w => w.id) };
  },
  async close(marker, listed) {
    for (const id of listed.ids || []) {
      const res = await run('wmctrl', ['-i', '-c', id]);
      if (res.code !== 0) return 'tool';
    }
    return null;
  },
};

async function closeWithAdapter(adapter, marker, dirtyWaitMs) {
  let listed = await adapter.list(marker);
  if (listed.error) return listed.error;
  if (!listed.titles.length) return 'none';
  const deadline = Date.now() + dirtyWaitMs;
  while (listed.titles.some(t => t.startsWith(DIRTY))) {
    if (Date.now() > deadline) return 'dirty';
    await sleep(250);
    listed = await adapter.list(marker);
    if (listed.error) return listed.error;
  }
  const closeError = await adapter.close(marker, listed);
  if (closeError) return closeError;
  const until = Date.now() + 8000;
  while (Date.now() < until) {
    await sleep(300);
    const again = await adapter.list(marker);
    if (again.error) return again.error;
    if (!again.titles.length) return 'closed';
  }
  return 'timeout';
}

async function closeVsCodeWindow(marker, { dirtyWaitMs = 0 } = {}) {
  if (!marker || !support.supported) return 'unsupported';
  if (PLATFORM === 'darwin') return closeWithAdapter(macAdapter, marker, dirtyWaitMs);
  if (PLATFORM === 'linux') return closeWithAdapter(linuxAdapter, marker, dirtyWaitMs);
  const encoded = Buffer.from(WIN_SCRIPT, 'utf16le').toString('base64');
  return new Promise(resolve => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
      { env: { ...process.env, LT_MARKER: marker, LT_DIRTY_WAIT_MS: String(dirtyWaitMs) }, timeout: 30000, windowsHide: true },
      (err, stdout) => {
        const out = String(stdout || '').trim().split(/\r?\n/).pop();
        if (err && !out) return resolve('error');
        resolve(['none', 'dirty', 'closed', 'timeout'].includes(out) ? out : 'error');
      }
    );
  });
}

module.exports = { closeVsCodeWindow, detectWindowSupport, getWindowSupport, PLATFORM };
