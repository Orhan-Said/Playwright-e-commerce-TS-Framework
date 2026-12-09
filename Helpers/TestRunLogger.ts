// A small Playwright reporter: one summary line at the end of a run, and the
// same numbers in test-results/run-summary.json for scripts and CI.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase
} from '@playwright/test/reporter';

interface Options {
  readonly outputFile?: string;
}

const titleOf = (test: TestCase): string =>
  test.titlePath().filter(Boolean).join(' > ');

export default class TestRunLogger implements Reporter {
  private readonly outputFile: string;
  private config?: FullConfig;
  private suite?: Suite;
  private startedAt = new Date();

  constructor(options: Options = {}) {
    this.outputFile = options.outputFile ?? 'test-results/run-summary.json';
  }

  onBegin(config: FullConfig, suite: Suite): void {
    this.config = config;
    this.suite = suite;
    this.startedAt = new Date();
  }

  onEnd(result: FullResult): void {
    const tests = this.suite?.allTests() ?? [];
    const withOutcome = (outcome: ReturnType<TestCase['outcome']>) =>
      tests.filter(test => test.outcome() === outcome);

    const summary = {
      status: result.status,
      startedAt: this.startedAt.toISOString(),
      durationMs: Math.round(result.duration),
      workers: this.config?.workers,
      total: tests.length,
      passed: withOutcome('expected').length,
      failed: withOutcome('unexpected').length,
      flaky: withOutcome('flaky').length,
      skipped: withOutcome('skipped').length,
      failedTests: withOutcome('unexpected').map(titleOf),
      flakyTests: withOutcome('flaky').map(titleOf)
    };

    mkdirSync(dirname(this.outputFile), { recursive: true });
    writeFileSync(this.outputFile, `${JSON.stringify(summary, null, 2)}\n`);
    console.log(
      `TestRunLogger: ${summary.passed} passed, ${summary.failed} failed, ` +
        `${summary.flaky} flaky, ${summary.skipped} skipped in ` +
        `${(summary.durationMs / 1000).toFixed(1)} s on ${summary.workers} workers`
    );
  }
}
