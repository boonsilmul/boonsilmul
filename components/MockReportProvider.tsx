import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { createContactRequest as saveContactRequest, getContactRequests, respondToContactRequest as saveContactResponse } from '../services/contactRequests';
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
  requestLoading: boolean;
  requestError: string | null;
  refreshReports: () => Promise<void>;
  refreshContactRequests: () => Promise<void>;
  addReport: (input: NewReportInput) => Promise<Report>;
  markReturned: (reportId: string) => Promise<void>;
  matchesFor: (reportId: string) => MatchWithCandidate[];
  createContactRequest: (input: NewContactRequestInput) => Promise<ContactRequest>;
  respondToContactRequest: (requestId: string, decision: Extract<ContactRequestStatus, 'accepted' | 'rejected'>, handoffLocation?: string) => Promise<ContactRequest>;
}

const ReportContext = createContext<ReportContextValue | null>(null);

// The name remains for existing screens; reports now come from Supabase.
export function MockReportProvider({ children }: React.PropsWithChildren) {
  const [reports, setReports] = useState<Report[]>([]);
  const [myReportIds, setMyReportIds] = useState<string[]>([]);
  const [contactRequests, setContactRequests] = useState<ContactRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [requestLoading, setRequestLoading] = useState(true);
  const [requestError, setRequestError] = useState<string | null>(null);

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

  const matches = useMemo(() => findMatchesForMyReports(reports, myReportIds), [reports, myReportIds]);
  const matchesFor = useCallback((reportId: string) => matches.filter((match) => match.reportId === reportId), [matches]);

  const refreshContactRequests = useCallback(async () => {
    setRequestLoading(true);
    try {
      setContactRequests(await getContactRequests());
      setRequestError(null);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : '연락 요청을 불러오지 못했습니다.');
    } finally {
      setRequestLoading(false);
    }
  }, []);

  const createContactRequest = useCallback(async (input: NewContactRequestInput) => {
    const request = await saveContactRequest(input);
    setContactRequests((current) => [request, ...current]);
    setRequestError(null);
    return request;
  }, []);

  const respondToContactRequest = useCallback(async (requestId: string, decision: Extract<ContactRequestStatus, 'accepted' | 'rejected'>, handoffLocation?: string) => {
    const updated = await saveContactResponse(requestId, decision, handoffLocation);
    setContactRequests((current) => current.map((request) => request.id === requestId ? updated : request));
    setRequestError(null);
    return updated;
  }, []);

  const value = useMemo(
    () => ({ reports, myReportIds, matches, contactRequests, loading, loadError, requestLoading, requestError, refreshReports, refreshContactRequests, addReport, markReturned, matchesFor, createContactRequest, respondToContactRequest }),
    [reports, myReportIds, matches, contactRequests, loading, loadError, requestLoading, requestError, refreshReports, refreshContactRequests, addReport, markReturned, matchesFor, createContactRequest, respondToContactRequest],
  );

  return <ReportContext.Provider value={value}>{children}</ReportContext.Provider>;
}

export function useMockReports() {
  const context = useContext(ReportContext);
  if (!context) throw new Error('useMockReports must be used within MockReportProvider');
  return context;
}
