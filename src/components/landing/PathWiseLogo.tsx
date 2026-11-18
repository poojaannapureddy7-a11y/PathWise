import React from 'react';
import { Navigation2 } from 'lucide-react';

interface PathWiseLogoProps {
  className?: string;
  onClick?: () => void;
}

export const PathWiseLogo: React.FC<PathWiseLogoProps> = ({ className = '', onClick }) => {
  const content = (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#2563EB] to-[#3B82F6] flex items-center justify-center text-white shadow-sm shadow-blue-600/30">
        <Navigation2 className="w-4 h-4 fill-white" aria-hidden="true" />
      </span>
      <span className="text-base font-extrabold tracking-tight text-white">PATHWISE</span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-lg cursor-pointer"
      >
        {content}
      </button>
    );
  }

  return content;
};
