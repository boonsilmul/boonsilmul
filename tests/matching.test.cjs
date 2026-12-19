const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const source = ts.transpileModule(
  fs.readFileSync(path.join(__dirname, '../services/matching.ts'), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;
const matching = {};
vm.runInNewContext(source, { exports: matching });

function report(id, overrides = {}) {
  return {
    id,
    type: 'lost',
    itemType: '이어폰',
    itemName: '에어팟 프로',
    color: '흰색',
    location: '인농관 · 4층 · 복도',
    date: '2026-12-15',
    photoUri: null,
    photoUris: [],
    description: '케이스에 작은 스티커가 있어요',
    status: 'open',
    createdAt: '2026-12-15T00:00:00Z',
    ...overrides,
  };
}

test('different categories still match when name, place and features agree', () => {
  const mine = report('mine');
  const other = report('other', { type: 'found', itemType: '전자기기', itemName: '에어팟', date: null });
  const matches = matching.findMatchesForMyReports([mine, other], [mine.id]);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].candidateReportId, other.id);
  assert.ok(matches[0].reasons.includes('이름 유사'));
  assert.ok(matches[0].reasons.includes('특징 유사'));
  assert.ok(matches[0].score >= 45);
});

test('a found reporter sees another person’s lost report', () => {
  const mine = report('mine', { type: 'found' });
  const other = report('other', { type: 'lost' });
  const matches = matching.findMatchesForMyReports([mine, other], [mine.id]);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].reportId, mine.id);
  assert.equal(matches[0].candidateReportId, other.id);
});

test('own reports, completed reports and unrelated reports stay out of candidates', () => {
  const mine = report('mine');
  const myFound = report('my-found', { type: 'found' });
  const completed = report('completed', { type: 'found', status: 'returned' });
  const unrelated = report('unrelated', {
    type: 'found', itemType: '지갑', itemName: '학생증', color: '검정',
    location: '세종관 · 1층 · 로비', date: '2026-11-01', description: '검정 카드 지갑',
  });
  const matches = matching.findMatchesForMyReports([mine, myFound, completed, unrelated], [mine.id, myFound.id]);
  assert.equal(matches.length, 0);
});
