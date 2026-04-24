export interface Report {
  id: string;
  logFileName: string;
  reportFileName: string;
  createdAt: string;
  status: 'processing' | 'done' | 'error';
  errorMessage?: string;
}

export interface ProcessLogRequest {
  logFormat?: 'stderr' | 'syslog' | 'csv' | 'jsonlog';
  prefix?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
