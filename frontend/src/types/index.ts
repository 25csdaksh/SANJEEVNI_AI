export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  error?: unknown;
}

export interface HealthStatus {
  success: boolean;
  message: string;
}

export interface NavItem {
  label: string;
  href: string;
  iconName?: string;
  badge?: string;
}
