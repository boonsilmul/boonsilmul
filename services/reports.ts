import type { NewReportInput, Report, ReportStatus, ReportType } from '../components/reportTypes';
import { getSupabaseClient } from '../lib/supabase';
import { ensureAnonymousUser } from './auth';

const PHOTO_BUCKET = 'report-photos';
const PHOTO_MAX_BYTES = 6 * 1024 * 1024;

interface ReportRow {
  id: string;
  owner_id: string;
  type: ReportType;
  item_type: string;
  item_name: string;
  color: string;
  location: string;
  occurred_on: string;
  description: string;
  photo_path: string | null;
  status: ReportStatus;
  created_at: string;
}

async function toReport(row: ReportRow): Promise<Report> {
  let photoUri: string | null = null;
  if (row.photo_path) {
    const { data, error } = await getSupabaseClient().storage
      .from(PHOTO_BUCKET)
      .createSignedUrl(row.photo_path, 60 * 60);
    if (error) throw error;
    photoUri = data.signedUrl;
  }

  return {
    id: row.id,
    type: row.type,
    itemType: row.item_type,
    itemName: row.item_name,
    color: row.color,
    location: row.location,
    date: row.occurred_on,
    photoUri,
    description: row.description,
    status: row.status,
    createdAt: row.created_at,
  };
}

async function fetchReports(ownerId?: string): Promise<Report[]> {
  await ensureAnonymousUser();
  const supabase = getSupabaseClient();
  let query = supabase.from('reports').select('*').order('created_at', { ascending: false });
  if (ownerId) query = query.eq('owner_id', ownerId);
  const { data, error } = await query;
  if (error) throw error;
  return Promise.all((data as ReportRow[]).map(toReport));
}

export async function getReports(): Promise<Report[]> {
  return fetchReports();
}

export async function getMyReports(): Promise<Report[]> {
  const user = await ensureAnonymousUser();
  return fetchReports(user.id);
}

function photoFormat(uri: string): { extension: string; contentType: string } {
  const extension = uri.split('?')[0].split('.').pop()?.toLowerCase();
  switch (extension) {
    case 'png': return { extension, contentType: 'image/png' };
    case 'webp': return { extension, contentType: 'image/webp' };
    case 'heic': return { extension, contentType: 'image/heic' };
    default: return { extension: 'jpg', contentType: 'image/jpeg' };
  }
}

export async function registerReport(input: NewReportInput): Promise<Report> {
  const user = await ensureAnonymousUser();
  const supabase = getSupabaseClient();
  let photoPath: string | null = null;

  if (input.photoUri) {
    const response = await fetch(input.photoUri);
    if (!response.ok) throw new Error('선택한 사진을 읽지 못했습니다.');
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > PHOTO_MAX_BYTES) throw new Error('사진은 6MB 이하여야 합니다.');
    const format = photoFormat(input.photoUri);
    photoPath = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${format.extension}`;
    const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(photoPath, bytes, {
      contentType: format.contentType,
      upsert: false,
    });
    if (error) throw error;
  }

  const { data, error } = await supabase.from('reports').insert({
    owner_id: user.id,
    type: input.type,
    item_type: input.itemType,
    item_name: input.itemName,
    color: input.color,
    location: input.location,
    occurred_on: input.date,
    description: input.description,
    photo_path: photoPath,
  }).select('*').single();
  if (error) {
    if (photoPath) await supabase.storage.from(PHOTO_BUCKET).remove([photoPath]);
    throw error;
  }
  return toReport(data as ReportRow);
}

export async function completeReport(reportId: string): Promise<void> {
  const user = await ensureAnonymousUser();
  const { data, error } = await getSupabaseClient().from('reports')
    .update({ status: 'returned' })
    .eq('id', reportId)
    .eq('owner_id', user.id)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('본인이 작성한 신고만 반환 완료할 수 있습니다.');
}
