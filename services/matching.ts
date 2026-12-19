import type { MatchWithCandidate, Report } from '../components/reportTypes';

const MIN_SCORE = 45;
const COMMON_WORDS = new Set(['있어요', '있습니다', '분실', '습득', '발견', '근처', '에서', '그냥', '같아요', '물건']);

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function compact(value: string): string {
  return normalize(value).replace(/[^\p{L}\p{N}]/gu, '');
}

function words(value: string): string[] {
  return normalize(value).split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length >= 2 && !COMMON_WORDS.has(word));
}

function similarText(first: string, second: string): boolean {
  const firstText = compact(first);
  const secondText = compact(second);
  if (!firstText || !secondText) return false;
  if (firstText === secondText) return true;
  const firstWords = words(first);
  const secondWords = new Set(words(second));
  return firstWords.some((word) => secondWords.has(word))
    || (Math.min(firstText.length, secondText.length) >= 3
      && (firstText.includes(secondText) || secondText.includes(firstText)));
}

function locationScore(first: Report, second: Report): number {
  const firstParts = first.location.split('·').map(compact);
  const secondParts = second.location.split('·').map(compact);
  if (!firstParts[0] || firstParts[0] !== secondParts[0]) return 0;
  return firstParts[1] && firstParts[1] === secondParts[1] ? 20 : 15;
}

function closeDate(first: Report, second: Report): boolean {
  if (!first.date || !second.date) return false;
  const firstTime = Date.parse(`${first.date}T00:00:00Z`);
  const secondTime = Date.parse(`${second.date}T00:00:00Z`);
  return Number.isFinite(firstTime) && Number.isFinite(secondTime)
    && Math.abs(firstTime - secondTime) <= 14 * 24 * 60 * 60 * 1000;
}

function scoreCandidate(source: Report, candidate: Report): MatchWithCandidate | null {
  if (source.type === candidate.type || source.status !== 'open' || candidate.status !== 'open') return null;

  let score = 0;
  const reasons: string[] = [];
  const nameMatch = similarText(source.itemName, candidate.itemName);
  const typeMatch = compact(source.itemType) === compact(candidate.itemType);
  const colorMatch = Boolean(compact(source.color) && compact(source.color) === compact(candidate.color));
  const candidateWords = new Set(words(candidate.description));
  const descriptionMatch = words(source.description).some((word) => candidateWords.has(word));

  if (nameMatch) { score += 40; reasons.push('이름 유사'); }
  if (typeMatch) { score += 15; reasons.push('물건 종류 일치'); }
  if (colorMatch) { score += 15; reasons.push('색상 일치'); }
  if (descriptionMatch) { score += 10; reasons.push('특징 유사'); }
  const placeScore = locationScore(source, candidate);
  if (placeScore) { score += placeScore; reasons.push(placeScore === 20 ? '건물·층 일치' : '건물 일치'); }
  if (closeDate(source, candidate)) { score += 5; reasons.push('날짜 근접'); }

  // A shared place and date alone do not identify the same item.
  if (score < MIN_SCORE || (!nameMatch && !(typeMatch && (colorMatch || descriptionMatch)))) return null;

  return {
    reportId: source.id,
    candidateReportId: candidate.id,
    candidate,
    score: Math.min(score, 100),
    reasons,
  };
}

export function findMatchesForMyReports(reports: Report[], myReportIds: string[]): MatchWithCandidate[] {
  const mine = new Set(myReportIds);
  const others = reports.filter((report) => !mine.has(report.id) && report.status === 'open');
  return reports
    .filter((report) => mine.has(report.id) && report.status === 'open')
    .flatMap((source) => others
      .filter((candidate) => candidate.type !== source.type)
      .flatMap((candidate) => scoreCandidate(source, candidate) ?? [])
      .sort((a, b) => b.score - a.score || b.candidate.createdAt.localeCompare(a.candidate.createdAt))
      .slice(0, 5));
}
