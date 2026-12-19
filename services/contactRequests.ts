import type { ContactRequest, ContactRequestStatus, NewContactRequestInput } from '../components/reportTypes';
import { getSupabaseClient } from '../lib/supabase';
import { requireAuthenticatedUser } from './auth';

interface ContactRequestRow {
  id: string;
  source_report_id: string;
  candidate_report_id: string;
  requester_id: string;
  recipient_id: string;
  message: string;
  status: ContactRequestStatus;
  handoff_location: string | null;
  created_at: string;
}

interface ReportOwnerRow {
  id: string;
  owner_id: string;
  type: 'lost' | 'found';
  status: 'open' | 'returned';
}

function toContactRequest(row: ContactRequestRow, userId: string): ContactRequest {
  const sent = row.requester_id === userId;
  return {
    id: row.id,
    sourceReportId: row.source_report_id,
    candidateReportId: row.candidate_report_id,
    direction: sent ? 'sent' : 'received',
    counterpartLabel: sent ? '습득 신고자' : '분실 신고자',
    message: row.message,
    status: row.status,
    handoffLocation: row.handoff_location,
    createdAt: row.created_at,
  };
}

export async function getContactRequests(): Promise<ContactRequest[]> {
  const user = await requireAuthenticatedUser();
  const { data, error } = await getSupabaseClient().from('contact_requests')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as ContactRequestRow[]).map((row) => toContactRequest(row, user.id));
}

export async function createContactRequest(input: NewContactRequestInput): Promise<ContactRequest> {
  const user = await requireAuthenticatedUser();
  const message = input.message.trim();
  if (message.length < 5 || message.length > 160) throw new Error('요청 메시지는 5~160자로 입력해 주세요.');
  if (input.sourceReportId === input.candidateReportId) throw new Error('서로 다른 신고를 선택해 주세요.');

  const supabase = getSupabaseClient();
  const { data: reportData, error: reportError } = await supabase.from('reports')
    .select('id, owner_id, type, status')
    .in('id', [input.sourceReportId, input.candidateReportId]);
  if (reportError) throw reportError;
  const reports = reportData as ReportOwnerRow[];
  const source = reports.find((report) => report.id === input.sourceReportId);
  const candidate = reports.find((report) => report.id === input.candidateReportId);
  if (!source || source.owner_id !== user.id || source.type !== 'lost' || source.status !== 'open') {
    throw new Error('본인의 진행 중인 분실 신고에서만 연락을 요청할 수 있습니다.');
  }
  if (!candidate || candidate.type !== 'found' || candidate.status !== 'open' || candidate.owner_id === user.id) {
    throw new Error('다른 사용자의 진행 중인 습득 신고를 선택해 주세요.');
  }

  const { data, error } = await supabase.from('contact_requests').insert({
    source_report_id: source.id,
    candidate_report_id: candidate.id,
    requester_id: user.id,
    recipient_id: candidate.owner_id,
    message,
  }).select('*').single();
  if (error?.code === '23505') throw new Error('이미 보낸 연락 요청입니다.');
  if (error) throw error;
  return toContactRequest(data as ContactRequestRow, user.id);
}

export async function respondToContactRequest(
  requestId: string,
  decision: Extract<ContactRequestStatus, 'accepted' | 'rejected'>,
  handoffLocation?: string,
): Promise<ContactRequest> {
  const user = await requireAuthenticatedUser();
  const location = handoffLocation?.trim() ?? '';
  if (decision === 'accepted' && location.length < 3) throw new Error('전달 장소를 3자 이상 입력해 주세요.');
  const { data, error } = await getSupabaseClient().from('contact_requests')
    .update({ status: decision, handoff_location: decision === 'accepted' ? location : null })
    .eq('id', requestId)
    .eq('recipient_id', user.id)
    .eq('status', 'pending')
    .select('*')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('답변 가능한 연락 요청을 찾지 못했습니다.');
  return toContactRequest(data as ContactRequestRow, user.id);
}
