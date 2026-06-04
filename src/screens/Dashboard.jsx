import React, { useMemo } from 'react';
import { UserCheck, Clock, Users, ArrowRight, Download, Settings, BarChart2, ShieldCheck, UserPlus } from 'lucide-react';
import { db, getDayString } from '../services/db';
import { excelExport } from '../services/excelExport';

export default function Dashboard({ employees, logs, onNavigate, addToast }) {
  // Dynamic Date Header
  const dateString = useMemo(() => {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return new Date().toLocaleDateString(undefined, options);
  }, []);

  // Compute live metrics
  const stats = useMemo(() => {
    const totalWorkers = employees.length;
    const todayStr = getDayString(0);
    
    // Distinct employees who checked in today
    const todayLogs = logs.filter(l => l.timestamp.startsWith(todayStr));
    const presentToday = new Set(todayLogs.map(l => l.employeeId)).size;
    
    // On-Time Rate today
    const onTimeTodayCount = todayLogs.filter(l => l.status === 'On Time').length;
    const onTimeRate = presentToday > 0 ? Math.round((onTimeTodayCount / todayLogs.length) * 100) : 0;

    return { totalWorkers, presentToday, onTimeRate };
  }, [employees, logs]);

  // Compute 7-day attendance intensity for heatmap (offset 6 days ago to today)
  const heatmapDays = useMemo(() => {
    const days = [];
    const totalEmployees = employees.length || 1;
    
    for (let i = 6; i >= 0; i--) {
      const dateStr = getDayString(i);
      const dayLogs = logs.filter(l => l.timestamp.startsWith(dateStr));
      const presentCount = new Set(dayLogs.map(l => l.employeeId)).size;
      
      const attendancePercent = (presentCount / totalEmployees) * 100;
      
      let intensityClass = 'h-empty';
      if (attendancePercent > 0 && attendancePercent <= 30) intensityClass = 'h-low';
      else if (attendancePercent > 30 && attendancePercent <= 65) intensityClass = 'h-medium';
      else if (attendancePercent > 65 && attendancePercent <= 90) intensityClass = 'h-high';
      else if (attendancePercent > 90) intensityClass = 'h-full';
      
      // Get weekday letter (S, M, T, W, T, F, S)
      const dateObj = new Date();
      dateObj.setDate(dateObj.getDate() - i);
      const dayName = dateObj.toLocaleDateString(undefined, { weekday: 'narrow' });
      
      days.push({
        dayName,
        dateStr,
        presentCount,
        percent: Math.round(attendancePercent),
        intensityClass
      });
    }
    return days;
  }, [employees, logs]);

  const handleExport = (e) => {
    e.stopPropagation(); // Avoid navigating when clicking export button
    try {
      excelExport.exportReport(logs, employees);
      addToast({
        title: 'Export Successful',
        message: 'Daily attendance sheet downloaded as .XLSX',
        type: 'success'
      });
    } catch (err) {
      console.error(err);
      addToast({
        title: 'Export Failed',
        message: 'Could not generate excel report.',
        type: 'danger'
      });
    }
  };

  return (
    <div className="screen">
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div className="header-logo-placeholder">SA</div>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 800, letterSpacing: '-0.3px', lineHeight: 1.1 }}>SAMS</h2>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Security Attendance Management</p>
          </div>
        </div>
        <button 
          className="user-delete-btn" 
          onClick={() => onNavigate('registered-users')}
          title="Manage Database"
          style={{ backgroundColor: 'var(--bg-surface)' }}
        >
          <Settings size={18} className="text-secondary" />
        </button>
      </div>

      {/* Dynamic Date & Day Card */}
      <div className="home-overview">
        <div className="home-overview-left">
          <span className="overview-title">Dashboard Overview</span>
          <span className="overview-date">{dateString}</span>
        </div>
        <div className="menu-icon-wrapper" style={{ backgroundColor: 'rgba(99, 102, 241, 0.15)', color: 'var(--primary)' }}>
          <ShieldCheck size={20} />
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="metrics-grid">
        <div className="metric-card">
          <span className="metric-label">Total Workers</span>
          <span className="metric-value">{stats.totalWorkers}</span>
          <span className="metric-trend trend-up">
            <Users size={10} /> Active Staff
          </span>
        </div>
        
        <div className="metric-card success">
          <span className="metric-label">On-Time Rate</span>
          <span className="metric-value">{stats.onTimeRate}%</span>
          <span className="metric-trend trend-up">
            <Clock size={10} /> Target: 90%+
          </span>
        </div>
        
        <div className="metric-card warning">
          <span className="metric-label">Present Today</span>
          <span className="metric-value">{stats.presentToday}</span>
          <span className="metric-trend trend-up">
            <UserCheck size={10} /> Checked-In
          </span>
        </div>
      </div>

      {/* 7-Day Attendance Heatmap */}
      <div className="heatmap-container">
        <div className="heatmap-title-row">
          <h3 style={{ fontSize: '14px', fontWeight: 600 }}>7-Day Attendance Trend</h3>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Past Week</span>
        </div>
        
        <div className="heatmap-grid">
          {heatmapDays.map((day, idx) => (
            <div key={idx} className="heatmap-day" title={`${day.presentCount} present (${day.percent}%) on ${day.dateStr}`}>
              <div className={`heatmap-block ${day.intensityClass}`} />
              <span className="heatmap-day-label">{day.dayName}</span>
            </div>
          ))}
        </div>
        
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px', fontSize: '9px', color: 'var(--text-secondary)' }}>
          <span>Low</span>
          <div style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#064e3b' }} />
          <div style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#047857' }} />
          <div style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#10b981' }} />
          <div style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#34d399' }} />
          <span>High</span>
        </div>
      </div>

      {/* System Navigation Menu */}
      <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '10px' }}>System Control Actions</h3>
      
      <div className="menu-section">
        {/* Take Attendance */}
        <div className="menu-item" onClick={() => onNavigate('scan-attendance')}>
          <div className="menu-item-left">
            <div className="menu-icon-wrapper">
              <UserCheck size={18} />
            </div>
            <div>
              <div className="menu-item-title">Take Attendance</div>
              <div className="menu-item-desc">Launch quick facial scan terminal</div>
            </div>
          </div>
          <ArrowRight size={16} className="text-muted" />
        </div>

        {/* Register Employee */}
        <div className="menu-item" onClick={() => onNavigate('register-employee')}>
          <div className="menu-item-left">
            <div className="menu-icon-wrapper">
              <UserPlus size={18} />
            </div>
            <div>
              <div className="menu-item-title">Register Employee</div>
              <div className="menu-item-desc">Enroll face pattern & credentials</div>
            </div>
          </div>
          <ArrowRight size={16} className="text-muted" />
        </div>

        {/* Registered Users */}
        <div className="menu-item" onClick={() => onNavigate('registered-users')}>
          <div className="menu-item-left">
            <div className="menu-icon-wrapper" style={{ color: 'var(--warning)', backgroundColor: 'rgba(245, 158, 11, 0.15)' }}>
              <Users size={18} />
            </div>
            <div>
              <div className="menu-item-title">Registered Users</div>
              <div className="menu-item-desc">Manage employee biometric database</div>
            </div>
          </div>
          <ArrowRight size={16} className="text-muted" />
        </div>

        {/* Attendance Report Today (with direct Excel Export action button) */}
        <div className="menu-item" onClick={() => onNavigate('registered-users') /* or just trigger excel direct */}>
          <div className="menu-item-left">
            <div className="menu-icon-wrapper" style={{ color: 'var(--danger)', backgroundColor: 'rgba(239, 68, 68, 0.15)' }}>
              <Download size={18} />
            </div>
            <div>
              <div className="menu-item-title">Attendance Report</div>
              <div className="menu-item-desc">Today's logs compiler & exporter</div>
            </div>
          </div>
          <button className="menu-item-export-btn" onClick={handleExport}>
            <Download size={12} /> Excel
          </button>
        </div>

        {/* Workforce Analytics */}
        <div className="menu-item" onClick={() => onNavigate('workforce-analytics')}>
          <div className="menu-item-left">
            <div className="menu-icon-wrapper" style={{ color: '#8b5cf6', backgroundColor: 'rgba(139, 92, 246, 0.15)' }}>
              <BarChart2 size={18} />
            </div>
            <div>
              <div className="menu-item-title">Workforce Analytics</div>
              <div className="menu-item-desc">Detailed logs, ratios & trends</div>
            </div>
          </div>
          <ArrowRight size={16} className="text-muted" />
        </div>
      </div>
    </div>
  );
}
