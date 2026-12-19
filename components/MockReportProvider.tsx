import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { findMatchesForMyReports } from '../services/matching';
import { completeReport, getMyReports, getReports, registerReport } from '../services/reports';
import type { ContactRequest, ContactRequestStatus, MatchWithCandidate, NewContactRequestInput, NewReportInput, Report } from './reportTypes';

interface ReportContextValue {
  reports: Report[];
  myReportIds: string[];
  matches: MatchWithCandidate[];
  contactRequests: ContactRequest[];
  loading: boolean;
  loadError: string | null;
  refreshReports: () => Promise<void>;
  addReport: (input: NewReportInput) => Promise<Report>;
  markReturned: (reportId: string) => Promise<void>;
  matchesFor: (reportId: string) => MatchWithCandidate[];
  createContactRequest: (input: NewContactRequestInput) => ContactRequest;
  respondToContactRequest: (requestId: string, decision: Extract<ContactRequestStatus, 'accepted' | 'rejected'>, handoffLocation?: string) => void;
}

const ReportContext = createContext<ReportContextValue | null>(null);

// The name remains for existing screens; reports now come from Supabase.
export function MockReportProvider({ children }: React.PropsWithChildren) {
  const [reports, setReports] = useState<Report[]>([]);
  const [myReportIds, setMyReportIds] = useState<string[]>([]);
  const [contactRequests, setContactRequests] = useState<ContactRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refreshReports = useCallback(async () => {
    setLoading(true);
    try {
      const [allReports, mine] = await Promise.all([getReports(), getMyReports()]);
      setReports(allReports);
      setMyReportIds(mine.map((report) => report.id));
      setLoadError(null);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : '신고를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, []);

  const addReport = useCallback(async (input: NewReportInput) => {
    const report = await registerReport(input);
    setReports((current) => [report, ...current]);
    setMyReportIds((current) => [report.id, ...current]);
    setLoadError(null);
    return report;
  }, []);

  const markReturned = useCallback(async (reportId: string) => {
    await completeReport(reportId);
    setReports((current) => current.map((report) =>
      report.id === reportId ? { ...report, status: 'returned' } : report,
    ));
    setLoadError(null);
  }, []);

  // Private contact requests are connected in the next B feature.
  const matches = useMemo(() => findMatchesForMyReports(reports, myReportIds), [reports, myReportIds]);
  const matchesFor = useCallback((reportId: string) => matches.filter((match) => match.reportId === reportId), [matches]);

  const createContactRequest = useCallback((input: NewContactRequestInput) => {
    const newRequest: ContactRequest = {
      ...input,
      id: `request-${Date.now()}`,
      direction: 'sent',
      counterpartLabel: '습득 신고자',
      status: 'pending',
      handoffLocation: null,
      createdAt: new Date().toISOString(),
    };
    setContactRequests((current) => [newRequest, ...current]);
    return newRequest;
  }, []);

  const respondToContactRequest = useCallback((requestId: string, decision: Extract<ContactRequestStatus, 'accepted' | 'rejected'>, handoffLocation?: string) => {
    setContactRequests((current) => current.map((request) => (
      request.id === requestId
        ? { ...request, status: decision, handoffLocation: decision === 'accepted' ? handoffLocation?.trim() || null : null }
        : request
    )));
  }, []);

  const value = useMemo(
    () => ({ reports, myReportIds, matches, contactRequests, loading, loadError, refreshReports, addReport, markReturned, matchesFor, createContactRequest, respondToContactRequest }),
    [reports, myReportIds, matches, contactRequests, loading, loadError, refreshReports, addReport, markReturned, matchesFor, createContactRequest, respondToContactRequest],
  );

  return <ReportContext.Provider value={value}>{children}</ReportContext.Provider>;
}

export function useMockReports() {
  const context = useContext(ReportContext);
  if (!context) throw new Error('useMockReports must be used within MockReportProvider');
  return context;
}
