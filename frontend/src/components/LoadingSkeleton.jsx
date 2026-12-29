import React from 'react';

const LoadingSkeleton = ({ type = 'cards', count = 3 }) => {
  const skeletons = Array(count).fill(0);

  if (type === 'cards') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {skeletons.map((_, i) => (
          <div key={i} className="glass-panel rounded-2xl p-6 h-32 animate-pulse flex flex-col justify-between">
            <div className="h-4 bg-border rounded w-1/3"></div>
            <div className="h-8 bg-border rounded w-2/3 my-2"></div>
            <div className="h-3 bg-border rounded w-1/2"></div>
          </div>
        ))}
      </div>
    );
  }

  if (type === 'table') {
    return (
      <div className="glass-panel rounded-2xl p-6 animate-pulse">
        <div className="h-6 bg-border rounded w-1/4 mb-6"></div>
        <div className="space-y-4">
          {skeletons.map((_, i) => (
            <div key={i} className="flex justify-between items-center py-3 border-b border-border border-opacity-30">
              <div className="h-4 bg-border rounded w-1/5"></div>
              <div className="h-4 bg-border rounded w-1/6"></div>
              <div className="h-4 bg-border rounded w-1/4"></div>
              <div className="h-4 bg-border rounded w-1/12"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === 'chart') {
    return (
      <div className="glass-panel rounded-2xl p-6 h-80 animate-pulse flex flex-col justify-between">
        <div className="h-5 bg-border rounded w-1/4 mb-4"></div>
        <div className="flex items-end gap-2 h-48 px-4">
          <div className="h-[20%] bg-border rounded w-full"></div>
          <div className="h-[60%] bg-border rounded w-full"></div>
          <div className="h-[40%] bg-border rounded w-full"></div>
          <div className="h-[80%] bg-border rounded w-full"></div>
          <div className="h-[50%] bg-border rounded w-full"></div>
          <div className="h-[90%] bg-border rounded w-full"></div>
        </div>
        <div className="h-4"></div>
      </div>
    );
  }

  return null;
};

export default LoadingSkeleton;
