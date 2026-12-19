import type { MatchWithCandidate, Report } from '../components/reportTypes';

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function sameBuilding(first: Report, second: Report): boolean {
  const firstBuilding = normalize(first.location.split('·')[0]);
  const secondBuilding = normalize(second.location.split('·')[0]);
  return Boolean(firstBuilding && secondBuilding && firstBuilding === secondBuilding);
}

function similarName(first: Report, second: Report): boolean {
  const firstWords = normalize(first.itemName).split(/[\s.,·/()-]+/).filter((word) => word.length > 1);
  const secondWords = new Set(normalize(second.itemName).split(/[\s.,·/()-]+/));
  return firstWords.some((word) => secondWords.has(word));
}

function closeDate(first: Report, second: Report): boolean {
  if (!first.date || !second.date) return false;
  const firstTime = Date.parse(`${first.date}T00:00:00Z`);
  const secondTime = Date.parse(`${second.date}T00:00:00Z`);
  return Number.isFinite(firstTime) && Number.isFinite(secondTime)
    && Math.abs(firstTime - secondTime) <= 7 * 24 * 60 * 60 * 1000;
}

function scoreCandidate(source: Report, candidate: Report): MatchWithCandidate | null {
  if (source.type !== 'lost' || candidate.type !== 'found') return null;
  if (source.status !== 'open' || candidate.status !== 'open') return null;
  if (normalize(source.itemType) !== normalize(candidate.itemType)) return null;

  let score = 40;
  const reasons = ['물건 종류 일치'];
  if (normalize(source.color) === normalize(candidate.color)) {
    score += 20;
    reasons.push('색상 일치');
  }
  if (sameBuilding(source, candidate)) {
    score += 20;
    reasons.push('건물 일치');
  }
  if (similarName(source, candidate)) {
    score += 15;
    reasons.push('이름 일치');
  }
  if (closeDate(source, candidate)) {
    score += 5;
    reasons.push('날짜 근접');
  }
  if (score < 55) return null;

  return {
    reportId: source.id,
    candidateReportId: candidate.id,
    candidate,
    score,
    reasons,
  };
}

export function findMatchesForMyReports(reports: Report[], myReportIds: string[]): MatchWithCandidate[] {
  const mine = new Set(myReportIds);
  const foundReports = reports.filter((report) => report.type === 'found' && report.status === 'open' && !mine.has(report.id));
  return reports
    .filter((report) => mine.has(report.id) && report.type === 'lost' && report.status === 'open')
    .flatMap((source) => foundReports
      .flatMap((candidate) => scoreCandidate(source, candidate) ?? [])
      .sort((a, b) => b.score - a.score || b.candidate.createdAt.localeCompare(a.candidate.createdAt))
      .slice(0, 5));
}
