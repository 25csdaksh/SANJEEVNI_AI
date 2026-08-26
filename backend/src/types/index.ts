import { Request } from 'express';

export interface CustomRequest extends Request {
  user?: {
    id: string;
    role: string;
    email: string;
  };
}

export interface SystemHealthStatus {
  database: 'connected' | 'disconnected';
  redis: 'connected' | 'disconnected';
  timestamp: string;
}
