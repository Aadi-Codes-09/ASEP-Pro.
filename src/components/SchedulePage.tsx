import { useState } from 'react';
import { CalendarPlus, AlertTriangle, AlertCircle, CheckCircle, Sparkles } from 'lucide-react';
import {
  getFaculty,
  getDivisions,
  getClassrooms,
  getTimeslots,
  getSubjects,
  scheduleLecture,
  type Timeslot,
  type ConflictResult,
} from '../store/db';
import { AIInsights } from './AIInsights';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function SchedulePage() {
  const faculty = getFaculty();
  const divisions = getDivisions();
  const classrooms = getClassrooms();
  const timeslots = getTimeslots();
  const subjects = getSubjects();

  const [facultyId, setFacultyId] = useState('');
  const [divisionId, setDivisionId] = useState('');
  const [classroomId, setClassroomId] = useState('');
  const [timeslotId, setTimeslotId] = useState('');
  const [subject, setSubject] = useState('');
  const [result, setResult] = useState<ConflictResult | null>(null);

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!facultyId || !divisionId || !classroomId || !timeslotId || !subject.trim()) {
      setResult({ success: false, conflicts: ['Please fill in all fields before scheduling.'] });
      return;
    }
    const res = scheduleLecture(facultyId, divisionId, classroomId, timeslotId, subject.trim());
    setResult(res);
    if (res.success) {
      setSubject('');
      setTimeslotId('');
    }
  };

  const selectClass = "w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition text-sm appearance-none cursor-pointer";
  const labelClass = "block text-sm font-semibold text-slate-700 mb-1.5";

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Schedule Lecture</h1>
        <p className="text-slate-500 mt-1">Assign lectures with automatic conflict detection</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Form */}
        <div className="xl:col-span-2">
          <form onSubmit={handleSchedule} className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-5 h-5 text-indigo-500" />
                <h2 className="text-lg font-semibold text-slate-900">New Lecture</h2>
              </div>
              <p className="text-sm text-slate-500">Fill in the details to schedule a lecture. Conflicts will be detected automatically.</p>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>Faculty</label>
                  <select value={facultyId} onChange={e => setFacultyId(e.target.value)} className={selectClass}>
                    <option value="">Select Faculty...</option>
                    {faculty.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Division</label>
                  <select value={divisionId} onChange={e => setDivisionId(e.target.value)} className={selectClass}>
                    <option value="">Select Division...</option>
                    {divisions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Classroom</label>
                  <select value={classroomId} onChange={e => setClassroomId(e.target.value)} className={selectClass}>
                    <option value="">Select Classroom...</option>
                    {classrooms.map(c => <option key={c.id} value={c.id}>{c.name} (Cap: {c.capacity})</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Subject</label>
                  <select
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    className={selectClass}
                  >
                    <option value="">Select Subject...</option>
                    {subjects.map(s => (
                      <option key={s.id} value={s.name}>
                        {s.code ? `${s.code} - ${s.name}` : s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={labelClass}>Time Slot</label>
                <select value={timeslotId} onChange={e => setTimeslotId(e.target.value)} className={selectClass}>
                  <option value="">Select Time Slot...</option>
                  {DAYS.map(day => {
                    const daySlots = timeslots.filter(t => t.day === day);
                    if (daySlots.length === 0) return null;
                    return (
                      <optgroup key={day} label={`── ${day} ──`}>
                        {daySlots.map(t => (
                          <option key={t.id} value={t.id}>{t.start} – {t.end}</option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
              </div>
            </div>

            <div className="px-6 pb-6">
              <button
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:via-purple-600 hover:to-pink-600 text-white font-semibold rounded-xl shadow-lg shadow-indigo-200/50 hover:shadow-xl hover:shadow-indigo-200/60 transition-all duration-300 flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <CalendarPlus className="w-5 h-5" />
                Schedule Lecture
              </button>
            </div>
          </form>
        </div>

        {/* Results panel */}
        <div className="space-y-4">
          {/* AI Insights */}
          <AIInsights
            selectedFaculty={facultyId}
            selectedClassroom={classroomId}
            selectedDivision={divisionId}
            selectedTimeslot={timeslotId}
          />

          {!result && (
            <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-6 text-center">
              <CalendarPlus className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-500">Fill in the form and click schedule.</p>
              <p className="text-xs text-slate-400 mt-1">Results will appear here.</p>
            </div>
          )}

          {result && result.success && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 animate-scaleIn">
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                </div>
                <h3 className="font-bold text-emerald-800">Success!</h3>
              </div>
              <p className="text-sm text-emerald-700">{result.message}</p>
            </div>
          )}

          {result && !result.success && result.conflicts && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-5 animate-scaleIn">
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                </div>
                <h3 className="text-sm font-semibold text-slate-800 mb-2">Conflicts Detected</h3>
              </div>
              <div className="space-y-2">
                {result.conflicts.map((c: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-red-600">
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <p>{c}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result && result.success === false && result.suggestions && result.suggestions.length > 0 && (
            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100/50">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-semibold text-emerald-800">Suggested Alternative Slots</h3>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {result.suggestions.slice(0, 12).map((s: Timeslot) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => { setTimeslotId(s.id); setResult(null); }}
                    className="text-left px-3 py-2 text-xs bg-white rounded-lg border border-emerald-200/60 hover:border-emerald-400 hover:shadow-sm focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium text-slate-700"
                  >
                    <span className="block text-emerald-700 font-semibold">{s.day}</span>
                    {s.start} – {s.end}
                  </button>
                ))}
              </div>
            </div>
          )}

          {result && result.suggestions && result.suggestions.length === 0 && !result.success && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 animate-scaleIn">
              <p className="text-sm text-slate-500 text-center">No free slots available for this combination.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
