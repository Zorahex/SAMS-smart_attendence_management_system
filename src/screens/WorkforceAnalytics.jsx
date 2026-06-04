import React, { useMemo } from 'react';
import { ArrowLeft, Award, Calendar, CheckSquare, Percent, TrendingUp } from 'lucide-react';
import { db, getDayString } from '../services/db';

export default function WorkforceAnalytics({ employees, logs, onNavigate }) {
  // 1. Compute 2x2 Metrics
  const analyticsData = useMemo(() => {
    const totalEmployee = employees.length;
    const todayStr = getDayString(0);
    const todayLogs = logs.filter(l => l.timestamp.startsWith(todayStr));
    const todayVerified = new Set(todayLogs.map(l => l.employeeId)).size;
    
    // Average attendance rate over last 7 days
    let sumAttendanceRate = 0;
    employees.forEach(e => {
      sumAttendanceRate += e.attendanceRate || 0;
    });
    const attendanceRate = employees.length > 0 
      ? Math.round(sumAttendanceRate / employees.length) 
      : 0;
      
    // On-time rate of today's attendance logs
    const onTimeCount = todayLogs.filter(l => l.status === 'On Time').length;
    const onTimeRate = todayLogs.length > 0 
      ? Math.round((onTimeCount / todayLogs.length) * 100) 
      : 0;

    return { todayVerified, totalEmployee, attendanceRate, onTimeRate };
  }, [employees, logs]);

  // 2. Compute 7-day historical percentages for horizontal bar charts
  const historicalTrend = useMemo(() => {
    const data = [];
    const totalCount = employees.length || 1;
    
    for (let i = 6; i >= 0; i--) {
      const dateStr = getDayString(i);
      const dayLogs = logs.filter(l => l.timestamp.startsWith(dateStr));
      const presentCount = new Set(dayLogs.map(l => l.employeeId)).size;
      
      const percent = Math.round((presentCount / totalCount) * 100);
      
      // Formatted date (e.g. "Jun 03")
      const dateObj = new Date();
      dateObj.setDate(dateObj.getDate() - i);
      const dateLabel = dateObj.toLocaleDateString(undefined, { month: 'short', day: '2-digit' });
      
      data.push({
        dateLabel,
        percent,
        count: presentCount
      });
    }
    return data;
  }, [employees, logs]);

  // 3. Top Performing Leaderboard
  const leaderboard = useMemo(() => {
    // Sort employees by attendanceRate descending
    return [...employees]
      .sort((a, b) => b.attendanceRate - a.attendanceRate)
      .slice(0, 5); // top 5
  }, [employees]);

  // Get initials for profile placeholder
  const getInitials = (name) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <div className="screen" style={{ overflowY: 'auto' }}>
      {/* Screen Header */}
      <div className="screen-header">
        <button className="header-back-btn" onClick={() => onNavigate('dashboard')}>
          <ArrowLeft size={16} /> Back
        </button>
        <span className="screen-title">Workforce Analytics</span>
        <div style={{ width: 24 }} />
      </div>

      {/* Overview Metrics Grid (2x2 Layout) */}
      <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '16px' }}>
        <div className="metric-card" style={{ padding: '14px' }}>
          <span className="metric-label">Today Verified</span>
          <span className="metric-value" style={{ fontSize: '24px' }}>{analyticsData.todayVerified}</span>
          <span className="metric-trend trend-up">
            <CheckSquare size={12} /> Verified Scans
          </span>
        </div>

        <div className="metric-card" style={{ padding: '14px' }}>
          <span className="metric-label">Total Employee</span>
          <span className="metric-value" style={{ fontSize: '24px' }}>{analyticsData.totalEmployee}</span>
          <span className="metric-trend trend-up">
            <TrendingUp size={12} /> Registered Staff
          </span>
        </div>

        <div className="metric-card success" style={{ padding: '14px' }}>
          <span className="metric-label">Attendance Rate</span>
          <span className="metric-value" style={{ fontSize: '24px' }}>{analyticsData.attendanceRate}%</span>
          <span className="metric-trend trend-up">
            <Percent size={12} /> Weekly Avg
          </span>
        </div>

        <div className="metric-card success" style={{ padding: '14px' }}>
          <span className="metric-label">On-Time Rate</span>
          <span className="metric-value" style={{ fontSize: '24px' }}>{analyticsData.onTimeRate}%</span>
          <span className="metric-trend trend-up">
            <Calendar size={12} /> Target Met
          </span>
        </div>
      </div>

      {/* Expanded 7-Day Trend (Horizontal Chart) */}
      <div className="expanded-trend">
        <h3 className="expanded-trend-title">7-Day Attendance Rate</h3>
        <div className="trend-bars-container">
          {historicalTrend.map((item, idx) => (
            <div key={idx} className="trend-bar-row">
              <span className="trend-bar-label">{item.dateLabel}</span>
              <div className="trend-bar-track">
                <div className="trend-bar-fill" style={{ width: `${item.percent}%` }} />
              </div>
              <span className="trend-bar-value">{item.percent}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* Ranking Leaderboard */}
      <div className="leaderboard-section">
        <h3 className="leaderboard-title">
          <span><Award size={16} className="text-warning" style={{ marginRight: '6px', verticalAlign: 'middle' }} />Consistency Leaderboard</span>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Top 5</span>
        </h3>
        
        <div className="leaderboard-list">
          {leaderboard.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '24px 12px',
              color: 'var(--text-secondary)',
              fontSize: '13px',
              border: '1px dashed var(--border)',
              borderRadius: '12px',
              backgroundColor: 'var(--bg-primary)'
            }}>
              No registered employees to rank.
            </div>
          ) : (
            leaderboard.map((emp, index) => {
              const rank = index + 1;
              let rankClass = 'rank-other';
              if (rank === 1) rankClass = 'rank-1';
              else if (rank === 2) rankClass = 'rank-2';
              else if (rank === 3) rankClass = 'rank-3';

              return (
                <div key={emp.id} className="leaderboard-row">
                  <div className="leaderboard-row-left">
                    <span className={`rank-badge ${rankClass}`}>{rank}</span>
                    <div className="leaderboard-avatar">
                      {getInitials(emp.name)}
                    </div>
                    <div>
                      <span className="leaderboard-name">{emp.name}</span>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Age: {emp.age}</div>
                    </div>
                  </div>
                  <span className="leaderboard-rate">
                    {emp.attendanceRate}%
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
