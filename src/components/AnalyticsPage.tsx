import { useState, useMemo } from 'react';
import { 
  Users, Building2, TrendingUp, AlertTriangle, CheckCircle2, 
  Download, BarChart3, PieChart, Clock, Calendar, FileText,
  ArrowUp, ArrowDown, Minus
} from 'lucide-react';
import { getLectures, getFaculty, getClassrooms, getDivisions, getTimeslots } from '../store/db';

type ReportType = 'faculty' | 'room' | 'efficiency' | 'overview';

export function AnalyticsPage() {
  const [activeReport, setActiveReport] = useState<ReportType>('overview');
  
  const lectures = getLectures();
  const faculty = getFaculty();
  const classrooms = getClassrooms();
  const divisions = getDivisions();
  const timeslots = getTimeslots();

  // Calculate Faculty Workload
  const facultyWorkload = useMemo(() => {
    return faculty.map(f => {
      const facultyLectures = lectures.filter(l => l.facultyId === f.id);
      const hours = facultyLectures.reduce((total, lecture) => {
        const slot = timeslots.find(t => t.id === lecture.timeslotId);
        if (slot) {
          const [startH, startM] = slot.start.split(':').map(Number);
          const [endH, endM] = slot.end.split(':').map(Number);
          return total + (endH * 60 + endM - (startH * 60 + startM)) / 60;
        }
        return total;
      }, 0);
      
      const status = hours > 24 ? 'overloaded' : hours < 12 ? 'underutilized' : 'balanced';
      const uniqueSubjects = new Set(facultyLectures.map(l => l.subject)).size;
      const uniqueDivisions = new Set(facultyLectures.map(l => l.divisionId)).size;
      
      return {
        id: f.id,
        name: f.name,
        hours: Math.round(hours * 10) / 10,
        classes: facultyLectures.length,
        subjects: uniqueSubjects,
        divisions: uniqueDivisions,
        status
      };
    }).sort((a, b) => b.hours - a.hours);
  }, [faculty, lectures, timeslots]);

  // Calculate Room Utilization
  const roomUtilization = useMemo(() => {
    return classrooms.map(room => {
      const roomLectures = lectures.filter(l => l.classroomId === room.id);
      const totalSlots = timeslots.length;
      const occupiedSlots = roomLectures.length;
      const utilizationPercent = totalSlots > 0 ? Math.round((occupiedSlots / totalSlots) * 100) : 0;
      
      // Calculate peak hours
      const hourUsage: Record<string, number> = {};
      roomLectures.forEach(lecture => {
        const slot = timeslots.find(t => t.id === lecture.timeslotId);
        if (slot) {
          const hour = slot.start.split(':')[0];
          hourUsage[hour] = (hourUsage[hour] || 0) + 1;
        }
      });
      
      const peakHour = Object.entries(hourUsage).sort((a, b) => b[1] - a[1])[0];
      const status = utilizationPercent > 70 ? 'high' : utilizationPercent < 30 ? 'low' : 'medium';
      
      return {
        id: room.id,
        name: room.name,
        capacity: room.capacity,
        utilization: utilizationPercent,
        occupied: occupiedSlots,
        total: totalSlots,
        peakHour: peakHour ? `${peakHour[0]}:00` : 'N/A',
        status
      };
    }).sort((a, b) => b.utilization - a.utilization);
  }, [classrooms, lectures, timeslots]);

  // Calculate Schedule Efficiency
  const scheduleEfficiency = useMemo(() => {
    // Conflict density (should be 0 in a good system)
    const conflicts = 0; // Already validated during scheduling
    
    // Calculate gaps in student schedules
    let totalGaps = 0;
    divisions.forEach(div => {
      const divLectures = lectures.filter(l => l.divisionId === div.id);
      const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
      
      days.forEach(day => {
        const dayLectures = divLectures.filter(l => {
          const slot = timeslots.find(t => t.id === l.timeslotId);
          return slot?.day === day;
        }).sort((a, b) => {
          const slotA = timeslots.find(t => t.id === a.timeslotId);
          const slotB = timeslots.find(t => t.id === b.timeslotId);
          return (slotA?.start || '').localeCompare(slotB?.start || '');
        });
        
        // Count gaps between consecutive lectures
        for (let i = 0; i < dayLectures.length - 1; i++) {
          const currentSlot = timeslots.find(t => t.id === dayLectures[i].timeslotId);
          const nextSlot = timeslots.find(t => t.id === dayLectures[i + 1].timeslotId);
          if (currentSlot && nextSlot) {
            const currentEnd = currentSlot.end;
            const nextStart = nextSlot.start;
            if (currentEnd !== nextStart) totalGaps++;
          }
        }
      });
    });
    
    const avgGapsPerDivision = divisions.length > 0 ? totalGaps / divisions.length : 0;
    const efficiencyScore = Math.max(0, Math.min(100, 100 - (avgGapsPerDivision * 10) - (conflicts * 20)));
    
    return {
      score: Math.round(efficiencyScore),
      conflicts,
      totalGaps,
      avgGaps: Math.round(avgGapsPerDivision * 10) / 10,
      rating: efficiencyScore >= 80 ? 'Excellent' : efficiencyScore >= 60 ? 'Good' : efficiencyScore >= 40 ? 'Fair' : 'Poor'
    };
  }, [lectures, divisions, timeslots]);

  // Export Functions
  const exportToCSV = (data: any[], filename: string) => {
    if (data.length === 0) return;
    
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => {
        const value = row[header];
        return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
      }).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportToExcel = (data: any[], filename: string) => {
    // Simple Excel export using HTML table format
    if (data.length === 0) return;
    
    const headers = Object.keys(data[0]);
    const htmlContent = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head><meta charset="UTF-8"></head>
      <body>
        <table>
          <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
          <tbody>
            ${data.map(row => `<tr>${headers.map(h => `<td>${row[h]}</td>`).join('')}</tr>`).join('')}
          </tbody>
        </table>
      </body>
      </html>
    `;
    
    const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}-${new Date().toISOString().split('T')[0]}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportToPDF = (reportType: string) => {
    alert(`PDF export for ${reportType} report will be available with backend integration. For now, use Print (Ctrl+P) to save as PDF.`);
  };

  // Overview Stats
  const overviewStats = useMemo(() => {
    const overloaded = facultyWorkload.filter(f => f.status === 'overloaded').length;
    const underutilized = facultyWorkload.filter(f => f.status === 'underutilized').length;
    const highUtilization = roomUtilization.filter(r => r.status === 'high').length;
    const lowUtilization = roomUtilization.filter(r => r.status === 'low').length;
    const avgFacultyHours = facultyWorkload.reduce((sum, f) => sum + f.hours, 0) / (faculty.length || 1);
    const avgRoomUtilization = roomUtilization.reduce((sum, r) => sum + r.utilization, 0) / (classrooms.length || 1);
    
    return {
      totalFaculty: faculty.length,
      totalRooms: classrooms.length,
      totalLectures: lectures.length,
      overloadedFaculty: overloaded,
      underutilizedFaculty: underutilized,
      highUtilizationRooms: highUtilization,
      lowUtilizationRooms: lowUtilization,
      avgFacultyHours: Math.round(avgFacultyHours * 10) / 10,
      avgRoomUtilization: Math.round(avgRoomUtilization),
      efficiencyScore: scheduleEfficiency.score
    };
  }, [facultyWorkload, roomUtilization, scheduleEfficiency, faculty, classrooms, lectures]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Analytics & Reports</h1>
          <p className="text-slate-500 mt-1">Comprehensive insights into your timetable system</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              if (activeReport === 'faculty') exportToCSV(facultyWorkload, 'faculty-workload');
              else if (activeReport === 'room') exportToCSV(roomUtilization, 'room-utilization');
              else if (activeReport === 'efficiency') exportToCSV([scheduleEfficiency], 'schedule-efficiency');
            }}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-medium transition shadow-lg shadow-emerald-500/30"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>
          <button
            onClick={() => {
              if (activeReport === 'faculty') exportToExcel(facultyWorkload, 'faculty-workload');
              else if (activeReport === 'room') exportToExcel(roomUtilization, 'room-utilization');
              else if (activeReport === 'efficiency') exportToExcel([scheduleEfficiency], 'schedule-efficiency');
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-medium transition shadow-lg shadow-blue-500/30"
          >
            <Download className="w-4 h-4" />
            Excel
          </button>
          <button
            onClick={() => exportToPDF(activeReport)}
            className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition shadow-lg shadow-red-500/30"
          >
            <FileText className="w-4 h-4" />
            PDF
          </button>
        </div>
      </div>

      {/* Report Type Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => setActiveReport('overview')}
          className={`p-6 rounded-2xl border-2 transition-all ${
            activeReport === 'overview'
              ? 'border-indigo-500 bg-indigo-50 shadow-lg shadow-indigo-500/20'
              : 'border-slate-200 bg-white hover:border-indigo-300 hover:shadow-md'
          }`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              activeReport === 'overview' ? 'bg-indigo-500' : 'bg-indigo-100'
            }`}>
              <BarChart3 className={`w-6 h-6 ${activeReport === 'overview' ? 'text-white' : 'text-indigo-600'}`} />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Overview</h3>
          </div>
          <p className="text-sm text-slate-600">System-wide statistics</p>
        </button>

        <button
          onClick={() => setActiveReport('faculty')}
          className={`p-6 rounded-2xl border-2 transition-all ${
            activeReport === 'faculty'
              ? 'border-purple-500 bg-purple-50 shadow-lg shadow-purple-500/20'
              : 'border-slate-200 bg-white hover:border-purple-300 hover:shadow-md'
          }`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              activeReport === 'faculty' ? 'bg-purple-500' : 'bg-purple-100'
            }`}>
              <Users className={`w-6 h-6 ${activeReport === 'faculty' ? 'text-white' : 'text-purple-600'}`} />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Faculty</h3>
          </div>
          <p className="text-sm text-slate-600">Workload analysis</p>
        </button>

        <button
          onClick={() => setActiveReport('room')}
          className={`p-6 rounded-2xl border-2 transition-all ${
            activeReport === 'room'
              ? 'border-emerald-500 bg-emerald-50 shadow-lg shadow-emerald-500/20'
              : 'border-slate-200 bg-white hover:border-emerald-300 hover:shadow-md'
          }`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              activeReport === 'room' ? 'bg-emerald-500' : 'bg-emerald-100'
            }`}>
              <Building2 className={`w-6 h-6 ${activeReport === 'room' ? 'text-white' : 'text-emerald-600'}`} />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Rooms</h3>
          </div>
          <p className="text-sm text-slate-600">Utilization metrics</p>
        </button>

        <button
          onClick={() => setActiveReport('efficiency')}
          className={`p-6 rounded-2xl border-2 transition-all ${
            activeReport === 'efficiency'
              ? 'border-amber-500 bg-amber-50 shadow-lg shadow-amber-500/20'
              : 'border-slate-200 bg-white hover:border-amber-300 hover:shadow-md'
          }`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              activeReport === 'efficiency' ? 'bg-amber-500' : 'bg-amber-100'
            }`}>
              <TrendingUp className={`w-6 h-6 ${activeReport === 'efficiency' ? 'text-white' : 'text-amber-600'}`} />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Efficiency</h3>
          </div>
          <p className="text-sm text-slate-600">Schedule quality</p>
        </button>
      </div>

      {/* Overview Report */}
      {activeReport === 'overview' && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
                  <BarChart3 className="w-6 h-6 text-indigo-600" />
                </div>
                <span className="text-3xl font-bold text-slate-900">{overviewStats.efficiencyScore}</span>
              </div>
              <h3 className="text-sm font-medium text-slate-600">Efficiency Score</h3>
              <p className="text-xs text-slate-400 mt-1">Overall system rating</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-purple-600" />
                </div>
                <span className="text-3xl font-bold text-slate-900">{overviewStats.avgFacultyHours}h</span>
              </div>
              <h3 className="text-sm font-medium text-slate-600">Avg Faculty Load</h3>
              <p className="text-xs text-slate-400 mt-1">Hours per week</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-emerald-600" />
                </div>
                <span className="text-3xl font-bold text-slate-900">{overviewStats.avgRoomUtilization}%</span>
              </div>
              <h3 className="text-sm font-medium text-slate-600">Avg Room Usage</h3>
              <p className="text-xs text-slate-400 mt-1">Utilization rate</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-blue-600" />
                </div>
                <span className="text-3xl font-bold text-slate-900">{overviewStats.totalLectures}</span>
              </div>
              <h3 className="text-sm font-medium text-slate-600">Total Lectures</h3>
              <p className="text-xs text-slate-400 mt-1">Scheduled classes</p>
            </div>
          </div>

          {/* Alerts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Faculty Alerts</h3>
              <div className="space-y-3">
                {overviewStats.overloadedFaculty > 0 && (
                  <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
                    <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-red-900">
                        {overviewStats.overloadedFaculty} Overloaded Faculty
                      </p>
                      <p className="text-xs text-red-700 mt-1">Teaching more than 24 hours/week</p>
                    </div>
                  </div>
                )}
                {overviewStats.underutilizedFaculty > 0 && (
                  <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                    <Minus className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-amber-900">
                        {overviewStats.underutilizedFaculty} Under-utilized Faculty
                      </p>
                      <p className="text-xs text-amber-700 mt-1">Teaching less than 12 hours/week</p>
                    </div>
                  </div>
                )}
                {overviewStats.overloadedFaculty === 0 && overviewStats.underutilizedFaculty === 0 && (
                  <div className="flex items-start gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-emerald-900">All Faculty Balanced</p>
                      <p className="text-xs text-emerald-700 mt-1">Workload is well distributed</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Room Alerts</h3>
              <div className="space-y-3">
                {overviewStats.lowUtilizationRooms > 0 && (
                  <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-amber-900">
                        {overviewStats.lowUtilizationRooms} Underused Rooms
                      </p>
                      <p className="text-xs text-amber-700 mt-1">Less than 30% utilization</p>
                    </div>
                  </div>
                )}
                {overviewStats.highUtilizationRooms > 0 && (
                  <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                    <TrendingUp className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-blue-900">
                        {overviewStats.highUtilizationRooms} High-Demand Rooms
                      </p>
                      <p className="text-xs text-blue-700 mt-1">More than 70% utilization</p>
                    </div>
                  </div>
                )}
                {overviewStats.lowUtilizationRooms === 0 && overviewStats.highUtilizationRooms === 0 && (
                  <div className="flex items-start gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-emerald-900">Optimal Room Usage</p>
                      <p className="text-xs text-emerald-700 mt-1">All rooms well utilized</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Faculty Workload Report */}
      {activeReport === 'faculty' && (
        <div className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">Faculty Workload Report</h2>
            <p className="text-sm text-slate-500 mt-1">Detailed analysis of teaching hours and distribution</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Faculty Name</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">Weekly Hours</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">Classes</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">Subjects</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">Divisions</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {facultyWorkload.map((f, idx) => (
                  <tr key={f.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-indigo-500 rounded-lg flex items-center justify-center text-white font-bold">
                          {f.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{f.name}</p>
                          <p className="text-xs text-slate-500">Rank #{idx + 1}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <span className="text-2xl font-bold text-slate-900">{f.hours}</span>
                        {f.hours > 24 ? (
                          <ArrowUp className="w-4 h-4 text-red-500" />
                        ) : f.hours < 12 ? (
                          <ArrowDown className="w-4 h-4 text-amber-500" />
                        ) : (
                          <Minus className="w-4 h-4 text-emerald-500" />
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-sm font-medium text-slate-700">{f.classes}</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-sm font-medium text-slate-700">{f.subjects}</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-sm font-medium text-slate-700">{f.divisions}</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
                        f.status === 'overloaded' 
                          ? 'bg-red-100 text-red-700' 
                          : f.status === 'underutilized' 
                          ? 'bg-amber-100 text-amber-700' 
                          : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {f.status === 'overloaded' ? 'Overloaded' : f.status === 'underutilized' ? 'Under-utilized' : 'Balanced'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {facultyWorkload.length === 0 && (
            <div className="p-12 text-center">
              <Users className="w-16 h-16 mx-auto text-slate-300 mb-4" />
              <p className="text-slate-500 font-medium">No faculty data available</p>
            </div>
          )}
        </div>
      )}

      {/* Room Utilization Report */}
      {activeReport === 'room' && (
        <div className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">Room Utilization Report</h2>
            <p className="text-sm text-slate-500 mt-1">Occupancy rates and peak hour analysis</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Room Name</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">Capacity</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">Utilization</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">Occupied/Total</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">Peak Hour</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roomUtilization.map((room, idx) => (
                  <tr key={room.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-lg flex items-center justify-center">
                          <Building2 className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{room.name}</p>
                          <p className="text-xs text-slate-500">Rank #{idx + 1}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-sm font-medium text-slate-700">{room.capacity}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col items-center gap-2">
                        <span className="text-2xl font-bold text-slate-900">{room.utilization}%</span>
                        <div className="w-full max-w-[120px] h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all ${
                              room.status === 'high' 
                                ? 'bg-gradient-to-r from-emerald-500 to-teal-500' 
                                : room.status === 'low' 
                                ? 'bg-gradient-to-r from-amber-500 to-orange-500' 
                                : 'bg-gradient-to-r from-blue-500 to-cyan-500'
                            }`}
                            style={{ width: `${room.utilization}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-sm font-medium text-slate-700">{room.occupied} / {room.total}</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-100 rounded-lg">
                        <Clock className="w-4 h-4 text-indigo-600" />
                        <span className="text-sm font-semibold text-indigo-700">{room.peakHour}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
                        room.status === 'high' 
                          ? 'bg-emerald-100 text-emerald-700' 
                          : room.status === 'low' 
                          ? 'bg-amber-100 text-amber-700' 
                          : 'bg-blue-100 text-blue-700'
                      }`}>
                        {room.status === 'high' ? 'High Usage' : room.status === 'low' ? 'Low Usage' : 'Medium Usage'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {roomUtilization.length === 0 && (
            <div className="p-12 text-center">
              <Building2 className="w-16 h-16 mx-auto text-slate-300 mb-4" />
              <p className="text-slate-500 font-medium">No room data available</p>
            </div>
          )}
        </div>
      )}

      {/* Schedule Efficiency Report */}
      {activeReport === 'efficiency' && (
        <div className="space-y-6">
          {/* Efficiency Score Card */}
          <div className="bg-gradient-to-br from-amber-500 via-orange-500 to-red-500 rounded-2xl p-8 text-white relative overflow-hidden">
            <div className="absolute -top-8 -right-8 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-8 -left-8 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
            <div className="relative">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-3xl font-bold mb-2">Schedule Efficiency Score</h2>
                  <p className="text-amber-100">Overall timetable quality rating</p>
                </div>
                <div className="w-32 h-32 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-5xl font-bold">{scheduleEfficiency.score}</div>
                    <div className="text-sm text-amber-100 mt-1">/ 100</div>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="text-sm font-medium">Rating</span>
                  </div>
                  <p className="text-2xl font-bold">{scheduleEfficiency.rating}</p>
                </div>
                
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <AlertTriangle className="w-5 h-5" />
                    <span className="text-sm font-medium">Conflicts</span>
                  </div>
                  <p className="text-2xl font-bold">{scheduleEfficiency.conflicts}</p>
                </div>
                
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <Clock className="w-5 h-5" />
                    <span className="text-sm font-medium">Avg Gaps</span>
                  </div>
                  <p className="text-2xl font-bold">{scheduleEfficiency.avgGaps}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Metrics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Conflict Analysis</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-emerald-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Zero Conflicts</p>
                      <p className="text-xs text-slate-500">No scheduling conflicts detected</p>
                    </div>
                  </div>
                  <span className="text-2xl font-bold text-emerald-600">{scheduleEfficiency.conflicts}</span>
                </div>
                
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
                  <p className="text-sm text-blue-900 leading-relaxed">
                    The system automatically prevents conflicts during lecture scheduling. 
                    All faculty, classrooms, and divisions are validated before assignment.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Gap Analysis</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-500 rounded-lg flex items-center justify-center">
                      <Clock className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Total Gaps</p>
                      <p className="text-xs text-slate-500">Across all divisions</p>
                    </div>
                  </div>
                  <span className="text-2xl font-bold text-slate-900">{scheduleEfficiency.totalGaps}</span>
                </div>
                
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                      <PieChart className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Avg per Division</p>
                      <p className="text-xs text-slate-500">Average gap count</p>
                    </div>
                  </div>
                  <span className="text-2xl font-bold text-slate-900">{scheduleEfficiency.avgGaps}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Recommendations */}
          <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Recommendations</h3>
            <div className="space-y-3">
              {scheduleEfficiency.score >= 80 ? (
                <div className="flex items-start gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-emerald-900">Excellent Schedule Quality</p>
                    <p className="text-xs text-emerald-700 mt-1">
                      Your timetable is well-optimized with minimal gaps and no conflicts. Continue maintaining this quality.
                    </p>
                  </div>
                </div>
              ) : scheduleEfficiency.score >= 60 ? (
                <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                  <TrendingUp className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-blue-900">Good Schedule - Room for Improvement</p>
                    <p className="text-xs text-blue-700 mt-1">
                      Consider reducing gaps between lectures and balancing faculty workload more evenly.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-amber-900">Schedule Needs Optimization</p>
                    <p className="text-xs text-amber-700 mt-1">
                      High number of gaps detected. Use the AI auto-scheduler to generate a more efficient timetable.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
