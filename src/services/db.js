// localStorage-based Database Service for Employees and Attendance logs

const EMPLOYEES_KEY = 'sams_employees_v2';
const ATTENDANCE_KEY = 'sams_attendance_v2';

const INITIAL_EMPLOYEES = [];


// Helper to get formatted date string (YYYY-MM-DD)
export const getDayString = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - offsetDays);
  return d.toISOString().split('T')[0];
};

// Seed historical attendance logs for the past 7 days
const generateSeedAttendance = () => {
  const logs = [];
  const employees = INITIAL_EMPLOYEES;
  
  // Seed for past 7 days (including today)
  for (let i = 6; i >= 0; i--) {
    const dateStr = getDayString(i);
    
    employees.forEach(emp => {
      // Simulate that some employees are present (e.g. 85% attendance rate)
      const isPresent = Math.random() < 0.88;
      if (isPresent) {
        // Decide if on-time (before 09:00) or late
        const isOnTime = Math.random() < 0.85;
        const hour = isOnTime ? 8 : 9;
        const minute = isOnTime ? Math.floor(Math.random() * 59) : Math.floor(Math.random() * 20);
        
        const timestamp = `${dateStr}T0${hour}:${minute < 10 ? '0' + minute : minute}:00Z`;
        
        logs.push({
          id: `log_${emp.id}_${dateStr}`,
          employeeId: emp.id,
          employeeName: emp.name,
          timestamp: timestamp,
          status: isOnTime ? 'On Time' : 'Late',
          device: 'Front Entrance Terminal'
        });
      }
    });
  }
  return logs;
};

export const db = {
  getEmployees: () => {
    const data = localStorage.getItem(EMPLOYEES_KEY);
    if (!data) {
      localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(INITIAL_EMPLOYEES));
      return INITIAL_EMPLOYEES;
    }
    return JSON.parse(data);
  },

  saveEmployees: (employees) => {
    localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(employees));
  },

  addEmployee: (employeeData) => {
    const employees = db.getEmployees();
    const newEmp = {
      id: `emp_${Date.now()}`,
      name: employeeData.name,
      age: parseInt(employeeData.age) || 30,
      mobile: employeeData.mobile || '',
      email: employeeData.email || '',
      faceHash: employeeData.faceHash || `face_vector_${Date.now()}`,
      faceDescriptor: employeeData.faceDescriptor || null,
      registeredAt: new Date().toISOString(),
      rank: employees.length + 1,
      attendanceRate: 100
    };
    employees.push(newEmp);
    db.saveEmployees(employees);
    return newEmp;
  },

  deleteEmployee: (id) => {
    let employees = db.getEmployees();
    employees = employees.filter(e => e.id !== id);
    db.saveEmployees(employees);
    
    // Also remove their attendance logs
    let logs = db.getAttendanceLogs();
    logs = logs.filter(l => l.employeeId !== id);
    db.saveAttendanceLogs(logs);
  },

  getAttendanceLogs: () => {
    const data = localStorage.getItem(ATTENDANCE_KEY);
    if (!data) {
      const seedLogs = generateSeedAttendance();
      localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(seedLogs));
      return seedLogs;
    }
    return JSON.parse(data);
  },

  saveAttendanceLogs: (logs) => {
    localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(logs));
  },

  addAttendanceLog: (employeeId) => {
    const employees = db.getEmployees();
    const emp = employees.find(e => e.id === employeeId);
    if (!emp) return null;

    const logs = db.getAttendanceLogs();
    
    // Check if already checked in today
    const todayStr = getDayString(0);
    const existingLog = logs.find(l => l.employeeId === employeeId && l.timestamp.startsWith(todayStr));
    if (existingLog) {
      return { log: existingLog, isDuplicate: true };
    }

    const now = new Date();
    // On-time if before 9:00 AM
    const isOnTime = now.getHours() < 9 || (now.getHours() === 9 && now.getMinutes() === 0);
    
    const newLog = {
      id: `log_${employeeId}_${Date.now()}`,
      employeeId: emp.id,
      employeeName: emp.name,
      timestamp: now.toISOString(),
      status: isOnTime ? 'On Time' : 'Late',
      device: 'Self Scan Web App'
    };
    
    logs.push(newLog);
    db.saveAttendanceLogs(logs);
    
    // Update employee rank/attendanceRate recalculating based on the last 7 days
    db.updateEmployeeStats(employeeId);
    
    return { log: newLog, isDuplicate: false };
  },

  updateEmployeeStats: (employeeId) => {
    const employees = db.getEmployees();
    const logs = db.getAttendanceLogs();
    
    const empIndex = employees.findIndex(e => e.id === employeeId);
    if (empIndex === -1) return;
    
    // Calculate attendance rate in the last 7 days
    const totalDays = 7;
    let presentCount = 0;
    
    for (let i = 0; i < totalDays; i++) {
      const dateStr = getDayString(i);
      const isPresent = logs.some(l => l.employeeId === employeeId && l.timestamp.startsWith(dateStr));
      if (isPresent) presentCount++;
    }
    
    const attendanceRate = Math.round((presentCount / totalDays) * 100);
    employees[empIndex].attendanceRate = attendanceRate;
    
    // Sort all by attendance rate to re-rank
    const sorted = [...employees].sort((a, b) => b.attendanceRate - a.attendanceRate);
    employees.forEach(e => {
      const rankIdx = sorted.findIndex(s => s.id === e.id);
      e.rank = rankIdx + 1;
    });
    
    db.saveEmployees(employees);
  },

  resetDatabase: () => {
    localStorage.removeItem(EMPLOYEES_KEY);
    localStorage.removeItem(ATTENDANCE_KEY);
    // Reload items
    db.getEmployees();
    db.getAttendanceLogs();
  }
};
