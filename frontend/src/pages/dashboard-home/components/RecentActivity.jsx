import React from 'react';
import Icon from 'components/AppIcon';

const RecentActivity = () => {
  const activities = [
    {
      id: 1,
      type: 'document_upload',
      title: 'Uploaded Financial Report',
      description: 'Q3_Financial_Report.pdf',
      timestamp: new Date(Date.now() - 1800000),
      icon: 'Upload',
      color: 'blue'
    },
    {
      id: 2,
      type: 'conversation_start',
      title: 'Started new conversation',
      description: 'Research Paper Discussion',
      timestamp: new Date(Date.now() - 3600000),
      icon: 'MessageCircle',
      color: 'blue'
    },
    {
      id: 3,
      type: 'document_analysis',
      title: 'Analysis completed',
      description: 'Legal_Contract.pdf processed',
      timestamp: new Date(Date.now() - 7200000),
      icon: 'CheckCircle',
      color: 'green'
    },
    {
      id: 4,
      type: 'project_creation',
      title: 'New project created',
      description: 'Q4 Strategy workspace',
      timestamp: new Date(Date.now() - 10800000),
      icon: 'FolderPlus',
      color: 'amber'
    },
    {
      id: 5,
      type: 'conversation_export',
      title: 'Conversation exported',
      description: 'Marketing Strategy Analysis',
      timestamp: new Date(Date.now() - 14400000),
      icon: 'Download',
      color: 'slate'
    }
  ];

  const getIconStyle = (color) => {
    const map = {
      blue: { bg: 'bg-[#EFF6FF]', text: 'text-[#3B82F6]' },
      green: { bg: 'bg-[#F0FDF4]', text: 'text-[#22C55E]' },
      amber: { bg: 'bg-[#FFFBEB]', text: 'text-[#F59E0B]' },
      slate: { bg: 'bg-[#F1F5F9]', text: 'text-[#64748B]' },
    };
    return map[color] || map.blue;
  };

  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return 'Just now';
  };

  return (
    <div
      className="bg-white border border-[#E2E8F0] rounded-2xl p-6"
      style={{ boxShadow: '0 10px 25px rgba(15, 23, 42, 0.05)' }}
    >
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-base font-bold text-[#0F172A]">Recent Activity</h3>
        <button className="text-xs font-semibold text-[#3B82F6] hover:text-[#2563EB] transition-colors">
          View All
        </button>
      </div>

      <div className="space-y-1">
        {activities.map((activity) => {
          const style = getIconStyle(activity.color);
          return (
            <div
              key={activity.id}
              className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#F8FAFC] transition-all duration-200 cursor-pointer group"
            >
              <div className={`w-8 h-8 ${style.bg} rounded-lg flex items-center justify-center flex-shrink-0`}>
                <Icon name={activity.icon} size={15} className={style.text} />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#0F172A] truncate group-hover:text-[#3B82F6] transition-colors">
                  {activity.title}
                </p>
                <p className="text-[11px] text-[#94A3B8] truncate">
                  {activity.description}
                </p>
              </div>

              <span className="text-[11px] text-[#94A3B8] flex-shrink-0 whitespace-nowrap">
                {formatTimeAgo(activity.timestamp)}
              </span>
            </div>
          );
        })}
      </div>

      {/* Summary footer */}
      <div className="mt-5 pt-4 border-t border-[#F1F5F9]">
        <div className="flex items-center justify-between">
          <span className="text-xs text-[#64748B]">Today's Activity</span>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-[#22C55E] rounded-full"></span>
              <span className="text-xs text-[#64748B]">5 actions</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-[#3B82F6] rounded-full"></span>
              <span className="text-xs text-[#64748B]">3 uploads</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecentActivity;