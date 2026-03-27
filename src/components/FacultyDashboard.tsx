import { useState, useMemo } from 'react';
import { 
  Calendar, Clock, BookOpen, AlertCircle, TrendingUp, 
  Bell, Users, CheckCircle2, XCircle, ArrowRight, CalendarDays
} from 'lucide-react';
import { getLectures, getFaculty, getClassrooms, getDivisions, getTimeslots } from '../store/db';

interface FacultyDashboardProps {
  facultyId: string;
}

export function FacultyDashboard({ facultyId }: FacultyDashboardProps) {
  const [selectedDay, setSelectedDay] = useState<string>('Monday');
  
  const lectures = getLectures();
  const faculty = getFaculty();
  const classrooms = getClassrooms();
  const divisions = getDivisions();
  const timeslots = getTimeslots();

  const currentFaculty = faculty.find(f => f.id === facultyId);
  const myLectures = lectures.filter(l => l.facultyId === facultyId);

  // Calculate weekly workload
  const weeklyHours = useMemo(() => {
    const hours = myLectures.reduce((total, lecture) => {
      const slot = timeslots.find(t => t.id === lecture.timeslotId);
      if (slot) {
        const [startH, startM] = slot.start.split(':').map(Number);
        const [endH, endM] = slot.end.split(':').map(Number);
        const duration = (endH * 60 + endM - (startH * 60 + startM)) / 60;
        return total + duration;
      }
      return total;
    }, 0);
    return Math.round(hours * 10) / 10;
  }, [myLectures, timeslots]);

  // Get today's lectures
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const todayLectures = myLectures.filter(l => {
    const slot = timeslots.find(t => t.id === l.timeslotId);
    return slot?.day === selectedDay;
  }).sort((a, b) => {
    const slotA = timeslots.find(t => t.id === a.timeslotId);
    const slotB = timeslots.find(t => t.id === b.timeslotId);
    if (!slotA || !slotB) return 0;
    return slotA.start.localeCompare(slotB.start);
  });

  // Get upcoming lectures (next 7 days)
  const upcomingLectures = myLectures.slice(0, 5);

  // Calculate stats
  const totalClasses = myLectures.length;
  const uniqueSubjects = new Set(myLectures.map(l => l.subject)).size;
  const uniqueDivisions = new Set(myLectures.map(l => l.divisionId)).size;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Welcome Header */}
      <div className="bg-gradient-to-br from-indigo-500 via-purple-600 to-violet-600 rounded-2xl p-8 text-white relative overflow-hidden">
        <div className="absolute -top-8 -right-8 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-8 -left-8 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
        <div className="relative">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold mb-2">Welcome back, {currentFaculty?.name}!</h1>
              <p className="text-indigo-100">Here's your teaching schedule overview</p>
            </div>
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <Users className="w-8 h-8 text-white" />
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{totalClasses}</p>
                  <p className="text-sm text-indigo-100">Total Classes</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                  <Clock className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{weeklyHours}h</p>
                  <p className="text-sm text-indigo-100">Weekly Hours</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{uniqueDivisions}</p>
                  <p className="text-sm text-indigo-100">Divisions</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Workload Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/60 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Weekly Workload</h2>
              <p className="text-sm text-slate-500 mt-1">Your teaching hours distribution</p>
            </div>
            <div className={`px-4 py-2 rounded-xl font-semibold text-sm ${
              weeklyHours > 24 
                ? 'bg-red-100 text-red-700' 
                : weeklyHours > 18 
                ? 'bg-amber-100 text-amber-700' 
                : 'bg-emerald-100 text-emerald-700'
            }`}>
              {weeklyHours > 24 ? 'Overloaded' : weeklyHours > 18 ? 'High Load' : 'Balanced'}
            </div>
          </div>

          <div className="space-y-4">
            {days.map(day => {
              const dayLectures = myLectures.filter(l => {
                const slot = timeslots.find(t => t.id === l.timeslotId);
                return slot?.day === day;
              });
              const dayHours = dayLectures.reduce((total, lecture) => {
                const slot = timeslots.find(t => t.id === lecture.timeslotId);
                if (slot) {
                  const [startH, startM] = slot.start.split(':').map(Number);
                  const [endH, endM] = slot.end.split(':').map(Number);
                  return total + (endH * 60 + endM - (startH * 60 + startM)) / 60;
                }
                return total;
              }, 0);
              const percentage = (dayHours / 6) * 100;

              return (
                <div key={day}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-slate-700">{day}</span>
                    <span className="text-sm text-slate-500">{dayLectures.length} classes • {dayHours.toFixed(1)}h</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${
                        dayHours > 5 
                          ? 'bg-gradient-to-r from-red-500 to-rose-500' 
                          : dayHours > 3 
                          ? 'bg-gradient-to-r from-amber-500 to-orange-500' 
                          : 'bg-gradient-to-r from-emerald-500 to-teal-500'
                      }`}
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {weeklyHours > 24 && (
            <div className="mt-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-red-900">Workload Warning</p>
                <p className="text-xs text-red-700 mt-1">
                  You're teaching {weeklyHours} hours per week, which exceeds the recommended 24-hour limit. 
                  Consider requesting workload adjustment.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <button className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-indigo-50 to-purple-50 hover:from-indigo-100 hover:to-purple-100 rounded-xl transition group">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-500 rounded-lg flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-sm font-semibold text-slate-800">Request Leave</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition" />
              </button>

              <button className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-cyan-50 hover:from-blue-100 hover:to-cyan-100 rounded-xl transition group">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                    <Users className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-sm font-semibold text-slate-800">Swap Lecture</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition" />
              </button>

              <button className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-emerald-50 to-teal-50 hover:from-emerald-100 hover:to-teal-100 rounded-xl transition group">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center">
                    <Bell className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-sm font-semibold text-slate-800">Notifications</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 bg-emerald-500 text-white text-xs font-bold rounded-full">3</span>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition" />
                </div>
              </button>
            </div>
          </div>

          <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl p-6 text-white">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-lg font-bold">Teaching Stats</h3>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-amber-100">Subjects</span>
                <span className="font-bold">{uniqueSubjects}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-amber-100">Divisions</span>
                <span className="font-bold">{uniqueDivisions}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-amber-100">Avg. Hours/Day</span>
                <span className="font-bold">{(weeklyHours / 5).toFixed(1)}h</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Today's Schedule */}
      <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Today's Schedule</h2>
            <p className="text-sm text-slate-500 mt-1">Your classes for {selectedDay}</p>
          </div>
          <div className="flex gap-2">
            {days.map(day => (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                  selectedDay === day
                    ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {day.slice(0, 3)}
              </button>
            ))}
          </div>
        </div>

        {todayLectures.length === 0 ? (
          <div className="text-center py-12">
            <CalendarDays className="w-16 h-16 mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500 font-medium">No classes scheduled for {selectedDay}</p>
            <p className="text-sm text-slate-400 mt-1">Enjoy your free day!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {todayLectures.map(lecture => {
              const slot = timeslots.find(t => t.id === lecture.timeslotId);
              const classroom = classrooms.find(c => c.id === lecture.classroomId);
              const division = divisions.find(d => d.id === lecture.divisionId);

              return (
                <div
                  key={lecture.id}
                  className="flex items-center gap-4 p-4 bg-gradient-to-r from-slate-50 to-slate-100/50 hover:from-indigo-50 hover:to-purple-50 rounded-xl border border-slate-200/60 hover:border-indigo-200 transition group"
                >
                  <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex flex-col items-center justify-center text-white shrink-0">
                    <span className="text-xs font-medium">{slot?.start}</span>
                    <span className="text-[10px] text-indigo-200">to</span>
                    <span className="text-xs font-medium">{slot?.end}</span>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-bold text-slate-900 mb-1">{lecture.subject}</h3>
                    <div className="flex items-center gap-4 text-sm text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-slate-400" />
                        {division?.name}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-slate-400" />
                        {classroom?.name}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button className="p-2 bg-emerald-100 text-emerald-600 hover:bg-emerald-200 rounded-lg transition">
                      <CheckCircle2 className="w-5 h-5" />
                    </button>
                    <button className="p-2 bg-red-100 text-red-600 hover:bg-red-200 rounded-lg transition">
                      <XCircle className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Upcoming Lectures */}
      <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
        <h2 className="text-xl font-bold text-slate-900 mb-4">Upcoming Lectures</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {upcomingLectures.map(lecture => {
            const slot = timeslots.find(t => t.id === lecture.timeslotId);
            const classroom = classrooms.find(c => c.id === lecture.classroomId);
            const division = divisions.find(d => d.id === lecture.divisionId);

            return (
              <div
                key={lecture.id}
                className="p-4 bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-xl border border-slate-200/60 hover:shadow-lg hover:shadow-slate-200/40 transition"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
                    <BookOpen className="w-5 h-5 text-white" />
                  </div>
                  <span className="px-2 py-1 bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg">
                    {slot?.day}
                  </span>
                </div>
                <h3 className="font-bold text-slate-900 mb-2">{lecture.subject}</h3>
                <div className="space-y-1 text-sm text-slate-600">
                  <p className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-slate-400" />
                    {slot?.start} - {slot?.end}
                  </p>
                  <p className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-400" />
                    {division?.name}
                  </p>
                  <p className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-slate-400" />
                    {classroom?.name}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
