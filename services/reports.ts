import type { NewReportInput, Report, ReportStatus, ReportType } from '../components/reportTypes';
import { getSupabaseClient } from '../lib/supabase';
import { requireAuthenticatedUser } from './auth';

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
  occurred_on: string | null;
  description: string;
  photo_path: string | null;
  photo_paths?: string[] | null;
  status: ReportStatus;
  created_at: string;
}

async function toReport(row: ReportRow): Promise<Report> {
  const photoPaths = row.photo_paths?.length ? row.photo_paths : row.photo_path ? [row.photo_path] : [];
  const photoUris = await Promise.all(photoPaths.map(async (path) => {
    const { data, error } = await getSupabaseClient().storage
      .from(PHOTO_BUCKET)
      .createSignedUrl(path, 60 * 60);
    return error ? null : data.signedUrl;
  }));
  const availablePhotoUris = photoUris.filter((uri): uri is string => uri !== null);

  return {
    id: row.id,
    type: row.type,
    itemType: row.item_type,
    itemName: row.item_name,
    color: row.color,
    location: row.location,
    date: row.occurred_on,
    photoUri: availablePhotoUris[0] ?? null,
    photoUris: availablePhotoUris,
    description: row.description,
    status: row.status,
    createdAt: row.created_at,
  };
}

async function fetchReports(ownerId?: string): Promise<Report[]> {
  await requireAuthenticatedUser();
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
  const user = await requireAuthenticatedUser();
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
  const user = await requireAuthenticatedUser();
  const supabase = getSupabaseClient();
  const uploadedPhotoPaths: string[] = [];
  let reportRow: ReportRow;

  try {
    for (const [index, uri] of input.photoUris.slice(0, 5).entries()) {
      const response = await fetch(uri);
      if (!response.ok) throw new Error('선택한 사진을 읽지 못했습니다.');
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength > PHOTO_MAX_BYTES) throw new Error('사진 한 장은 6MB 이하여야 합니다.');
      const format = photoFormat(uri);
      const photoPath = `${user.id}/${Date.now()}-${index}-${Math.random().toString(36).slice(2)}.${format.extension}`;
      const { error: uploadError } = await supabase.storage.from(PHOTO_BUCKET).upload(photoPath, bytes, {
        contentType: format.contentType,
        upsert: false,
      });
      if (uploadError) throw uploadError;
      uploadedPhotoPaths.push(photoPath);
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
      photo_path: uploadedPhotoPaths[0] ?? null,
      photo_paths: uploadedPhotoPaths,
    }).select('*').single();
    if (error) throw error;
    reportRow = data as ReportRow;
  } catch (error) {
    if (uploadedPhotoPaths.length) {
      try {
        await supabase.storage.from(PHOTO_BUCKET).remove(uploadedPhotoPaths);
      } catch {
        // Keep the original registration error.
      }
    }
    throw error;
  }
  return toReport(reportRow);
}

export async function completeReport(reportId: string): Promise<void> {
  const user = await requireAuthenticatedUser();
  const { data, error } = await getSupabaseClient().from('reports')
    .update({ status: 'returned' })
    .eq('id', reportId)
    .eq('owner_id', user.id)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('본인이 작성한 신고만 반환 완료할 수 있습니다.');
}
