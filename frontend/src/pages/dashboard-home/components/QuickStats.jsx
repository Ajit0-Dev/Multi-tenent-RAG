import React from 'react';
import Icon from 'components/AppIcon';
import { motion } from 'framer-motion';

const fadeInUp = {
  hidden: { opacity: 0, y: 15 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.08, duration: 0.3, ease: [0.4, 0, 0.2, 1] }
  })
};

const QuickStats = ({ stats }) => {
  const statItems = [
    {
      label: 'Total Documents',
      value: stats.totalDocuments || 0,
      change: `+${stats.documentsThisWeek || 0} this week`,
      icon: 'FileText',
      positive: true
    },
    {
      label: 'Conversations',
      value: stats.totalConversations || 0,
      change: `+${stats.conversationsThisWeek || 0} this week`,
      icon: 'MessageCircle',
      positive: true
    },
    {
      label: 'Avg Latency',
      value: stats.averageResponseTime || '0s',
      change: 'Optimal',
      icon: 'Zap',
      positive: true
    },
    {
      label: 'Success Rate',
      value: stats.successRate || '100%',
      change: 'Excellent',
      icon: 'Target',
      positive: true
    }
  ];

  return (
    <div
      className="bg-white border border-[#E2E8F0] rounded-2xl p-6"
      style={{ boxShadow: '0 10px 25px rgba(15, 23, 42, 0.05)' }}
    >
      <div className="flex items-center gap-2 mb-5">
        <div className="w-1 h-5 bg-[#3B82F6] rounded-full" />
        <h3 className="text-base font-bold text-[#0F172A]">Quick Status</h3>
      </div>

      <div className="space-y-3">
        {statItems.map((item, index) => (
          <motion.div
            key={index}
            custom={index}
            initial="hidden"
            animate="visible"
            variants={fadeInUp}
            className="flex items-center gap-3 p-3 rounded-xl bg-[#F8FAFC] border border-transparent hover:border-[#93C5FD] hover:bg-white transition-all duration-250 group cursor-default"
          >
            <div className="w-9 h-9 bg-[#EFF6FF] rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-[#3B82F6] transition-colors duration-300">
              <Icon name={item.icon} size={18} className="text-[#3B82F6] group-hover:text-white transition-colors duration-300" />
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">{item.label}</p>
              <p className="text-lg font-bold text-[#0F172A]">{item.value}</p>
            </div>

            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${item.positive ? 'text-[#22C55E] bg-[#F0FDF4]' : 'text-[#EF4444] bg-[#FEF2F2]'
              }`}>
              {item.change}
            </span>
          </motion.div>
        ))}
      </div>

      {/* Weekly Activity Bar */}
      <div className="mt-6 pt-5 border-t border-[#F1F5F9]">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-semibold text-[#64748B]">Weekly Activity</span>
          <span className="text-xs font-bold text-[#22C55E] bg-[#F0FDF4] px-2 py-0.5 rounded-full">+12%</span>
        </div>
        <div className="h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: '75%' }}
            transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
            className="h-full bg-[#3B82F6] rounded-full"
          />
        </div>
      </div>
    </div>
  );
};

export default QuickStats;