export type ReportType = 'lost' | 'found';
export type ReportStatus = 'open' | 'returned';

// Screen-facing shape for the MVP. B's data functions can map their records to this type.
export interface Report {
  id: string;
  type: ReportType;
  itemType: string;
  itemName: string;
  color: string;
  location: string;
  date: string | null;
  photoUri: string | null;
  photoUris: string[];
  description: string;
  status: ReportStatus;
  createdAt: string;
}

export type NewReportInput = Pick<
  Report,
  'type' | 'itemType' | 'itemName' | 'color' | 'location' | 'date' | 'photoUris' | 'description'
>;

// Matching scores and reasons are calculated from real report data.
export interface DemoMatch {
  reportId: string;
  candidateReportId: string;
  score: number;
  reasons: string[];
}

export interface MatchWithCandidate extends DemoMatch {
  candidate: Report;
}

export type ContactRequestStatus = 'pending' | 'accepted' | 'rejected';
export type ContactRequestDirection = 'received' | 'sent';

export interface ContactRequest {
  id: string;
  sourceReportId: string;
  candidateReportId: string;
  direction: ContactRequestDirection;
  counterpartLabel: string;
  message: string;
  status: ContactRequestStatus;
  handoffLocation: string | null;
  createdAt: string;
  demo?: boolean;
}

export type NewContactRequestInput = Pick<
  ContactRequest,
  'sourceReportId' | 'candidateReportId' | 'message'
>;

// B's services can implement this contract without changing the screen components.
export interface ReportService {
  registerReport(input: NewReportInput): Promise<Report>;
  getCandidates(reportId: string): Promise<MatchWithCandidate[]>;
  completeReport(reportId: string): Promise<void>;
  createContactRequest(input: NewContactRequestInput): Promise<ContactRequest>;
  getContactRequests(): Promise<ContactRequest[]>;
  respondToContactRequest(
    requestId: string,
    decision: Extract<ContactRequestStatus, 'accepted' | 'rejected'>,
    handoffLocation?: string,
  ): Promise<ContactRequest>;
}
