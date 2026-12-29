import React from 'react';
import GlassCard from './GlassCard';
import { motion } from 'framer-motion';

const StatCard = ({ title, value, icon: Icon, trend, glowClass = 'glow-primary' }) => {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
    >
      <GlassCard className={`relative overflow-hidden ${glowClass}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-text-muted">{title}</p>
            <h3 className="text-3xl font-bold mt-2 tracking-tight">{value}</h3>
            {trend && (
              <p className={`text-xs mt-2 font-medium flex items-center gap-1 ${trend.type === 'up' ? 'text-success' : 'text-danger'}`}>
                <span>{trend.type === 'up' ? '↑' : '↓'}</span>
                <span>{trend.value}</span>
                <span className="text-text-muted font-normal ml-1">vs last month</span>
              </p>
            )}
          </div>
          <div className="p-3 rounded-xl bg-primary bg-opacity-10 border border-primary border-opacity-20 flex items-center justify-center">
            {Icon && <Icon className="h-6 w-6 text-primary" />}
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-40" />
      </GlassCard>
    </motion.div>
  );
};

export default StatCard;
