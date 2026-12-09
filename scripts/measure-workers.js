// Times the full suite with one worker and with the config's default workers.
// Runs alternate between the two settings so background load hits both alike.
// Usage: npm run measure -- [runs per setting, default 3]
// Writes timings/<timestamp>.json and prints a Markdown table.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus, loadavg, totalmem } from 'node:os';
import { performance } from 'node:perf_hooks';

const RUNS = Number(process.argv[2] ?? 3);
const CLI = 'node_modules/@playwright/test/cli.js';
const SETTINGS = [
  { label: '1 worker', args: ['--workers=1'] },
  { label: 'default workers', args: [] }
];

function runOnce(setting) {
  const started = performance.now();
  const result = spawnSync(
    process.execPath,
    [CLI, 'test', '--reporter=dot,./Helpers/TestRunLogger.ts', ...setting.args],
    { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, CI: '' } }
  );
  const wallMs = Math.round(performance.now() - started);
  const summary = JSON.parse(
    readFileSync('test-results/run-summary.json', 'utf8')
  );
  return {
    setting: setting.label,
    exitCode: result.status,
    wallMs,
    playwrightMs: summary.durationMs,
    workers: summary.workers,
    total: summary.total,
    passed: summary.passed,
    failed: summary.failed,
    flaky: summary.flaky
  };
}

const median = values => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
const seconds = ms => (ms / 1000).toFixed(1);

const runs = [];
for (let i = 1; i <= RUNS; i += 1) {
  for (const setting of SETTINGS) {
    const run = { run: i, ...runOnce(setting) };
    runs.push(run);
    console.error(
      `${setting.label} run ${i}: ${seconds(run.wallMs)} s wall, ` +
        `${run.passed}/${run.total} passed, ${run.workers} workers`
    );
  }
}

const rows = SETTINGS.map(({ label }) => {
  const mine = runs.filter(r => r.setting === label);
  const wall = mine.map(r => r.wallMs);
  const pw = mine.map(r => r.playwrightMs);
  return {
    label,
    workers: mine[0].workers,
    wallMedian: median(wall),
    wallMin: Math.min(...wall),
    wallMax: Math.max(...wall),
    pwMedian: median(pw),
    pwMin: Math.min(...pw),
    pwMax: Math.max(...pw),
    allPassed: mine.every(
      r => r.exitCode === 0 && r.failed === 0 && r.flaky === 0
    )
  };
});

const machine = {
  cpu: cpus()[0]?.model,
  logicalCores: cpus().length,
  memoryGb: Math.round(totalmem() / 2 ** 30),
  node: process.version,
  platform: `${process.platform} ${process.arch}`,
  loadAverageAtEnd: loadavg().map(n => n.toFixed(2))
};

mkdirSync('timings', { recursive: true });
const file = `timings/${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(file, `${JSON.stringify({ machine, runs, rows }, null, 2)}\n`);

console.log(
  `| Setting | Workers | Wall clock median (range) | Playwright duration median (range) | All passed |`
);
console.log(`|---|---:|---|---|---|`);
for (const r of rows) {
  console.log(
    `| ${r.label} | ${r.workers} | ${seconds(r.wallMedian)} s (${seconds(r.wallMin)} to ${seconds(r.wallMax)}) ` +
      `| ${seconds(r.pwMedian)} s (${seconds(r.pwMin)} to ${seconds(r.pwMax)}) | ${r.allPassed ? 'yes' : 'no'} |`
  );
}
console.log(`\nMachine: ${JSON.stringify(machine)}\nRaw runs: ${file}`);
