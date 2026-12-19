import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { DEMO_CONTACT_REQUESTS, DEMO_MATCHES, DEMO_REPORTS } from './demoData';
import type { ContactRequest, ContactRequestStatus, MatchWithCandidate, NewContactRequestInput, NewReportInput, Report } from './reportTypes';

interface MockReportContextValue {
  reports: Report[];
  myReportIds: string[];
  matches: MatchWithCandidate[];
  contactRequests: ContactRequest[];
  addReport: (input: NewReportInput) => Promise<Report>;
  markReturned: (reportId: string) => Promise<void>;
  matchesFor: (reportId: string) => MatchWithCandidate[];
  createContactRequest: (input: NewContactRequestInput) => Promise<ContactRequest>;
  respondToContactRequest: (requestId: string, decision: Extract<ContactRequestStatus, 'accepted' | 'rejected'>, handoffLocation?: string) => Promise<void>;
}

const MockReportContext = createContext<MockReportContextValue | null>(null);

export function MockReportProvider({ children }: React.PropsWithChildren) {
  const [reports, setReports] = useState<Report[]>(DEMO_REPORTS);
  const [myReportIds, setMyReportIds] = useState<string[]>([]);
  const [contactRequests, setContactRequests] = useState<ContactRequest[]>(DEMO_CONTACT_REQUESTS);

  const addReport = useCallback(async (input: NewReportInput) => {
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

  const markReturned = useCallback(async (reportId: string) => {
    setReports((current) =>
      current.map((report) =>
        report.id === reportId ? { ...report, status: 'returned' } : report,
      ),
    );
  }, []);

  const createContactRequest = useCallback(async (input: NewContactRequestInput) => {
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

  const respondToContactRequest = useCallback(async (requestId: string, decision: Extract<ContactRequestStatus, 'accepted' | 'rejected'>, handoffLocation?: string) => {
    setContactRequests((current) => current.map((request) => (
      request.id === requestId
        ? { ...request, status: decision, handoffLocation: decision === 'accepted' ? handoffLocation?.trim() || null : null }
        : request
    )));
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
    () => ({ reports, myReportIds, matches, contactRequests, addReport, markReturned, matchesFor, createContactRequest, respondToContactRequest }),
    [reports, myReportIds, matches, contactRequests, addReport, markReturned, matchesFor, createContactRequest, respondToContactRequest],
  );

  return <MockReportContext.Provider value={value}>{children}</MockReportContext.Provider>;
}

export function useMockReports() {
  const context = useContext(MockReportContext);
  if (!context) throw new Error('useMockReports must be used within MockReportProvider');
  return context;
}
