import * as XLSX from 'xlsx';

export const excelExport = {
  exportReport: (logs, employees) => {
    const todayStr = new Date().toISOString().split('T')[0];
    
    // Prepare spreadsheet rows
    const dataRows = [];
    
    // Title Section
    dataRows.push(['SAMS BIOMETRIC FACIAL ATTENDANCE SYSTEM']);
    dataRows.push(['DAILY ATTENDANCE REPORT', `Date: ${new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`]);
    dataRows.push([]);
    
    // Stats Section
    const presentToday = logs.filter(l => l.timestamp.startsWith(todayStr)).length;
    const totalWorkers = employees.length;
    const todayLogs = logs.filter(l => l.timestamp.startsWith(todayStr));
    const onTimeToday = todayLogs.filter(l => l.status === 'On Time').length;
    const onTimeRate = presentToday > 0 ? Math.round((onTimeToday / presentToday) * 100) : 100;
    
    dataRows.push(['OVERVIEW METRICS']);
    dataRows.push(['Total Employees Enrolled', totalWorkers]);
    dataRows.push(['Present Today', presentToday]);
    dataRows.push(['On-Time Rate Today', `${onTimeRate}%`]);
    dataRows.push([]);
    
    // Headers
    dataRows.push([
      'Log ID',
      'Employee ID',
      'Employee Name',
      'Scan Date',
      'Scan Time',
      'Verification Status',
      'Terminal Device'
    ]);
    
    // Fill data rows
    // Sort logs descending by timestamp
    const sortedLogs = [...logs].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    sortedLogs.forEach(log => {
      const dt = new Date(log.timestamp);
      dataRows.push([
        log.id,
        log.employeeId,
        log.employeeName,
        dt.toLocaleDateString(),
        dt.toLocaleTimeString(),
        log.status,
        log.device
      ]);
    });
    
    // Create Worksheet
    const worksheet = XLSX.utils.aoa_to_sheet(dataRows);
    
    // Set column widths
    worksheet['!cols'] = [
      { wch: 22 }, // Log ID
      { wch: 15 }, // Employee ID
      { wch: 22 }, // Employee Name
      { wch: 12 }, // Scan Date
      { wch: 12 }, // Scan Time
      { wch: 18 }, // Verification Status
      { wch: 24 }  // Terminal Device
    ];
    
    // Create Workbook
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Attendance Report');
    
    // Trigger download
    XLSX.writeFile(workbook, `SAMS_Attendance_Report_${todayStr}.xlsx`);
  }
};
