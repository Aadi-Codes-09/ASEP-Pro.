import { useState, useEffect } from 'react';
import { Login } from './components/Login';
import { Sidebar, type Page } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { StudentDashboard } from './components/StudentDashboard';
import { FacultyDashboard } from './components/FacultyDashboard';
import { AnalyticsPage } from './components/AnalyticsPage';
import { AutoSchedulerPage } from './components/AutoSchedulerPage';
import { NotificationCenter, requestNotificationPermission } from './components/NotificationCenter';
import { AIAssistant, AIAssistantButton } from './components/AIAssistant';
import { FacultyPage } from './components/FacultyPage';
import { ClassroomPage } from './components/ClassroomPage';
import { DivisionPage } from './components/DivisionPage';
import { SubjectPage } from './components/SubjectPage';
import { TimeslotPage } from './components/TimeslotPage';
import { SchedulePage } from './components/SchedulePage';
import { TimetablePage } from './components/TimetablePage';
import { seedData, getLectures } from './store/db';
import { Bell, User, Menu, GraduationCap, Users as UsersIcon } from 'lucide-react';

const PAGE_TITLES: Record<Page, string> = {
  dashboard: 'Dashboard',
  analytics: 'Analytics & Reports',
  autoscheduler: 'AI Auto-Scheduler',
  faculty: 'Faculty Management',
  classroom: 'Classroom Management',
  division: 'Division Management',
  subject: 'Subject Management',
  timeslots: 'Time Slot Configuration',
  schedule: 'Manual Schedule',
  timetable: 'Timetable View',
};

const PAGE_DESCRIPTIONS: Record<Page, string> = {
  dashboard: 'System overview & statistics',
  analytics: 'Comprehensive insights & reports',
  autoscheduler: 'AI-powered timetable generation',
  faculty: 'Add and manage faculty members',
  classroom: 'Configure rooms and labs',
  division: 'Manage class divisions',
  subject: 'Manage master list of subjects',
  timeslots: 'Set up available time slots',
  schedule: 'Create and assign lectures manually',
  timetable: 'View weekly schedule grid',
};

export function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<'admin' | 'student' | 'faculty'>('admin');
  const [facultyId, setFacultyId] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false);
  const [aiAssistantOpen, setAiAssistantOpen] = useState(false);

  useEffect(() => {
    seedData();
    // Request notification permission on first load
    requestNotificationPermission();
  }, []);

  const handleLogin = (role: 'admin' | 'student' | 'faculty', fId?: string) => {
    setUserRole(role);
    setIsLoggedIn(true);
    if (role === 'faculty' && fId) {
      setFacultyId(fId);
    }
    // Students and faculty start on their respective dashboards
    if (role === 'student' || role === 'faculty') {
      setCurrentPage('dashboard');
    }
  };

  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} />;
  }

  const handleNavigate = (page: Page) => {
    setCurrentPage(page);
    setRefreshKey(k => k + 1);
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard': return <Dashboard key={refreshKey} />;
      case 'analytics': return <AnalyticsPage key={refreshKey} />;
      case 'autoscheduler': return <AutoSchedulerPage key={refreshKey} />;
      case 'faculty': return <FacultyPage key={refreshKey} />;
      case 'classroom': return <ClassroomPage key={refreshKey} />;
      case 'division': return <DivisionPage key={refreshKey} />;
      case 'subject': return <SubjectPage key={refreshKey} />;
      case 'timeslots': return <TimeslotPage key={refreshKey} />;
      case 'schedule': return <SchedulePage key={refreshKey} />;
      case 'timetable': return <TimetablePage key={refreshKey} />;
      default: return <Dashboard key={refreshKey} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-slate-100">
      {userRole === 'admin' && (
        <Sidebar
          currentPage={currentPage}
          onNavigate={handleNavigate}
          onLogout={() => setIsLoggedIn(false)}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top navbar */}
        <header className="h-16 bg-white/70 backdrop-blur-xl border-b border-slate-200/60 flex items-center justify-between px-4 sm:px-6 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            {userRole === 'admin' && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            {userRole === 'student' && (
              <div className="flex items-center gap-2 mr-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg">
                  <GraduationCap className="w-5 h-5 text-white" />
                </div>
              </div>
            )}
            {userRole === 'faculty' && (
              <div className="flex items-center gap-2 mr-4">
                <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center shadow-lg">
                  <UsersIcon className="w-5 h-5 text-white" />
                </div>
              </div>
            )}
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-800">
                {userRole === 'student'
                  ? (currentPage === 'dashboard' ? 'Student Dashboard' : 'My Timetable')
                  : userRole === 'faculty'
                    ? (currentPage === 'dashboard' ? 'Faculty Dashboard' : 'My Schedule')
                    : PAGE_TITLES[currentPage]
                }
              </h2>
              <p className="text-xs text-slate-400 hidden sm:block">
                {userRole === 'student'
                  ? (currentPage === 'dashboard' ? 'Your personalized schedule overview' : 'View your complete class schedule')
                  : userRole === 'faculty'
                    ? (currentPage === 'dashboard' ? 'Your teaching schedule and workload' : 'View your complete teaching schedule')
                    : PAGE_DESCRIPTIONS[currentPage]
                }
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {(userRole === 'student' || userRole === 'faculty') && (
              <div className="flex items-center gap-1 mr-2 bg-slate-100 rounded-xl p-1">
                <button
                  onClick={() => setCurrentPage('dashboard')}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${currentPage === 'dashboard'
                    ? 'bg-white text-indigo-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Dashboard
                </button>
                <button
                  onClick={() => setCurrentPage('timetable')}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${currentPage === 'timetable'
                    ? 'bg-white text-indigo-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Timetable
                </button>
              </div>
            )}
            {userRole === 'admin' && (
              <div className="relative">
                <button
                  onClick={() => setNotificationPanelOpen(true)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition relative"
                >
                  <Bell className="w-5 h-5" />
                  {getLectures().length > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />}
                </button>
              </div>
            )}
            <div className="flex items-center gap-2.5 ml-1 pl-3 border-l border-slate-200">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shadow-sm ${userRole === 'student'
                ? 'bg-gradient-to-br from-blue-400 to-cyan-500'
                : userRole === 'faculty'
                  ? 'bg-gradient-to-br from-emerald-400 to-teal-500'
                  : 'bg-gradient-to-br from-indigo-400 to-purple-500'
                }`}>
                {userRole === 'faculty' ? (
                  <UsersIcon className="w-4 h-4 text-white" />
                ) : (
                  <User className="w-4 h-4 text-white" />
                )}
              </div>
              <div className="hidden sm:block">
                <span className="text-sm font-semibold text-slate-700 block leading-tight">
                  {userRole === 'student' ? 'Student' : userRole === 'faculty' ? 'Faculty' : 'Admin'}
                </span>
                <span className="text-[10px] text-slate-400">
                  {userRole === 'student' ? 'Read-only Access' : userRole === 'faculty' ? 'Teaching Staff' : 'Administrator'}
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsLoggedIn(false)}
              className="ml-2 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
            >
              Logout
            </button>
          </div>
        </header>

        {/* Main content area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            {userRole === 'student' ? (
              currentPage === 'dashboard' ? (
                <StudentDashboard key={refreshKey} />
              ) : (
                <TimetablePage key={refreshKey} isStudentView={true} />
              )
            ) : userRole === 'faculty' ? (
              currentPage === 'dashboard' ? (
                <FacultyDashboard key={refreshKey} facultyId={facultyId} />
              ) : (
                <TimetablePage key={refreshKey} isStudentView={false} />
              )
            ) : (
              renderPage()
            )}
          </div>
        </main>

        {/* Footer */}
        <footer className="px-6 py-3 border-t border-slate-200/60 bg-white/50">
          <p className="text-xs text-slate-400 text-center">
            Timetable Scheduler © 2026 • College Admin System
          </p>
        </footer>
      </div>

      {/* Notification Center */}
      <NotificationCenter
        isOpen={notificationPanelOpen}
        onClose={() => setNotificationPanelOpen(false)}
      />

      {/* AI Assistant */}
      <AIAssistant
        isOpen={aiAssistantOpen}
        onClose={() => setAiAssistantOpen(false)}
      />

      {/* AI Assistant Floating Button */}
      {isLoggedIn && <AIAssistantButton onClick={() => setAiAssistantOpen(true)} />}
    </div>
  );
}
