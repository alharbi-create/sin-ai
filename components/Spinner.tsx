
import React from 'react';

interface SpinnerProps {
  large?: boolean;
}

export const Spinner: React.FC<SpinnerProps> = ({ large = false }) => {
  const sizeClasses = large ? 'h-12 w-12' : 'h-5 w-5';
  const borderClasses = large ? 'border-4' : 'border-2';

  return (
    <div
      className={`animate-spin rounded-full ${sizeClasses} ${borderClasses} border-t-transparent border-white`}
      role="status"
    >
      <span className="sr-only">Loading...</span>
    </div>
  );
};
