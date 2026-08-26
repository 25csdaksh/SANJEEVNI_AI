export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  error?: unknown;
}

export interface HealthCheckResponse {
  success: boolean;
  message: string;
}
