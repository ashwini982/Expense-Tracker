import React from 'react';

const GlassCard = ({ children, className = '', ...props }) => {
  return (
    <div
      className={`glass-panel rounded-2xl p-6 shadow-glass hover:shadow-glass-lg transition-all duration-300 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default GlassCard;
