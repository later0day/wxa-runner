/** Prevent dropped report rows and accidental promotion of incomplete evidence. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
const directory = 'reports/platform/full-diff-business-2026-12-11/';
const read = name => JSON.parse(fs.readFileSync(directory + name + '.json', 'utf8'));
const summary = read('summary'),
  rows = read('report-items'),
  fields = read('pdd-fields-verification'),
  apis = read('wx-api-checks');
assert.equal(rows.length, 541);
assert.equal(new Set(rows.map(r => r.id)).size, 541);
assert.equal(rows.filter(r => r.runtimeScope).length, 184);
assert.equal(fields.length, 46);
for (const r of rows) {
  assert.ok(r.status && r.conclusion);
  assert.ok(r.runtimeScope || r.status.startsWith('静态'));
  if (r.runtimeScope && !r.status.startsWith('静态') && r.status !== '不适用') assert.ok(r.evidence.length, r.id);
}
for (const [app, expected] of Object.entries({ jd: 229, pdd: 188, meituan: 41, xiaoxiang: 83 })) {
  assert.equal(rows.filter(r => r.app === app).length, expected);
  assert.equal(
    fs
      .readFileSync(directory + app + '.md', 'utf8')
      .split('\n')
      .filter(l => l.startsWith('| ' + app + '-T')).length,
    expected
  );
  const evidence = read(app + '-evidence');
  assert.equal(evidence.templateMismatches, 0);
  assert.ok(evidence.moduleExecution.length);
  assert.ok(evidence.steps.length > 1);
  assert.ok(apis[app].every(a => a.probe && Array.isArray(a.publicBusinessSamples)));
}
assert.equal(
  Object.values(apis)
    .flat()
    .filter(a => a.reportListed).length,
  72
);
assert.equal(summary.allBusinessPassed, false);
assert.equal(fields.find(f => f.field === 'wxSessionState').status, '无效会话');
assert.equal(fields.find(f => f.field === 'location').status, '空值');
assert.equal(read('finance-context').context.originalGetter.resolved, false);
assert.equal(
  read('geometry-regression')
    .after.samples.flatMap(s => s.mappingChecks)
    .filter(c => !c.matched).length,
  0
);
assert.ok(read('geometry-regression').before.samples.some(s => s.mappingChecks.some(c => !c.matched)));
console.log(JSON.stringify({ reportRows: 541, runtimeCriteria: 184, pddFields: 46, reportApiEntries: 72, coverageValidated: true }));
