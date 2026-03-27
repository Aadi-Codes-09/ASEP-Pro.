import { useState } from 'react';
import {
  Trash2,
  CalendarDays,
  Filter,
  Users,
  Building2,
  GripVertical,
  Move,
} from 'lucide-react';
import {
  getFaculty,
  getDivisions,
  getClassrooms,
  getTimeslots,
  getLectures,
  deleteLecture,
  updateLecture,
} from '../store/db';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const CELL_COLORS = [
  'bg-indigo-50 border-indigo-200 text-indigo-900',
  'bg-emerald-50 border-emerald-200 text-emerald-900',
  'bg-purple-50 border-purple-200 text-purple-900',
  'bg-amber-50 border-amber-200 text-amber-900',
  'bg-rose-50 border-rose-200 text-rose-900',
  'bg-cyan-50 border-cyan-200 text-cyan-900',
  'bg-pink-50 border-pink-200 text-pink-900',
  'bg-teal-50 border-teal-200 text-teal-900',
  'bg-orange-50 border-orange-200 text-orange-900',
  'bg-blue-50 border-blue-200 text-blue-900',
];

const SUBJECT_BADGES = [
  'bg-indigo-100 text-indigo-700',
  'bg-emerald-100 text-emerald-700',
  'bg-purple-100 text-purple-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-cyan-100 text-cyan-700',
  'bg-pink-100 text-pink-700',
  'bg-teal-100 text-teal-700',
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

interface TimetablePageProps {
  isStudentView?: boolean;
}

export function TimetablePage({ isStudentView = false }: TimetablePageProps) {
  const faculty = getFaculty();
  const divisions = getDivisions();
  const classrooms = getClassrooms();
  const timeslots = getTimeslots();
  const [lectures, setLectures] = useState(getLectures());
  const [selectedDivision, setSelectedDivision] = useState('');
  const [selectedFaculty, setSelectedFaculty] = useState('');
  const [draggedLecture, setDraggedLecture] = useState<string | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<{
    day: string;
    timeRange: string;
  } | null>(null);
  const [copySuccess, setCopySuccess] = useState<{
    day: string;
    timeRange: string;
  } | null>(null);

  const timeRanges = [
    ...new Set(timeslots.map((t) => `${t.start}-${t.end}`)),
  ].sort();

  const filteredLectures = lectures.filter((l) => {
    if (selectedDivision && l.divisionId !== selectedDivision) return false;
    if (selectedFaculty && l.facultyId !== selectedFaculty) return false;
    return true;
  });

  const getLectureForSlot = (day: string, timeRange: string) => {
    const [start, end] = timeRange.split('-');
    const matchingSlots = timeslots.filter(
      (t) => t.day === day && t.start === start && t.end === end
    );
    const slotIds = matchingSlots.map((t) => t.id);
    return filteredLectures.filter((l) => slotIds.includes(l.timeslotId));
  };

  const handleDelete = (id: string) => {
    if (!confirm('Remove this lecture from the timetable?')) return;
    deleteLecture(id);
    setLectures(getLectures());
  };

  // ─── Drag & Drop Handlers (MOVE) ───

  const handleDragStart = (e: React.DragEvent, lectureId: string) => {
    if (isStudentView) return;
    e.stopPropagation();

    setDraggedLecture(lectureId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', lectureId);

    // Custom drag image
    const dragEl = e.currentTarget.cloneNode(true) as HTMLElement;
    dragEl.style.width = '180px';
    dragEl.style.opacity = '0.9';
    dragEl.style.position = 'absolute';
    dragEl.style.top = '-9999px';
    document.body.appendChild(dragEl);
    e.dataTransfer.setDragImage(dragEl, 90, 30);
    requestAnimationFrame(() => document.body.removeChild(dragEl));
  };

  const handleDragEnd = () => {
    setDraggedLecture(null);
    setDragOverSlot(null);
  };

  const handleDragOver = (
    e: React.DragEvent,
    day: string,
    timeRange: string
  ) => {
    if (isStudentView || !draggedLecture) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    setDragOverSlot({ day, timeRange });
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.stopPropagation();
    // Only clear if actually leaving the cell
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const { clientX, clientY } = e;
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      setDragOverSlot(null);
    }
  };

  const handleDrop = (e: React.DragEvent, day: string, timeRange: string) => {
    e.preventDefault();
    e.stopPropagation();

    if (isStudentView || !draggedLecture) return;

    const lecture = lectures.find((l) => l.id === draggedLecture);
    if (!lecture) return;

    // Find the new timeslot
    const [start, end] = timeRange.split('-');
    const newTimeslot = timeslots.find(
      (t) => t.day === day && t.start === start && t.end === end
    );

    if (!newTimeslot) {
      alert('No timeslot found for this day and time.');
      setDraggedLecture(null);
      setDragOverSlot(null);
      return;
    }

    // Same slot → do nothing
    if (lecture.timeslotId === newTimeslot.id) {
      setDraggedLecture(null);
      setDragOverSlot(null);
      return;
    }

    // ✅ MOVE — update the lecture's timeslot (no copy)
    const result = updateLecture(draggedLecture, {
      ...lecture,
      timeslotId: newTimeslot.id,
    });

    if (result) {
      setLectures(getLectures());

      // Flash green on the target cell
      setCopySuccess({ day, timeRange });
      setTimeout(() => setCopySuccess(null), 1200);
    } else {
      alert('Failed to move lecture.');
    }

    setDraggedLecture(null);
    setDragOverSlot(null);
  };

  const getColor = (subject: string) =>
    CELL_COLORS[hashString(subject) % CELL_COLORS.length];
  const getBadge = (subject: string) =>
    SUBJECT_BADGES[hashString(subject) % SUBJECT_BADGES.length];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* ── Student Banner ── */}
      {isStudentView && (
        <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200/60 rounded-2xl p-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0">
              <CalendarDays className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-blue-900 mb-1">
                Student View – Read Only
              </h3>
              <p className="text-sm text-blue-700/80">
                You can view the timetable, faculty information, and classroom
                details. Only administrators can make changes.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Header & Filters ── */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            {isStudentView ? 'My Timetable' : 'Timetable'}
          </h1>
          <p className="text-slate-500 mt-1">
            Weekly schedule overview • {filteredLectures.length} lecture
            {filteredLectures.length !== 1 ? 's' : ''}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Filter className="w-4 h-4" />
            <span>Filter:</span>
          </div>
          <select
            value={selectedDivision}
            onChange={(e) => setSelectedDivision(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition shadow-sm"
          >
            <option value="">All Divisions</option>
            {divisions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <select
            value={selectedFaculty}
            onChange={(e) => setSelectedFaculty(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition shadow-sm"
          >
            <option value="">All Faculty</option>
            {faculty.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Student Stats ── */}
      {isStudentView && filteredLectures.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200/60 p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                <Users className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">
                  {
                    [...new Set(filteredLectures.map((l) => l.facultyId))]
                      .length
                  }
                </p>
                <p className="text-xs text-slate-500">Faculty Teaching</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/60 p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                <Building2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">
                  {
                    [...new Set(filteredLectures.map((l) => l.classroomId))]
                      .length
                  }
                </p>
                <p className="text-xs text-slate-500">Classrooms Used</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/60 p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                <CalendarDays className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">
                  {
                    [...new Set(filteredLectures.map((l) => l.subject))].length
                  }
                </p>
                <p className="text-xs text-slate-500">Subjects</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Timetable Grid ── */}
      {lectures.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <CalendarDays className="w-20 h-20 mx-auto mb-5 opacity-15" />
          <p className="text-xl font-medium text-slate-500">
            No lectures scheduled yet
          </p>
          <p className="text-sm mt-2 text-slate-400">
            Go to the Schedule page to add your first lecture
          </p>
        </div>
      ) : timeRanges.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <p className="text-lg">No time slots configured</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse">
              <thead>
                <tr>
                  <th className="px-4 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider bg-slate-50/80 border-b border-slate-200 w-32 sticky left-0 z-10">
                    <span className="flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5" />
                      Time
                    </span>
                  </th>
                  {DAYS.map((day) => (
                    <th
                      key={day}
                      className="px-4 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider bg-slate-50/80 border-b border-slate-200"
                    >
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {timeRanges.map((timeRange, ri) => (
                  <tr
                    key={timeRange}
                    className={ri % 2 === 0 ? '' : 'bg-slate-50/30'}
                  >
                    <td className="px-4 py-3 border-b border-slate-100 sticky left-0 z-10 bg-white">
                      <div className="text-sm font-semibold text-slate-700 whitespace-nowrap">
                        {timeRange.replace('-', ' – ')}
                      </div>
                    </td>

                    {DAYS.map((day) => {
                      const cellLectures = getLectureForSlot(day, timeRange);
                      const isDropTarget =
                        dragOverSlot?.day === day &&
                        dragOverSlot?.timeRange === timeRange;
                      const isCopyTarget =
                        copySuccess?.day === day &&
                        copySuccess?.timeRange === timeRange;

                      return (
                        <td
                          key={day}
                          className={`px-2 py-2 border-b border-slate-100 align-top min-w-[160px] transition-colors duration-200 ${
                            isCopyTarget ? 'bg-emerald-50' : ''
                          }`}
                          onDragOver={(e) => handleDragOver(e, day, timeRange)}
                          onDragLeave={handleDragLeave}
                          onDrop={(e) => handleDrop(e, day, timeRange)}
                        >
                          {cellLectures.length === 0 ? (
                            <div
                              className={`h-16 rounded-lg border border-dashed transition-all duration-200 flex items-center justify-center ${
                                isDropTarget
                                  ? 'border-indigo-400 bg-indigo-50/60 border-2 shadow-inner'
                                  : 'border-slate-200/60'
                              }`}
                            >
                              {isDropTarget && (
                                <div className="flex items-center gap-1.5 text-indigo-500">
                                  <Move className="w-4 h-4" />
                                  <span className="text-xs font-medium">
                                    Drop to move
                                  </span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <>
                              {cellLectures.map((lecture) => {
                                const f = faculty.find(
                                  (x) => x.id === lecture.facultyId
                                );
                                const c = classrooms.find(
                                  (x) => x.id === lecture.classroomId
                                );
                                const d = divisions.find(
                                  (x) => x.id === lecture.divisionId
                                );
                                const isDragging =
                                  draggedLecture === lecture.id;

                                return (
                                  <div
                                    key={lecture.id}
                                    draggable={!isStudentView}
                                    onDragStart={(e) =>
                                      handleDragStart(e, lecture.id)
                                    }
                                    onDragEnd={handleDragEnd}
                                    className={`rounded-xl border p-3 mb-1.5 last:mb-0 ${getColor(
                                      lecture.subject
                                    )} group relative transition-all duration-200 ${
                                      isDragging
                                        ? 'opacity-50 scale-95 ring-2 ring-indigo-400 ring-offset-1'
                                        : 'hover:shadow-md'
                                    } ${
                                      !isStudentView
                                        ? 'cursor-grab active:cursor-grabbing select-none'
                                        : ''
                                    }`}
                                    style={{
                                      userSelect: 'none',
                                      WebkitUserSelect: 'none',
                                    }}
                                  >
                                    {/* Grip icon */}
                                    {!isStudentView && (
                                      <div className="absolute left-1.5 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-40 transition-opacity pointer-events-none">
                                        <GripVertical className="w-3.5 h-3.5" />
                                      </div>
                                    )}

                                    {/* Copy badge while dragging */}
                                    {isDragging && (
                                      <div className="absolute -top-2 -right-2 w-5 h-5 bg-indigo-500 rounded-full flex items-center justify-center shadow z-20">
                                        <Move className="w-3 h-3 text-white" />
                                      </div>
                                    )}

                                    <div
                                      className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md mb-1.5 ${getBadge(
                                        lecture.subject
                                      )}`}
                                    >
                                      {lecture.subject}
                                    </div>
                                    <p className="text-xs font-medium opacity-80">
                                      {f?.name}
                                    </p>
                                    <p className="text-[10px] opacity-60 mt-0.5">
                                      {c?.name} • {d?.name}
                                    </p>

                                    {/* Delete button */}
                                    {!isStudentView && (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDelete(lecture.id);
                                        }}
                                        onMouseDown={(e) =>
                                          e.stopPropagation()
                                        }
                                        className="absolute top-2 right-2 p-1 rounded-md opacity-0 group-hover:opacity-100 hover:bg-black/10 transition z-10"
                                        title="Remove lecture"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                );
                              })}

                              {/* Drop zone below existing cards */}
                              {isDropTarget && (
                                <div className="h-10 mt-1 rounded-lg border-2 border-dashed border-indigo-400 bg-indigo-50/60 flex items-center justify-center">
                                  <div className="flex items-center gap-1.5 text-indigo-500">
                                    <Move className="w-3.5 h-3.5" />
                                    <span className="text-[10px] font-medium">
                                      Move here
                                    </span>
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Legend ── */}
      {filteredLectures.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/60 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">
            Subjects Legend
          </h3>
          <div className="flex flex-wrap gap-2">
            {[...new Set(filteredLectures.map((l) => l.subject))].map(
              (subj) => (
                <span
                  key={subj}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border ${getColor(
                    subj
                  )}`}
                >
                  <span className="w-2 h-2 rounded-full bg-current opacity-40" />
                  {subj}
                </span>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}