import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';

export interface LoadingProps {
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  fullPage?: boolean;
  className?: string;
}

export const Loading: React.FC<LoadingProps> = ({
  message = 'Loading system resources...',
  size = 'md',
  fullPage = false,
  className,
}) => {
  const iconSizes = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
  };

  const content = (
    <div className={cn('flex flex-col items-center justify-center space-y-3 p-6 text-slate-500', className)}>
      <Loader2 className={cn('animate-spin text-sky-600', iconSizes[size])} />
      {message && <p className="text-xs font-medium text-slate-600 tracking-wide">{message}</p>}
    </div>
  );

  if (fullPage) {
    return <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex items-center justify-center">{content}</div>;
  }

  return content;
};
