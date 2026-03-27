import { useState, useEffect } from 'react';
import { 
  Calendar, Clock, Users, BookOpen, MapPin, TrendingUp, 
  Target, Star, ChevronRight, Bell, 
  Filter, Sparkles
} from 'lucide-react';
import { getFaculty, getDivisions, getClassrooms, getTimeslots, getLectures } from '../store/db';

export function StudentDashboard() {
  const [selectedDivision, setSelectedDivision] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [mounted, setMounted] = useState(false);

  const faculty = getFaculty();
  const divisions = getDivisions();
  const classrooms = getClassrooms();
  const timeslots = getTimeslots();
  const lectures = getLectures();

  useEffect(() => {
    setMounted(true);
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Filter lectures by selected division
  const filteredLectures = selectedDivision
    ? lectures.filter(l => l.divisionId === selectedDivision)
    : lectures;

  // Get today's lectures
  const today = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][currentTime.getDay()];
  const todayLectures = filteredLectures.filter(l => {
    const slot = timeslots.find(t => t.id === l.timeslotId);
    return slot?.day === today;
  });

  // Get upcoming lecture
  const currentTimeStr = currentTime.toTimeString().slice(0, 5);
  const upcomingLecture = todayLectures.find(l => {
    const slot = timeslots.find(t => t.id === l.timeslotId);
    return slot && slot.start > currentTimeStr;
  });

  // Get current lecture
  const currentLecture = todayLectures.find(l => {
    const slot = timeslots.find(t => t.id === l.timeslotId);
    return slot && slot.start <= currentTimeStr && slot.end >= currentTimeStr;
  });

  // Get unique subjects
  const subjects = [...new Set(filteredLectures.map(l => l.subject))];

  // Get stats
  const totalClasses = filteredLectures.length;
  const uniqueFaculty = [...new Set(filteredLectures.map(l => l.facultyId))].length;
  const uniqueRooms = [...new Set(filteredLectures.map(l => l.classroomId))].length;

  // Get weekly schedule summary
  const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const weeklySchedule = weekDays.map(day => ({
    day,
    count: filteredLectures.filter(l => {
      const slot = timeslots.find(t => t.id === l.timeslotId);
      return slot?.day === day;
    }).length
  }));

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Hero Section with Gradient */}
      <div className={`relative overflow-hidden bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 rounded-3xl p-8 text-white transition-all duration-1000 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
        
        <div className="relative z-10">
          <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-5 h-5 text-yellow-300 animate-pulse" />
                <span className="text-sm font-medium text-white/80">Welcome back!</span>
              </div>
              <h1 className="text-4xl font-bold mb-2">Your Schedule</h1>
              <p className="text-white/80 text-lg">
                {currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              </p>
            </div>
            <div className="text-right">
              <div className="text-5xl font-bold mb-1">
                {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div className="text-white/80 text-sm">Live Time</div>
            </div>
          </div>

          {/* Current/Upcoming Lecture Card */}
          {currentLecture ? (
            <div className="bg-white/20 backdrop-blur-xl border border-white/30 rounded-2xl p-6 animate-pulse-slow">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span className="text-sm font-semibold text-green-100">LIVE NOW</span>
              </div>
              <h3 className="text-2xl font-bold mb-2">
                {currentLecture.subject}
              </h3>
              <div className="flex items-center gap-4 text-white/90">
                <span className="flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  {faculty.find(f => f.id === currentLecture.facultyId)?.name}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  {classrooms.find(c => c.id === currentLecture.classroomId)?.name}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  {timeslots.find(t => t.id === currentLecture.timeslotId)?.start} - {timeslots.find(t => t.id === currentLecture.timeslotId)?.end}
                </span>
              </div>
            </div>
          ) : upcomingLecture ? (
            <div className="bg-white/20 backdrop-blur-xl border border-white/30 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-3">
                <Bell className="w-4 h-4 text-blue-300" />
                <span className="text-sm font-semibold text-blue-100">UP NEXT</span>
              </div>
              <h3 className="text-2xl font-bold mb-2">
                {upcomingLecture.subject}
              </h3>
              <div className="flex items-center gap-4 text-white/90">
                <span className="flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  {faculty.find(f => f.id === upcomingLecture.facultyId)?.name}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  {classrooms.find(c => c.id === upcomingLecture.classroomId)?.name}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  {timeslots.find(t => t.id === upcomingLecture.timeslotId)?.start}
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-white/20 backdrop-blur-xl border border-white/30 rounded-2xl p-6 text-center">
              <Calendar className="w-12 h-12 mx-auto mb-3 text-white/60" />
              <p className="text-lg font-medium">No more classes today! 🎉</p>
              <p className="text-white/70 text-sm mt-1">Enjoy your free time</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Stats */}
      <div className={`grid grid-cols-2 lg:grid-cols-4 gap-4 transition-all duration-1000 delay-100 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl p-5 text-white relative overflow-hidden group hover:scale-105 transition-transform duration-300">
          <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="relative z-10">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-3">
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="text-3xl font-bold mb-1">{totalClasses}</div>
            <div className="text-blue-100 text-sm">Total Classes</div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl p-5 text-white relative overflow-hidden group hover:scale-105 transition-transform duration-300">
          <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="relative z-10">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-3">
              <Users className="w-6 h-6" />
            </div>
            <div className="text-3xl font-bold mb-1">{uniqueFaculty}</div>
            <div className="text-purple-100 text-sm">Professors</div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-500 to-teal-500 rounded-2xl p-5 text-white relative overflow-hidden group hover:scale-105 transition-transform duration-300">
          <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="relative z-10">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-3">
              <MapPin className="w-6 h-6" />
            </div>
            <div className="text-3xl font-bold mb-1">{uniqueRooms}</div>
            <div className="text-emerald-100 text-sm">Locations</div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl p-5 text-white relative overflow-hidden group hover:scale-105 transition-transform duration-300">
          <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="relative z-10">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-3">
              <Target className="w-6 h-6" />
            </div>
            <div className="text-3xl font-bold mb-1">{subjects.length}</div>
            <div className="text-orange-100 text-sm">Subjects</div>
          </div>
        </div>
      </div>

      {/* Filter Section */}
      <div className={`bg-white rounded-2xl border border-slate-200/60 p-6 shadow-sm transition-all duration-1000 delay-200 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
              <Filter className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Filter Your Schedule</h3>
              <p className="text-sm text-slate-500">Select your division to view personalized timetable</p>
            </div>
          </div>
          <select
            value={selectedDivision}
            onChange={e => setSelectedDivision(e.target.value)}
            className="px-4 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition shadow-lg hover:shadow-xl"
          >
            <option value="">All Divisions</option>
            {divisions.map(d => (
              <option key={d.id} value={d.id}>Division {d.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Weekly Overview */}
      <div className={`bg-white rounded-2xl border border-slate-200/60 p-6 shadow-sm transition-all duration-1000 delay-300 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Weekly Overview</h3>
              <p className="text-sm text-slate-500">Your class distribution across the week</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-3">
          {weeklySchedule.map((day, index) => {
            const isToday = day.day === today;
            const maxCount = Math.max(...weeklySchedule.map(d => d.count), 1);
            const heightPercent = (day.count / maxCount) * 100;
            
            return (
              <div key={day.day} className="text-center">
                <div className="h-32 flex items-end justify-center mb-3">
                  <div 
                    className={`w-full rounded-t-xl transition-all duration-500 ${
                      isToday 
                        ? 'bg-gradient-to-t from-indigo-500 to-purple-600 shadow-lg' 
                        : 'bg-gradient-to-t from-slate-200 to-slate-300'
                    }`}
                    style={{ 
                      height: `${heightPercent}%`,
                      animationDelay: `${index * 100}ms`
                    }}
                  >
                    <div className="flex items-center justify-center h-full">
                      <span className={`text-lg font-bold ${isToday ? 'text-white' : 'text-slate-600'}`}>
                        {day.count}
                      </span>
                    </div>
                  </div>
                </div>
                <div className={`text-sm font-medium ${isToday ? 'text-indigo-600' : 'text-slate-600'}`}>
                  {day.day.slice(0, 3)}
                </div>
                {isToday && (
                  <div className="mt-1">
                    <span className="inline-block w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Today's Schedule */}
      <div className={`bg-white rounded-2xl border border-slate-200/60 p-6 shadow-sm transition-all duration-1000 delay-400 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Today's Classes</h3>
              <p className="text-sm text-slate-500">{todayLectures.length} classes scheduled for {today}</p>
            </div>
          </div>
        </div>

        {todayLectures.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Calendar className="w-10 h-10 text-blue-600" />
            </div>
            <p className="text-lg font-medium text-slate-600 mb-1">No classes today!</p>
            <p className="text-sm text-slate-400">Enjoy your day off 🎉</p>
          </div>
        ) : (
          <div className="space-y-3">
            {todayLectures
              .sort((a, b) => {
                const slotA = timeslots.find(t => t.id === a.timeslotId);
                const slotB = timeslots.find(t => t.id === b.timeslotId);
                return (slotA?.start || '').localeCompare(slotB?.start || '');
              })
              .map((lecture, index) => {
                const slot = timeslots.find(t => t.id === lecture.timeslotId);
                const facultyMember = faculty.find(f => f.id === lecture.facultyId);
                const classroom = classrooms.find(c => c.id === lecture.classroomId);
                const isNow = slot && slot.start <= currentTimeStr && slot.end >= currentTimeStr;
                const isPast = slot && slot.end < currentTimeStr;

                return (
                  <div
                    key={lecture.id}
                    className={`group relative overflow-hidden rounded-xl border-2 p-4 transition-all duration-300 hover:shadow-lg ${
                      isNow
                        ? 'border-green-400 bg-gradient-to-r from-green-50 to-emerald-50 shadow-md'
                        : isPast
                        ? 'border-slate-200 bg-slate-50 opacity-60'
                        : 'border-indigo-200 bg-gradient-to-r from-indigo-50 to-purple-50 hover:border-indigo-400'
                    }`}
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    {isNow && (
                      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-green-400 to-emerald-400" />
                    )}
                    
                    <div className="flex items-start gap-4">
                      <div className={`shrink-0 w-16 h-16 rounded-xl flex flex-col items-center justify-center font-bold ${
                        isNow
                          ? 'bg-green-500 text-white'
                          : isPast
                          ? 'bg-slate-300 text-slate-600'
                          : 'bg-indigo-500 text-white'
                      }`}>
                        <div className="text-xs opacity-80">{slot?.start}</div>
                        <div className="text-xs opacity-60">to</div>
                        <div className="text-xs opacity-80">{slot?.end}</div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h4 className="text-lg font-bold text-slate-900">{lecture.subject}</h4>
                          {isNow && (
                            <span className="shrink-0 px-2 py-1 bg-green-500 text-white text-xs font-bold rounded-full flex items-center gap-1">
                              <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                              LIVE
                            </span>
                          )}
                        </div>
                        
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-sm text-slate-600">
                            <Users className="w-4 h-4 text-indigo-500" />
                            <span className="font-medium">{facultyMember?.name}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-slate-600">
                            <MapPin className="w-4 h-4 text-purple-500" />
                            <span>{classroom?.name}</span>
                          </div>
                        </div>
                      </div>

                      <ChevronRight className={`w-5 h-5 transition-transform group-hover:translate-x-1 ${
                        isNow ? 'text-green-500' : isPast ? 'text-slate-400' : 'text-indigo-500'
                      }`} />
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* Subjects Grid */}
      {subjects.length > 0 && (
        <div className={`bg-white rounded-2xl border border-slate-200/60 p-6 shadow-sm transition-all duration-1000 delay-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-pink-100 flex items-center justify-center">
              <Star className="w-5 h-5 text-pink-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Your Subjects</h3>
              <p className="text-sm text-slate-500">{subjects.length} subjects this semester</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {subjects.map((subject, index) => {
              const subjectLectures = filteredLectures.filter(l => l.subject === subject);
              const colors = [
                'from-blue-500 to-cyan-500',
                'from-purple-500 to-pink-500',
                'from-emerald-500 to-teal-500',
                'from-orange-500 to-red-500',
                'from-indigo-500 to-purple-500',
                'from-rose-500 to-pink-500',
                'from-cyan-500 to-blue-500',
                'from-amber-500 to-orange-500',
              ];
              const color = colors[index % colors.length];

              return (
                <div
                  key={subject}
                  className={`group relative overflow-hidden bg-gradient-to-br ${color} rounded-xl p-4 text-white hover:scale-105 transition-transform duration-300 cursor-pointer`}
                >
                  <div className="absolute top-0 right-0 w-16 h-16 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
                  <div className="relative z-10">
                    <div className="text-2xl font-bold mb-1">{subjectLectures.length}</div>
                    <div className="text-sm text-white/90 font-medium line-clamp-2">{subject}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
