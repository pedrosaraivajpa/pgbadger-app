import axios from 'axios';
import { Report, ApiResponse } from '../types';

const api = axios.create({
  baseURL: '/api',
});

export async function processLog(
  file: File,
  logFormat: string,
  prefix: string
): Promise<Report> {
  const form = new FormData();
  form.append('logFile', file);
  form.append('logFormat', logFormat);
  if (prefix) form.append('prefix', prefix);

  const { data } = await api.post<ApiResponse<Report>>('/logs/process', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

  if (!data.success || !data.data) throw new Error(data.error ?? 'Erro ao processar log');
  return data.data;
}

export async function fetchReports(): Promise<Report[]> {
  const { data } = await api.get<ApiResponse<Report[]>>('/logs/reports');
  if (!data.success || !data.data) throw new Error(data.error ?? 'Erro ao buscar relatórios');
  return data.data;
}

export async function fetchReportStatus(id: string): Promise<Report> {
  const { data } = await api.get<ApiResponse<Report>>(`/logs/reports/${id}/status`);
  if (!data.success || !data.data) throw new Error(data.error ?? 'Relatório não encontrado');
  return data.data;
}

export async function deleteReport(id: string): Promise<void> {
  await api.delete(`/logs/reports/${id}`);
}
