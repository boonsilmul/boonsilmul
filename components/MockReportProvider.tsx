import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { DEMO_MATCHES, DEMO_REPORTS } from './demoData';
import type { MatchWithCandidate, NewReportInput, Report } from './reportTypes';

interface MockReportContextValue {
  reports: Report[];
  myReportIds: string[];
  matches: MatchWithCandidate[];
  addReport: (input: NewReportInput) => Report;
  markReturned: (reportId: string) => void;
  matchesFor: (reportId: string) => MatchWithCandidate[];
}

const MockReportContext = createContext<MockReportContextValue | null>(null);

export function MockReportProvider({ children }: React.PropsWithChildren) {
  const [reports, setReports] = useState<Report[]>(DEMO_REPORTS);
  const [myReportIds, setMyReportIds] = useState<string[]>([]);

  const addReport = useCallback((input: NewReportInput) => {
    const newReport: Report = {
      ...input,
      id: `local-${Date.now()}`,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    setReports((current) => [newReport, ...current]);
    setMyReportIds((current) => [newReport.id, ...current]);
    return newReport;
  }, []);

  const markReturned = useCallback((reportId: string) => {
    setReports((current) =>
      current.map((report) =>
        report.id === reportId ? { ...report, status: 'returned' } : report,
      ),
    );
  }, []);

  const matches = useMemo(
    () =>
      DEMO_MATCHES.flatMap((match) => {
        const candidate = reports.find((report) => report.id === match.candidateReportId);
        const source = reports.find((report) => report.id === match.reportId);
        if (!candidate || !source || candidate.status !== 'open' || source.status !== 'open') return [];
        return [{ ...match, candidate }];
      }),
    [reports],
  );

  const matchesFor = useCallback((reportId: string) => matches.filter((match) => match.reportId === reportId), [matches]);

  const value = useMemo(
    () => ({ reports, myReportIds, matches, addReport, markReturned, matchesFor }),
    [reports, myReportIds, matches, addReport, markReturned, matchesFor],
  );

  return <MockReportContext.Provider value={value}>{children}</MockReportContext.Provider>;
}

export function useMockReports() {
  const context = useContext(MockReportContext);
  if (!context) throw new Error('useMockReports must be used within MockReportProvider');
  return context;
}
