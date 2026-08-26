import React from 'react';
import { AlertCircle, RefreshCcw } from 'lucide-react';
import { cn } from '../lib/utils';
import { Button } from './Button';

export interface ErrorMessageProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  title = 'System Alert',
  message,
  onRetry,
  className,
}) => {
  return (
    <div className={cn('bg-red-50 border border-red-200 rounded-xl p-4 flex items-start space-x-3 text-red-900', className)}>
      <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
      <div className="flex-1">
        <h4 className="font-semibold text-sm leading-tight">{title}</h4>
        <p className="text-xs text-red-700 mt-1">{message}</p>
        {onRetry && (
          <div className="mt-3">
            <Button variant="outline" size="sm" onClick={onRetry} className="border-red-300 text-red-700 hover:bg-red-100 gap-1.5 text-xs">
              <RefreshCcw className="h-3.5 w-3.5" />
              Retry Connection
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
