import { useState, useEffect, useCallback, useRef, SetStateAction, Dispatch } from 'react';
import {
  Calendar, AlertCircle, CheckCircle2, BookOpen, FlaskConical, Users,
  Sparkles, Plus, Trash2, User, Zap, BarChart3, RefreshCw, Printer,
  Settings2, GraduationCap, Layers
} from 'lucide-react';
import {
  getFaculty, getDivisions, getClassrooms, getTimeslots,
  scheduleLecture, clearLecturesByDivision, getSubjects,
  seedData, clearSchedule
} from '../store/db';
import {
  toMinutes, getInitials, getRoomShortName, shuffleArray,
  crossesBreak, generateBatchLabels, classifyClassrooms, formatDateDDMMYYYY,
  getCurrentAcademicYear, SESSION_COLORS, TYPE_LABELS
} from '../utils/helpers';
import type {
  Faculty, Division, Classroom, Subject, Timeslot,
  SubjectConfig, BatchFaculty, ScheduledSession, CellEntry,
  TimetableMeta, GenerationStats, DivisionTimetable
} from '../types';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const TIME_ROWS: { start: string; end: string; label: string; isBreak?: boolean }[] = [
  { start: '10:00', end: '10:15', label: '10:00 – 10:15', isBreak: true },
  { start: '10:15', end: '11:15', label: '10:15 – 11:15' },
  { start: '11:15', end: '12:15', label: '11:15 – 12:15' },
  { start: '12:15', end: '13:15', label: '12:15 – 1:15', isBreak: true },
  { start: '13:15', end: '14:15', label: '1:15 – 2:15' },
  { start: '14:15', end: '15:15', label: '2:15 – 3:15' },
  { start: '15:15', end: '15:30', label: '3:15 – 3:30', isBreak: true },
  { start: '15:30', end: '16:30', label: '3:30 – 4:30' },
  { start: '16:30', end: '17:30', label: '4:30 – 5:30' },
  { start: '17:30', end: '18:30', label: '5:30 – 6:30' },
];

const BREAK_START_MINS = new Set(
  TIME_ROWS.filter(r => r.isBreak).map(r => toMinutes(r.start))
);

function defaultBatchFaculty(faculty: Faculty[], count = 3): BatchFaculty[] {
  return Array.from({ length: count }, (_, i) => ({
    facultyId: faculty[i % faculty.length]?.id ?? '',
    labFacultyId: faculty[(i + 1) % faculty.length]?.id ?? '',
  }));
}

export function AutoSchedulerPage() {
  const [selectedDivision, setSelectedDivision] = useState('');
  const [selectedDivisions, setSelectedDivisions] = useState<string[]>([]);
  const [batchCount, setBatchCount] = useState(3);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const [success, setSuccess] = useState(false);
  const [configs, setConfigs] = useState<SubjectConfig[]>([]);
  const [sessions, setSessions] = useState<ScheduledSession[]>([]);
  const [allTimetables, setAllTimetables] = useState<DivisionTimetable[]>([]);
  const [activeTab, setActiveTab] = useState<'config' | 'preview' | 'all'>('config');
  const [stats, setStats] = useState<GenerationStats>({ ok: 0, fail: 0, lectures: 0, practicals: 0, tutorials: 0 });
  const [generateMode, setGenerateMode] = useState<'single' | 'batch'>('single');
  const [currentViewDivision, setCurrentViewDivision] = useState('');

  const [meta, setMeta] = useState<TimetableMeta>({
    academicYear: getCurrentAcademicYear(),
    semester: 'III',
    facultyDept: 'Faculty of Science and Technology',
    division: '',
    department: 'Computer Science and Engineering',
    pattern: '2025',
    programme: 'B.Tech',
    studentStrength: '75',
    version: '1.0',
    dateWef: formatDateDDMMYYYY(new Date()),
    formNo: 'IQAC-103',
  });

  const [divisions, setDivisions] = useState<Division[]>([]);
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [timeslots, setTimeslots] = useState<Timeslot[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  const loadData = useCallback(() => {
    if (getFaculty().length === 0) {
      seedData();
    }
    setDivisions(getDivisions());
    setFaculty(getFaculty());
    setClassrooms(getClassrooms());
    setTimeslots(getTimeslots());
    setSubjects(getSubjects());
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (subjects.length > 0 && faculty.length > 0 && configs.length === 0) {
      setConfigs(subjects.map(s => ({
        subjectId: s.id,
        subjectName: s.name,
        subjectCode: s.code || '',
        facultyId: faculty[0]?.id ?? '',
        batchFaculty: defaultBatchFaculty(faculty, batchCount),
        lectures: 3,
        practicals: 1,
        tutorials: 1,
      })));
    }
  }, [subjects, faculty, batchCount, configs.length]);

  useEffect(() => {
    setConfigs(prev => prev.map(c => ({
      ...c,
      batchFaculty: Array.from({ length: batchCount }, (_, i) =>
        c.batchFaculty[i] ?? {
          facultyId: faculty[i % faculty.length]?.id ?? '',
          labFacultyId: faculty[(i + 1) % faculty.length]?.id ?? ''
        }
      ),
    })));
  }, [batchCount, faculty]);

  useEffect(() => {
    const div = divisions.find(d => d.id === selectedDivision);
    if (div) {
      setMeta((m: TimetableMeta) => ({ ...m, division: div.name }));
    }
  }, [selectedDivision, divisions]);

  const addLog = useCallback((message: string) => {
    setLog(prev => [...prev, message]);
  }, []);

  const buildSlotMatrix = useCallback(() => {
    const matrix: Record<string, Timeslot[]> = {};
    DAYS.forEach(d => {
      matrix[d] = timeslots
        .filter(t => t.day === d)
        .sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
    });
    return matrix;
  }, [timeslots]);

  const findFreeSlot1hr = useCallback((
    daySlots: Timeslot[],
    facultyIds: string[],
    roomIds: string[],
    usedFaculty: Set<string>,
    usedRoom: Set<string>,
    usedDivision: Set<string>,
    divisionId: string
  ): Timeslot | null => {
    for (const ts of daySlots) {
      const divKey = `${divisionId}:${ts.id}`;
      if (usedDivision.has(divKey)) continue;

      const facultyOk = facultyIds.every(f => !usedFaculty.has(`${f}:${ts.id}`));
      const roomOk = roomIds.every(r => !usedRoom.has(`${r}:${ts.id}`));

      if (facultyOk && roomOk) return ts;
    }
    return null;
  }, []);

  const findFreeSlot2hr = useCallback((
    daySlots: Timeslot[],
    facultyIds: string[],
    roomIds: string[],
    usedFaculty: Set<string>,
    usedRoom: Set<string>,
    usedDivision: Set<string>,
    divisionId: string
  ): [Timeslot, Timeslot] | null => {
    for (let i = 0; i < daySlots.length - 1; i++) {
      const slot1 = daySlots[i];
      const slot2 = daySlots[i + 1];

      if (toMinutes(slot1.end) !== toMinutes(slot2.start)) continue;

      if (BREAK_START_MINS.has(toMinutes(slot1.start))) continue;
      if (BREAK_START_MINS.has(toMinutes(slot2.start))) continue;
      if (crossesBreak(toMinutes(slot1.start), toMinutes(slot2.end), BREAK_START_MINS)) continue;

      const divOk = !usedDivision.has(`${divisionId}:${slot1.id}`) &&
        !usedDivision.has(`${divisionId}:${slot2.id}`);
      if (!divOk) continue;

      const facultyOk = facultyIds.every(f =>
        !usedFaculty.has(`${f}:${slot1.id}`) &&
        !usedFaculty.has(`${f}:${slot2.id}`)
      );
      if (!facultyOk) continue;

      const roomOk = roomIds.every(r =>
        !usedRoom.has(`${r}:${slot1.id}`) &&
        !usedRoom.has(`${r}:${slot2.id}`)
      );
      if (!roomOk) continue;

      return [slot1, slot2];
    }
    return null;
  }, []);

  const markUsed = useCallback((
    facultyId: string,
    roomId: string,
    timeslotId: string,
    divisionId: string,
    usedFaculty: Set<string>,
    usedRoom: Set<string>,
    usedDivision: Set<string>
  ) => {
    usedFaculty.add(`${facultyId}:${timeslotId}`);
    usedRoom.add(`${roomId}:${timeslotId}`);
    usedDivision.add(`${divisionId}:${timeslotId}`);
  }, []);

  const generateForDivision = useCallback(async (
    divisionId: string,
    divisionName: string,
    globalUsedFaculty: Set<string>,
    globalUsedRoom: Set<string>
  ): Promise<DivisionTimetable> => {
    const batches = generateBatchLabels(batchCount).map((b: string) => `${divisionName} ${b}`);
    const { labs, classrooms: rooms } = classifyClassrooms(classrooms);
    const matrix = buildSlotMatrix();

    const usedFaculty = new Set(globalUsedFaculty);
    const usedRoom = new Set(globalUsedRoom);
    const usedDivision = new Set<string>();

    const preview: ScheduledSession[] = [];
    let ok = 0, fail = 0, lectureCount = 0, practicalCount = 0, tutorialCount = 0;

    addLog(`🎓 Generating timetable for Division ${divisionName}...`);
    addLog(`   Batches: ${batches.join(', ')}`);
    addLog('');

    const dayOrder = shuffleArray([...DAYS]);
    let dayPointer = 0;

    for (const cfg of configs) {
      addLog(`━━━ ${cfg.subjectCode} (${cfg.subjectName}) ━━━`);

      for (let i = 0; i < cfg.lectures; i++) {
        await new Promise(r => setTimeout(r, 5));

        let placed = false;
        const roomPool = rooms.length > 0 ? rooms : classrooms;

        for (let d = 0; d < DAYS.length && !placed; d++) {
          const day = dayOrder[(dayPointer + d) % DAYS.length];

          for (const room of roomPool) {
            const ts = findFreeSlot1hr(
              matrix[day],
              [cfg.facultyId],
              [room.id],
              usedFaculty,
              usedRoom,
              usedDivision,
              divisionId
            );

            if (!ts) continue;

            const result = scheduleLecture(
              cfg.facultyId,
              divisionId,
              room.id,
              ts.id,
              cfg.subjectName,
              'lecture',
              divisionName
            );

            if (!result.success) continue;

            markUsed(cfg.facultyId, room.id, ts.id, divisionId, usedFaculty, usedRoom, usedDivision);

            const fac = faculty.find(f => f.id === cfg.facultyId);
            addLog(`  ✓ Lecture ${i + 1} → ${day} ${ts.start}–${ts.end} @${room.name}`);

            preview.push({
              subjectName: cfg.subjectName,
              subjectCode: cfg.subjectCode,
              type: 'lecture',
              day,
              startMin: toMinutes(ts.start),
              endMin: toMinutes(ts.end),
              entries: [{
                subjectCode: cfg.subjectCode,
                subjectName: cfg.subjectName,
                type: 'lecture',
                batchLabel: divisionName,
                facultyInitials: getInitials(fac?.name ?? ''),
                roomShort: getRoomShortName(room.name),
                isPractical2hr: false,
              }],
              status: 'ok',
            });

            ok++;
            lectureCount++;
            placed = true;
            dayPointer = (dayPointer + d + 1) % DAYS.length;
            break;
          }
        }

        if (!placed) {
          addLog(`  ⚠ Lecture ${i + 1} — no free slot found`);
          fail++;
        }
      }

      for (let i = 0; i < cfg.practicals; i++) {
        await new Promise(r => setTimeout(r, 5));

        const labPool = labs.length >= batchCount ? labs : classrooms;
        const assignedLabs = labPool.slice(0, batchCount);

        if (assignedLabs.length < batchCount) {
          addLog(`  ⚠ Practical ${i + 1} — not enough labs for ${batchCount} batches`);
          fail++;
          continue;
        }

        const batchFacultyIds = cfg.batchFaculty
          .slice(0, batchCount)
          .map((b: any) => b.labFacultyId)
          .filter(Boolean);
        const labIds = assignedLabs.map(l => l.id);

        let placed = false;

        for (let d = 0; d < DAYS.length && !placed; d++) {
          const day = dayOrder[(dayPointer + d) % DAYS.length];

          const slotPair = findFreeSlot2hr(
            matrix[day],
            batchFacultyIds,
            labIds,
            usedFaculty,
            usedRoom,
            usedDivision,
            divisionId
          );

          if (!slotPair) continue;

          const [ts1, ts2] = slotPair;
          const entries: CellEntry[] = [];
          let allScheduled = true;

          for (let b = 0; b < batchCount; b++) {
            const batchFacultyId = cfg.batchFaculty[b]?.labFacultyId ?? cfg.facultyId;
            const lab = assignedLabs[b];

            for (const ts of [ts1, ts2]) {
              const result = scheduleLecture(
                batchFacultyId,
                divisionId,
                lab.id,
                ts.id,
                `${cfg.subjectName} (Lab)`,
                'practical',
                batches[b]
              );

              if (!result.success) {
                allScheduled = false;
                break;
              }

              markUsed(batchFacultyId, lab.id, ts.id, divisionId, usedFaculty, usedRoom, usedDivision);
            }

            if (!allScheduled) break;

            const batchFac = faculty.find(f => f.id === batchFacultyId);
            entries.push({
              subjectCode: cfg.subjectCode,
              subjectName: cfg.subjectName,
              type: 'practical',
              batchLabel: batches[b],
              facultyInitials: getInitials(batchFac?.name ?? ''),
              roomShort: getRoomShortName(lab.name),
              isPractical2hr: true,
            });
          }

          if (allScheduled) {
            addLog(`  ✓ Practical ${i + 1} → ${day} ${ts1.start}–${ts2.end} (2hr) [${batches.join(' | ')}]`);

            preview.push({
              subjectName: cfg.subjectName,
              subjectCode: cfg.subjectCode,
              type: 'practical',
              day,
              startMin: toMinutes(ts1.start),
              endMin: toMinutes(ts2.end),
              entries,
              status: 'ok',
            });

            ok++;
            practicalCount++;
            placed = true;
            dayPointer = (dayPointer + d + 1) % DAYS.length;
          }
        }

        if (!placed) {
          addLog(`  ⚠ Practical ${i + 1} — no consecutive 2-hour slot found`);
          fail++;
        }
      }

      for (let i = 0; i < cfg.tutorials; i++) {
        await new Promise(r => setTimeout(r, 5));

        const roomPool = rooms.length >= batchCount ? rooms : classrooms;
        const assignedRooms = roomPool.slice(0, batchCount);

        if (assignedRooms.length < batchCount) {
          addLog(`  ⚠ Tutorial ${i + 1} — not enough rooms for ${batchCount} batches`);
          fail++;
          continue;
        }

        const batchFacultyIds = cfg.batchFaculty
          .slice(0, batchCount)
          .map(b => b.facultyId)
          .filter(Boolean);
        const roomIds = assignedRooms.map(r => r.id);

        let placed = false;

        for (let d = 0; d < DAYS.length && !placed; d++) {
          const day = dayOrder[(dayPointer + d) % DAYS.length];

          const ts = findFreeSlot1hr(
            matrix[day],
            batchFacultyIds,
            roomIds,
            usedFaculty,
            usedRoom,
            usedDivision,
            divisionId
          );

          if (!ts) continue;

          const entries: CellEntry[] = [];
          let allScheduled = true;

          for (let b = 0; b < batchCount; b++) {
            const batchFacultyId = cfg.batchFaculty[b]?.facultyId ?? cfg.facultyId;
            const room = assignedRooms[b];

            const result = scheduleLecture(
              batchFacultyId,
              divisionId,
              room.id,
              ts.id,
              `${cfg.subjectName} (Tutorial)`,
              'tutorial',
              batches[b]
            );

            if (!result.success) {
              allScheduled = false;
              break;
            }

            markUsed(batchFacultyId, room.id, ts.id, divisionId, usedFaculty, usedRoom, usedDivision);

            const batchFac = faculty.find(f => f.id === batchFacultyId);
            entries.push({
              subjectCode: cfg.subjectCode,
              subjectName: cfg.subjectName,
              type: 'tutorial',
              batchLabel: batches[b],
              facultyInitials: getInitials(batchFac?.name ?? ''),
              roomShort: getRoomShortName(room.name),
              isPractical2hr: false,
            });
          }

          if (allScheduled) {
            addLog(`  ✓ Tutorial ${i + 1} → ${day} ${ts.start}–${ts.end} [${batches.join(' | ')}]`);

            preview.push({
              subjectName: cfg.subjectName,
              subjectCode: cfg.subjectCode,
              type: 'tutorial',
              day,
              startMin: toMinutes(ts.start),
              endMin: toMinutes(ts.end),
              entries,
              status: 'ok',
            });

            ok++;
            tutorialCount++;
            placed = true;
            dayPointer = (dayPointer + d + 1) % DAYS.length;
          }
        }

        if (!placed) {
          addLog(`  ⚠ Tutorial ${i + 1} — no free slot found`);
          fail++;
        }
      }

      addLog('');
    }

    usedFaculty.forEach(key => globalUsedFaculty.add(key));
    usedRoom.forEach(key => globalUsedRoom.add(key));

    addLog(`═══════════════════════════════════════════════════`);
    addLog(`📊 Division ${divisionName}: ${ok} sessions scheduled, ${fail} conflicts`);
    addLog('');

    return {
      divisionId,
      divisionName,
      meta: { ...meta, division: divisionName },
      sessions: preview,
      stats: { ok, fail, lectures: lectureCount, practicals: practicalCount, tutorials: tutorialCount },
      generatedAt: new Date().toISOString(),
    };
  }, [
    batchCount, classrooms, configs, faculty, meta, buildSlotMatrix,
    findFreeSlot1hr, findFreeSlot2hr, markUsed, addLog
  ]);

  const generateSingle = async () => {
    if (!selectedDivision) {
      alert('Please select a division first');
      return;
    }

    if (configs.length === 0) {
      alert('Please add at least one subject');
      return;
    }

    setIsGenerating(true);
    setLog([]);
    setSuccess(false);
    setSessions([]);
    setGenerationProgress(0);

    const divisionName = divisions.find(d => d.id === selectedDivision)?.name ?? '';

    addLog('🚀 Starting AI Timetable Generation...');
    addLog(`📅 Division: ${divisionName} | Batches: ${batchCount}`);
    addLog(`📚 Subjects: ${configs.length} | Sessions: ${configs.reduce((s, c) => s + c.lectures + c.practicals + c.tutorials, 0)}`);
    addLog('');

    clearLecturesByDivision(selectedDivision);

    const timetable = await generateForDivision(
      selectedDivision,
      divisionName,
      new Set<string>(),
      new Set<string>()
    );

    setSessions(timetable.sessions);
    setStats(timetable.stats);
    setSuccess(timetable.stats.ok > 0);
    setIsGenerating(false);
    setGenerationProgress(100);

    if (timetable.stats.ok > 0) {
      setActiveTab('preview');
    }
  };

  const generateBatch = async () => {
    const divisionsToGenerate = selectedDivisions.length > 0
      ? divisions.filter(d => selectedDivisions.includes(d.id))
      : divisions;

    if (divisionsToGenerate.length === 0) {
      alert('No divisions selected');
      return;
    }

    if (configs.length === 0) {
      alert('Please add at least one subject');
      return;
    }

    setIsGenerating(true);
    setLog([]);
    setSuccess(false);
    setAllTimetables([]);
    setGenerationProgress(0);

    addLog('🚀 Starting BATCH Generation for All Divisions...');
    addLog(`📅 Divisions: ${divisionsToGenerate.map(d => d.name).join(', ')}`);
    addLog(`👥 Batches per Division: ${batchCount}`);
    addLog(`📚 Subjects per Division: ${configs.length}`);
    addLog('');
    addLog('═══════════════════════════════════════════════════');
    addLog('');

    clearSchedule();

    const globalUsedFaculty = new Set<string>();
    const globalUsedRoom = new Set<string>();
    const generatedTimetables: DivisionTimetable[] = [];

    let totalOk = 0, totalFail = 0;

    for (let i = 0; i < divisionsToGenerate.length; i++) {
      const div = divisionsToGenerate[i];
      setGenerationProgress(Math.round(((i + 0.5) / divisionsToGenerate.length) * 100));

      const timetable = await generateForDivision(
        div.id,
        div.name,
        globalUsedFaculty,
        globalUsedRoom
      );

      generatedTimetables.push(timetable);
      totalOk += timetable.stats.ok;
      totalFail += timetable.stats.fail;

      setGenerationProgress(Math.round(((i + 1) / divisionsToGenerate.length) * 100));
    }

    setAllTimetables(generatedTimetables);
    setStats({
      ok: totalOk,
      fail: totalFail,
      lectures: generatedTimetables.reduce((s, t) => s + (t.stats.lectures || 0), 0),
      practicals: generatedTimetables.reduce((s, t) => s + (t.stats.practicals || 0), 0),
      tutorials: generatedTimetables.reduce((s, t) => s + (t.stats.tutorials || 0), 0),
    });

    addLog('═══════════════════════════════════════════════════');
    addLog('');
    addLog(`✅ BATCH GENERATION COMPLETE!`);
    addLog(`   📊 Total: ${totalOk} sessions scheduled across ${divisionsToGenerate.length} divisions`);
    addLog(`   ⚠️ Conflicts: ${totalFail}`);

    setSuccess(totalOk > 0);
    setIsGenerating(false);
    setGenerationProgress(100);

    if (totalOk > 0 && generatedTimetables.length > 0) {
      setCurrentViewDivision(generatedTimetables[0].divisionId);
      setActiveTab('all');
    }
  };

  const handleGenerate = () => {
    if (generateMode === 'single') {
      generateSingle();
    } else {
      generateBatch();
    }
  };

  const handleReset = () => {
    setLog([]);
    setSuccess(false);
    setSessions([]);
    setAllTimetables([]);
    setStats({ ok: 0, fail: 0, lectures: 0, practicals: 0, tutorials: 0 });
    setGenerationProgress(0);
  };

  const totalHours = configs.reduce(
    (sum, c) => sum + c.lectures + c.practicals * 2 + c.tutorials,
    0
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-purple-50/30 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-200/50">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <span className="bg-gradient-to-r from-slate-900 via-indigo-900 to-purple-900 bg-clip-text text-transparent">
                AI Timetable Generator
              </span>
            </h1>
            <p className="text-slate-500 mt-2 text-sm tracking-wide">
              IQAC-103 Format · Batch-Aware · Conflict-Free · Divisions A-G
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2.5 bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200/50 px-5 py-2.5 rounded-2xl text-sm shadow-sm">
              <Zap className="w-4 h-4 text-indigo-500 animate-pulse" />
              <span className="font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                AI-Powered Scheduling
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              icon: <BookOpen className="w-5 h-5" />,
              label: 'Lecture',
              duration: '1 hr',
              description: 'Entire division attends together',
              gradient: 'from-blue-500 to-cyan-500',
              bgGradient: 'from-blue-50 to-cyan-50',
              borderColor: 'border-blue-200/60',
              textColor: 'text-blue-800',
              badgeColor: 'bg-blue-500/10 text-blue-600',
            },
            {
              icon: <FlaskConical className="w-5 h-5" />,
              label: 'Practical',
              duration: '2 hrs',
              description: 'All batches → different labs simultaneously',
              gradient: 'from-amber-500 to-orange-500',
              bgGradient: 'from-amber-50 to-orange-50',
              borderColor: 'border-amber-200/60',
              textColor: 'text-amber-800',
              badgeColor: 'bg-amber-500/10 text-amber-600',
            },
            {
              icon: <Users className="w-5 h-5" />,
              label: 'Tutorial',
              duration: '1 hr',
              description: 'All batches → different rooms simultaneously',
              gradient: 'from-emerald-500 to-teal-500',
              bgGradient: 'from-emerald-50 to-teal-50',
              borderColor: 'border-emerald-200/60',
              textColor: 'text-emerald-800',
              badgeColor: 'bg-emerald-500/10 text-emerald-600',
            },
          ].map(item => (
            <div
              key={item.label}
              className={`bg-gradient-to-br ${item.bgGradient} ${item.borderColor} border rounded-2xl p-4 flex items-start gap-3 transition-all duration-300 hover:shadow-lg hover:shadow-slate-200/50 hover:-translate-y-0.5 group cursor-default`}
            >
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.gradient} flex items-center justify-center shrink-0 text-white shadow-sm group-hover:scale-110 transition-transform duration-300`}>
                {item.icon}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className={`font-bold ${item.textColor}`}>{item.label}</p>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${item.badgeColor} tracking-wide uppercase`}>
                    {item.duration}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{item.description}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/50 shadow-xl shadow-slate-200/30 overflow-hidden">

          <div className="flex border-b border-slate-100 bg-slate-50/50 p-1.5 mx-4 mt-4 rounded-xl gap-1">
            {(['config', 'preview', 'all'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all duration-300 ${activeTab === tab
                  ? 'bg-white text-indigo-700 shadow-md shadow-indigo-100/50'
                  : 'text-slate-400 hover:text-slate-600 hover:bg-white/50'
                  }`}
              >
                {tab === 'config' && (
                  <span className="flex items-center justify-center gap-2">
                    <Settings2 className="w-4 h-4" /> Configuration
                  </span>
                )}
                {tab === 'preview' && (
                  <span className="flex items-center justify-center gap-2">
                    <Calendar className="w-4 h-4" /> Single Preview
                    {sessions.length > 0 && (
                      <span className="ml-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {stats.ok}
                      </span>
                    )}
                  </span>
                )}
                {tab === 'all' && (
                  <span className="flex items-center justify-center gap-2">
                    <BarChart3 className="w-4 h-4" /> All Divisions
                    {allTimetables.length > 0 && (
                      <span className="ml-1.5 bg-gradient-to-r from-purple-500 to-indigo-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {allTimetables.length}
                      </span>
                    )}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="p-6">

            {activeTab === 'config' && (
              <ConfigPanel
                meta={meta}
                setMeta={setMeta}
                selectedDivision={selectedDivision}
                setSelectedDivision={setSelectedDivision}
                selectedDivisions={selectedDivisions}
                setSelectedDivisions={setSelectedDivisions}
                batchCount={batchCount}
                setBatchCount={setBatchCount}
                generateMode={generateMode}
                setGenerateMode={setGenerateMode}
                divisions={divisions}
                faculty={faculty}
                configs={configs}
                setConfigs={setConfigs}
                totalHours={totalHours}
                isGenerating={isGenerating}
                generationProgress={generationProgress}
                onGenerate={handleGenerate}
                onReset={handleReset}
                log={log}
              />
            )}

            {activeTab === 'preview' && (
              <TimetablePreview
                sessions={sessions}
                meta={meta}
                stats={stats}
              />
            )}

            {activeTab === 'all' && (
              <AllDivisionsView
                timetables={allTimetables}
                currentDivision={currentViewDivision}
                setCurrentDivision={setCurrentViewDivision}
                totalStats={stats}
              />
            )}
          </div>
        </div>

        {log.length > 0 && (
          <div className="rounded-2xl border border-slate-200/50 shadow-xl shadow-slate-200/30 overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-800 bg-slate-900 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${success ? 'bg-emerald-400' : isGenerating ? 'bg-amber-400 animate-pulse' : 'bg-slate-400'}`} />
                AI Scheduling Log
              </h2>
              <div className="flex items-center gap-3">
                {isGenerating && (
                  <div className="flex items-center gap-2 text-indigo-400 text-sm">
                    <div className="w-4 h-4 border-2 border-indigo-400/30 border-t-indigo-400 rounded-full animate-spin" />
                    {generationProgress}%
                  </div>
                )}
                <span className="text-[10px] text-slate-500 bg-slate-800 px-2.5 py-0.5 rounded-full font-mono">
                  {log.length} entries
                </span>
              </div>
            </div>
            <div className="bg-slate-950 p-5 max-h-64 overflow-y-auto font-mono text-xs space-y-0.5 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900">
              {log.map((entry, i) => (
                <div
                  key={i}
                  className={`leading-relaxed ${entry.startsWith('  ✓') ? 'text-emerald-400' :
                    entry.startsWith('  ⚠') ? 'text-amber-400' :
                      entry.startsWith('✅') ? 'text-emerald-300 font-bold' :
                        entry.startsWith('━') ? 'text-indigo-400 font-semibold' :
                          entry.startsWith('🚀') || entry.startsWith('📅') || entry.startsWith('📚') || entry.startsWith('👥') ? 'text-cyan-400' :
                            entry.startsWith('📊') ? 'text-purple-400' :
                              entry.startsWith('═') ? 'text-slate-600' :
                                entry.startsWith('🎓') ? 'text-yellow-400 font-semibold' :
                                  'text-slate-400'
                    }`}
                >
                  <span className="text-slate-600 mr-2 select-none">
                    {String(i + 1).padStart(3, '0')}
                  </span>
                  {entry || '\u00A0'}
                </div>
              ))}
            </div>
          </div>
        )}

        {success && !isGenerating && (
          <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-cyan-50 border border-emerald-200/40 rounded-2xl p-5 flex items-center gap-4 shadow-lg shadow-emerald-100/40">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shrink-0 shadow-md shadow-emerald-200/50">
              <CheckCircle2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="font-bold text-emerald-900">
                {stats.ok} sessions scheduled successfully!
                {stats.fail > 0 && (
                  <span className="ml-2 text-amber-600 text-sm font-medium">
                    ({stats.fail} conflicts)
                  </span>
                )}
              </p>
              <p className="text-sm text-emerald-700/70 mt-0.5">
                {allTimetables.length > 0 ? (
                  <>Generated timetables for <strong>{allTimetables.length} divisions</strong>. Switch to <strong>All Divisions</strong> tab to view.</>
                ) : (
                  <>Switch to <strong>Single Preview</strong> tab to view the IQAC-103 format timetable.</>
                )}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface ConfigPanelProps {
  meta: TimetableMeta;
  setMeta: Dispatch<SetStateAction<TimetableMeta>>;
  selectedDivision: string;
  setSelectedDivision: (id: string) => void;
  selectedDivisions: string[];
  setSelectedDivisions: Dispatch<SetStateAction<string[]>>;
  batchCount: number;
  setBatchCount: (count: number) => void;
  generateMode: 'single' | 'batch';
  setGenerateMode: (mode: 'single' | 'batch') => void;
  divisions: Division[];
  faculty: Faculty[];
  configs: SubjectConfig[];
  setConfigs: Dispatch<SetStateAction<SubjectConfig[]>>;
  totalHours: number;
  isGenerating: boolean;
  generationProgress: number;
  onGenerate: () => void;
  onReset: () => void;
  log: string[];
}

function ConfigPanel({
  meta, setMeta,
  selectedDivision, setSelectedDivision,
  selectedDivisions, setSelectedDivisions,
  batchCount, setBatchCount,
  generateMode, setGenerateMode,
  divisions, faculty,
  configs, setConfigs,
  totalHours, isGenerating,
  onGenerate, onReset, log
}: ConfigPanelProps) {

  const subjects = getSubjects();

  const addSubject = () => {
    const available = subjects.filter(s => !configs.find(c => c.subjectId === s.id));
    if (!available.length) {
      alert('All subjects have been added');
      return;
    }
    const newSubject = available[0];
    setConfigs(prev => [...prev, {
      subjectId: newSubject.id,
      subjectName: newSubject.name,
      subjectCode: newSubject.code || '',
      facultyId: faculty[0]?.id ?? '',
      batchFaculty: Array.from({ length: batchCount }, (_, i) => ({
        facultyId: faculty[i % faculty.length]?.id ?? '',
        labFacultyId: faculty[(i + 1) % faculty.length]?.id ?? '',
      })),
      lectures: 3,
      practicals: 1,
      tutorials: 1,
    }]);
  };

  const removeSubject = (index: number) => {
    setConfigs(prev => prev.filter((_, i) => i !== index));
  };

  const updateConfig = (index: number, field: keyof SubjectConfig, value: any) => {
    setConfigs(prev => {
      const updated = [...prev];
      if (field === 'lectures' || field === 'practicals' || field === 'tutorials') {
        (updated[index] as any)[field] = Math.max(0, value);
      } else {
        (updated[index] as any)[field] = value;
      }
      return updated;
    });
  };

  const updateBatchFaculty = (
    configIndex: number,
    batchIndex: number,
    field: 'facultyId' | 'labFacultyId',
    value: string
  ) => {
    setConfigs(prev => {
      const updated = [...prev];
      const batchFaculty = [...updated[configIndex].batchFaculty];
      batchFaculty[batchIndex] = { ...batchFaculty[batchIndex], [field]: value };
      updated[configIndex] = { ...updated[configIndex], batchFaculty };
      return updated;
    });
  };

  const toggleDivisionSelection = (divId: string) => {
    setSelectedDivisions((prev: string[]) =>
      prev.includes(divId)
        ? prev.filter(id => id !== divId)
        : [...prev, divId]
    );
  };

  const selectAllDivisions = () => {
    setSelectedDivisions(divisions.map(d => d.id));
  };

  const clearDivisionSelection = () => {
    setSelectedDivisions([]);
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      <div>
        <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
            <GraduationCap className="w-3.5 h-3.5 text-white" />
          </div>
          Timetable Header Details (IQAC-103)
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            ['academicYear', 'Academic Year', '2025-26'],
            ['semester', 'Semester', 'III'],
            ['facultyDept', 'Faculty', 'Science & Technology'],
            ['department', 'Department', 'Computer Science'],
            ['pattern', 'Pattern', '2025'],
            ['programme', 'Programme', 'B.Tech'],
            ['studentStrength', 'Strength', '75'],
            ['version', 'Version', '1.0'],
            ['dateWef', 'Date', 'DD-MM-YYYY'],
            ['formNo', 'Form No', 'IQAC-103'],
          ].map(([key, label, placeholder]) => (
            <div key={key}>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
                {label}
              </label>
              <input
                type="text"
                value={(meta as any)[key]}
                placeholder={placeholder}
                onChange={e => setMeta((m: TimetableMeta) => ({ ...m, [key]: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-slate-50/80 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 transition-all duration-200 hover:border-slate-300"
              />
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wider">
          Generation Mode
        </label>
        <div className="flex gap-3">
          <button
            onClick={() => setGenerateMode('single')}
            disabled={isGenerating}
            className={`flex-1 py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center justify-center gap-2 ${generateMode === 'single'
              ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-200/50'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
          >
            Single Division
          </button>
          <button
            onClick={() => setGenerateMode('batch')}
            disabled={isGenerating}
            className={`flex-1 py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center justify-center gap-2 ${generateMode === 'batch'
              ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-200/50'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
          >
            All Divisions (Batch)
          </button>
        </div>
      </div>

      {generateMode === 'single' ? (
        <div className="grid grid-cols-2 gap-5">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wider">Select Division</label>
            <select
              value={selectedDivision}
              onChange={e => setSelectedDivision(e.target.value)}
              disabled={isGenerating}
              className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200/80 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 transition-all duration-200 hover:border-slate-300 cursor-pointer"
            >
              <option value="">Choose a division...</option>
              {divisions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-3.5 h-3.5 text-indigo-400" /> Number of Batches
              <span className="text-[10px] font-normal text-slate-400 normal-case">(e.g. A,A1,A2,A3)</span>
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4].map(n => (
                <button
                  key={n}
                  onClick={() => !isGenerating && setBatchCount(n)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold border-2 transition-all duration-300 ${batchCount === n
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white border-transparent shadow-lg shadow-indigo-200/50'
                    : 'bg-white text-slate-500 border-slate-200 hover:border-indigo-300 hover:text-indigo-600'
                    }`}
                >
                  {n} Batch{n > 1 ? 'es' : ''}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <div className="flex justify-between items-end mb-2">
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Select Divisions (Optional)</label>
              <div className="flex gap-2">
                <button onClick={selectAllDivisions} className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors uppercase">Select All</button>
                <button onClick={clearDivisionSelection} className="text-[10px] font-bold text-slate-400 hover:text-slate-600 transition-colors uppercase">Clear</button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 p-3 bg-slate-50/80 border border-slate-200/80 rounded-xl min-h-[50px]">
              {divisions.map(d => (
                <button
                  key={d.id}
                  onClick={() => toggleDivisionSelection(d.id)}
                  disabled={isGenerating}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 border-2 ${selectedDivisions.includes(d.id) || selectedDivisions.length === 0
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-sm shadow-indigo-100/50'
                    : 'border-transparent bg-white text-slate-500 hover:bg-slate-100'
                    }`}
                >
                  {d.name}
                </button>
              ))}
            </div>
            {selectedDivisions.length === 0 && (
              <p className="text-[10px] text-slate-400 mt-1.5 ml-1">If none selected, <strong>all divisions</strong> will be generated.</p>
            )}
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-3.5 h-3.5 text-indigo-400" /> Number of Batches (Per Division)
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4].map(n => (
                <button
                  key={n}
                  onClick={() => !isGenerating && setBatchCount(n)}
                  className={`flex-1 py-3 rounded-xl text-sm font-bold border-2 transition-all duration-300 ${batchCount === n
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white border-transparent shadow-lg shadow-indigo-200/50'
                    : 'bg-white text-slate-500 border-slate-200 hover:border-indigo-300 hover:text-indigo-600'
                    }`}
                >
                  {n} Batch{n > 1 ? 'es' : ''}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <label className="block text-sm font-bold text-slate-800">Subjects & Session Distribution</label>
            {configs.length > 0 && (
              <p className="text-xs text-slate-400 mt-0.5">
                Total: <span className="font-bold text-indigo-600">{totalHours} hrs/week</span> (per division)
              </p>
            )}
          </div>
          <button
            onClick={addSubject}
            disabled={isGenerating}
            className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 disabled:opacity-50 text-white text-sm font-bold rounded-xl transition-all duration-300 flex items-center gap-1.5 shadow-md shadow-indigo-200/40 hover:shadow-lg hover:shadow-indigo-200/50"
          >
            <Plus className="w-4 h-4" /> Add Subject
          </button>
        </div>

        {configs.length === 0 ? (
          <div className="bg-gradient-to-br from-slate-50 to-indigo-50/30 border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-7 h-7 text-slate-300" />
            </div>
            <p className="text-slate-500 text-sm font-semibold">No subjects added</p>
            <p className="text-slate-400 text-xs mt-1">Add subjects from the top menu first</p>
          </div>
        ) : (
          <div className="space-y-4">
            {configs.map((cfg, idx) => (
              <SubjectCard
                key={cfg.subjectId}
                cfg={cfg}
                index={idx}
                faculty={faculty}
                batchCount={batchCount}
                isGenerating={isGenerating}
                onUpdate={updateConfig}
                onRemove={removeSubject}
                onUpdateBatch={updateBatchFaculty}
              />
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button
          onClick={onGenerate}
          disabled={isGenerating || (generateMode === 'single' && !selectedDivision) || configs.length === 0}
          className={`px-7 py-3.5 font-bold rounded-xl transition-all duration-300 flex items-center gap-2.5 text-white shadow-lg disabled:cursor-not-allowed ${isGenerating
            ? 'bg-slate-400 shadow-none'
            : 'bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 bg-[length:200%_100%] hover:bg-right shadow-indigo-300/40 hover:shadow-indigo-400/50 hover:shadow-xl disabled:from-slate-300 disabled:to-slate-400 disabled:shadow-none animate-pulse-glow'
            }`}
        >
          {isGenerating ? (
            <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> AI Generating…</>
          ) : (
            <><Sparkles className="w-4 h-4" /> Generate Timetable</>
          )}
        </button>

        {log.length > 0 && (
          <button
            onClick={onReset}
            className="px-4 py-3.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all duration-200 text-sm flex items-center gap-1.5 group"
          >
            <RefreshCw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" /> Reset
          </button>
        )}
      </div>
    </div>
  );
}


interface SubjectCardProps {
  cfg: SubjectConfig;
  index: number;
  faculty: Faculty[];
  batchCount: number;
  isGenerating: boolean;
  onUpdate: (index: number, field: keyof SubjectConfig, value: any) => void;
  onRemove: (index: number) => void;
  onUpdateBatch: (configIndex: number, batchIndex: number, field: 'facultyId' | 'labFacultyId', value: string) => void;
}

function SubjectCard({
  cfg, index, faculty, batchCount, isGenerating, onUpdate, onRemove, onUpdateBatch
}: SubjectCardProps) {
  const [open, setOpen] = useState(false);
  const total = cfg.lectures + cfg.practicals * 2 + cfg.tutorials;

  return (
    <div className="bg-white border border-slate-200/60 rounded-2xl overflow-hidden hover:border-indigo-200/60 transition-all duration-300 hover:shadow-lg hover:shadow-slate-100/60 group">
      <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-400" />
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3 flex-1">
            <div className="flex-1">
              <p className="font-bold text-slate-800 text-base">{cfg.subjectName}</p>
              <p className="text-xs text-slate-400 mt-0.5">
                {cfg.lectures}L×1h + {cfg.practicals}P×2h + {cfg.tutorials}T×1h ={' '}
                <span className="font-bold text-indigo-600">{total} hrs/wk</span>
              </p>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1 uppercase tracking-wider">Code</label>
              <input
                type="text"
                value={cfg.subjectCode}
                maxLength={6}
                onChange={e => onUpdate(index, 'subjectCode', e.target.value.toUpperCase())}
                disabled={isGenerating}
                className="w-16 text-center text-xs font-bold px-1 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 uppercase transition-all"
              />
            </div>
          </div>
          <button
            onClick={() => onRemove(index)}
            disabled={isGenerating}
            className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all duration-200 ml-2"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          {(
            [
              ['lectures', 'Lectures', '1 hr', 'blue'],
              ['practicals', 'Practicals', '2 hrs', 'amber'],
              ['tutorials', 'Tutorials', '1 hr', 'emerald'],
            ] as const
          ).map(([key, label, dur, color]) => (
            <div key={key} className={`bg-${color}-50/50 border border-${color}-200/50 rounded-xl p-3`}>
              <label className={`block text-[10px] font-bold text-${color}-600 mb-1.5 uppercase tracking-wider`}>
                {label} <span className={`text-${color}-400 font-normal normal-case`}>({dur})</span>
              </label>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onUpdate(index, key as any, Math.max(0, (cfg[key as keyof SubjectConfig] as number) - 1))}
                  disabled={isGenerating}
                  className="w-7 h-7 flex items-center justify-center bg-white border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 hover:border-slate-300 font-bold text-sm transition-all"
                >
                  −
                </button>
                <input
                  type="number"
                  min="0"
                  value={cfg[key as keyof SubjectConfig] as number}
                  onChange={e => onUpdate(index, key as any, parseInt(e.target.value) || 0)}
                  disabled={isGenerating}
                  className="flex-1 text-center text-sm font-bold bg-white border border-slate-200 rounded-lg py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 transition-all"
                />
                <button
                  onClick={() => onUpdate(index, key as any, (cfg[key as keyof SubjectConfig] as number) + 1)}
                  disabled={isGenerating}
                  className="w-7 h-7 flex items-center justify-center bg-white border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 hover:border-slate-300 font-bold text-sm transition-all"
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="mb-3">
          <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider flex items-center gap-1">
            <User className="w-3 h-3" /> Theory Faculty{' '}
            <span className="font-normal text-slate-400 normal-case">(all batches, lectures & tutorials)</span>
          </label>
          <select
            value={cfg.facultyId}
            onChange={e => onUpdate(index, 'facultyId', e.target.value)}
            disabled={isGenerating}
            className="w-full text-xs px-3 py-2 bg-slate-50/80 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 text-slate-700 transition-all hover:border-slate-300"
          >
            <option value="">-- Not assigned --</option>
            {faculty.map(f => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => setOpen(o => !o)}
          className="text-xs text-indigo-500 hover:text-indigo-700 flex items-center gap-1.5 font-semibold mt-1 transition-colors duration-200"
        >
          <Layers className={`w-3 h-3 transition-transform duration-300 ${open ? 'rotate-90' : ''}`} />
          {open ? 'Hide' : 'Configure'} batch-wise lab faculty ({batchCount} batches)
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-100 bg-gradient-to-b from-slate-50/50 to-white p-5 space-y-3 animate-slideDown">
          {Array.from({ length: batchCount }, (_, bi) => (
            <div key={bi} className="bg-white border border-slate-200/60 rounded-xl p-3.5 shadow-sm">
              <p className="text-[10px] font-bold text-indigo-600 mb-2.5 uppercase tracking-wider">Batch {bi + 1}</p>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1 font-medium">Tutorial Faculty</label>
                  <select
                    value={cfg.batchFaculty[bi]?.facultyId ?? ''}
                    disabled={isGenerating}
                    onChange={e => onUpdateBatch(index, bi, 'facultyId', e.target.value)}
                    className="w-full text-xs px-2.5 py-2 bg-slate-50/80 border border-slate-200/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all hover:border-slate-300"
                  >
                    <option value="">Not assigned</option>
                    {faculty.map(f => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1 font-medium flex items-center gap-1">
                    <FlaskConical className="w-3 h-3" /> Lab Faculty
                  </label>
                  <select
                    value={cfg.batchFaculty[bi]?.labFacultyId ?? ''}
                    disabled={isGenerating}
                    onChange={e => onUpdateBatch(index, bi, 'labFacultyId', e.target.value)}
                    className="w-full text-xs px-2.5 py-2 bg-slate-50/80 border border-slate-200/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all hover:border-slate-300"
                  >
                    <option value="">Not assigned</option>
                    {faculty.map(f => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TimetablePreview({ sessions, meta, stats }: {
  sessions: ScheduledSession[]; meta: TimetableMeta; stats: { ok: number; fail: number };
}) {
  const printRef = useRef<HTMLDivElement>(null);

  const print = () => {
    if (!printRef.current) return;
    const w = window.open('', '_blank', 'width=1200,height=850');
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html><head><title>Time-Table ${meta.formNo}</title>
      <style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:Arial,sans-serif;font-size:10px;padding:12px}
      table{border-collapse:collapse;width:100%}th,td{border:1px solid #000;padding:3px 5px;vertical-align:top}
      th{background:#f0f0f0;font-weight:bold;text-align:center}.br td{background:#f7f7f7;color:#999;text-align:center;font-style:italic}
      .lec{background:#dbeafe;color:#1e40af}.prac{background:#fef9c3;color:#78350f;font-weight:bold}.tut{background:#dcfce7;color:#14532d}
      .entry{margin:1px 0;padding:1px 3px;border-radius:2px;font-size:9px}</style></head><body>${printRef.current.innerHTML}</body></html>`);
    w.document.close(); setTimeout(() => { w.focus(); w.print(); }, 400);
  };

  const grid: Record<string, Record<number, ScheduledSession[]>> = {};
  DAYS.forEach(d => { grid[d] = {}; });
  sessions.filter(s => s.status === 'ok').forEach(s => {
    if (!grid[s.day]) return;
    if (!grid[s.day][s.startMin]) grid[s.day][s.startMin] = [];
    grid[s.day][s.startMin].push(s);
  });

  const pracSlot2: Record<string, Record<number, boolean>> = {};
  DAYS.forEach(d => { pracSlot2[d] = {}; });
  sessions.filter(s => s.status === 'ok' && s.type === 'practical').forEach(s => {
    const mid = s.startMin + 60;
    if (!pracSlot2[s.day]) pracSlot2[s.day] = {};
    pracSlot2[s.day][mid] = true;
  });

  const conflicts = sessions.filter(s => s.status === 'conflict');

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-2.5 flex-wrap">
          {[
            ['Scheduled', stats.ok, 'from-emerald-500 to-teal-500', 'text-emerald-600'],
            ['Conflicts', stats.fail, 'from-amber-500 to-orange-500', 'text-amber-600'],
            ['Lectures', sessions.filter(s => s.type === 'lecture' && s.status === 'ok').length, 'from-blue-500 to-cyan-500', 'text-blue-600'],
            ['Practicals', sessions.filter(s => s.type === 'practical' && s.status === 'ok').length, 'from-amber-500 to-orange-500', 'text-amber-600'],
            ['Tutorials', sessions.filter(s => s.type === 'tutorial' && s.status === 'ok').length, 'from-emerald-500 to-teal-500', 'text-emerald-600'],
          ].map(([l, v, , c]) => (
            <div key={l as string} className="bg-white border border-slate-200/60 rounded-xl px-4 py-2 text-center min-w-[75px] shadow-sm hover:shadow-md transition-shadow duration-200">
              <p className={`text-xl font-extrabold ${c} animate-count-up`}>{v}</p>
              <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider mt-0.5">{l}</p>
            </div>
          ))}
        </div>
        {stats.ok > 0 && (
          <button onClick={print}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-slate-800 to-slate-900 hover:from-slate-900 hover:to-black text-white text-sm font-bold rounded-xl transition-all duration-300 shadow-lg shadow-slate-300/30 hover:shadow-xl hover:shadow-slate-400/30 group">
            <Printer className="w-4 h-4 group-hover:scale-110 transition-transform" /> Print / Export PDF
          </button>
        )}
      </div>

      {sessions.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <Calendar className="w-8 h-8 text-slate-300" />
          </div>
          <p className="text-slate-500 font-semibold">No schedule yet</p>
          <p className="text-slate-400 text-sm mt-1">Generate a timetable from the Configuration tab</p>
        </div>
      ) : (
        <div ref={printRef}>
          <div className="mb-4">
            <div className="flex justify-between mb-1 text-xs text-slate-600">
              <span>Title: <strong>Time-Table</strong></span>
              <span>Form No: <strong>{meta.formNo}</strong></span>
            </div>
            <table className="w-full text-xs border-collapse border border-slate-400">
              <tbody>
                {[
                  [['Academic Year', meta.academicYear], ['Semester', meta.semester]],
                  [['Faculty', meta.facultyDept], ['Division', meta.division]],
                  [['Department', meta.department], ['Pattern', meta.pattern]],
                  [['Programme', meta.programme], ['Student\'s Strength', meta.studentStrength]],
                  [['Version', meta.version], ['Date (w.e.f.)', meta.dateWef]],
                ].map((row, ri) => (
                  <tr key={ri}>
                    {row.flatMap(([lbl, val]) => [
                      <td key={lbl + 'l'} className="border border-slate-400 px-3 py-1 font-bold bg-slate-50 w-36">{lbl}</td>,
                      <td key={lbl + 'v'} className="border border-slate-400 px-3 py-1 italic">{val}</td>
                    ])}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200/60 shadow-sm">
            <table className="w-full text-xs border-collapse min-w-[720px]">
              <thead>
                <tr className="bg-gradient-to-r from-slate-100 to-slate-50">
                  <th className="border border-slate-200 px-3 py-2.5 text-left w-28 text-slate-600 font-bold uppercase text-[10px] tracking-wider">Time</th>
                  {DAYS.map(d => <th key={d} className="border border-slate-200 px-2 py-2.5 text-center text-slate-600 font-bold uppercase text-[10px] tracking-wider">{d}</th>)}
                </tr>
              </thead>
              <tbody>
                {TIME_ROWS.map((row, ri) => {
                  const rowMin = toMinutes(row.start);
                  const breakLabel = row.start === '10:00' ? 'Assembly / Break' : row.start === '12:15' ? 'Lunch Break' : 'Tea Break';
                  return (
                    <tr key={ri} className={`${row.isBreak ? 'bg-slate-50/70' : ri % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'} hover:bg-indigo-50/30 transition-colors duration-150`}>
                      <td className={`border border-slate-200 px-2.5 py-2 whitespace-nowrap font-semibold ${row.isBreak ? 'text-slate-400 text-center italic text-[10px]' : 'text-slate-600 text-[11px]'}`}>
                        {row.label}
                      </td>
                      {row.isBreak ? (
                        <td colSpan={5} className="border border-slate-200 text-center text-slate-400 italic py-2 text-[10px] tracking-wide">{breakLabel}</td>
                      ) : DAYS.map(day => {
                        const cellSessions = grid[day]?.[rowMin] ?? [];
                        const isContdPrac = pracSlot2[day]?.[rowMin];
                        return (
                          <td key={day} className="border border-slate-200 px-1 py-1 align-top min-w-[130px]">
                            {isContdPrac && cellSessions.length === 0 ? (
                              <span className="text-amber-500 text-[10px] italic flex items-center gap-0.5 justify-center">↑ Lab cont’d</span>
                            ) : cellSessions.length === 0 ? (
                              <span className="text-slate-200 text-xs">—</span>
                            ) : (
                              <div className="space-y-0.5">
                                {cellSessions.flatMap((s, si) => s.entries.map((entry, ei) => (
                                  <div key={`${s.id || si}-${ei}`}
                                    className={`border rounded-md px-1.5 py-1 leading-tight ${SESSION_COLORS[entry.type]?.bg || 'bg-white'} ${SESSION_COLORS[entry.type]?.border || 'border-gray-200'} hover:scale-[1.02] transition-transform duration-150`}>
                                    <span className={`font-bold text-[10px] block ${SESSION_COLORS[entry.type]?.text || 'text-gray-800'}`}>
                                      {entry.batchLabel} {entry.subjectCode} ({TYPE_LABELS[entry.type]}) {entry.facultyInitials} {entry.roomShort}
                                    </span>
                                    {entry.isPractical2hr && (
                                      <span className="text-[9px] text-amber-600 font-medium tracking-tight">2 hr lab ↓</span>
                                    )}
                                  </div>
                                )))}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-4 mt-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded-md bg-blue-100 border border-blue-300 inline-block" />(L) Lecture · 1 hr · Whole division</span>
            <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded-md bg-amber-100 border border-amber-300 inline-block" />(P) Practical · 2 hrs · Per batch</span>
            <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded-md bg-emerald-100 border border-emerald-300 inline-block" />(T) Tutorial · 1 hr · Per batch</span>
          </div>

          {conflicts.length > 0 && (
            <div className="mt-5 bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/60 rounded-2xl p-5">
              <div className="text-sm font-bold text-amber-800 mb-3 flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-amber-500/10 flex items-center justify-center">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                </div>
                {conflicts.length} unscheduled session(s)
              </div>
              {conflicts.map((c, i) => (
                <p key={i} className="text-xs text-amber-700 ml-8">• {c.subjectName} ({c.type}) — {c.conflictNote ?? 'no suitable slot'}</p>
              ))}
              <p className="text-xs text-amber-600/80 mt-3 ml-8">💡 Add more timeslots, labs, or classrooms to resolve.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function AllDivisionsView({
  timetables, currentDivision, setCurrentDivision, totalStats
}: {
  timetables: DivisionTimetable[];
  currentDivision: string;
  setCurrentDivision: (id: string) => void;
  totalStats: GenerationStats;
}) {
  const currentTimetable = timetables.find(t => t.divisionId === currentDivision);

  if (timetables.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
          <Layers className="w-8 h-8 text-slate-300" />
        </div>
        <p className="text-slate-500 font-semibold">No batch schedules generated yet</p>
        <p className="text-slate-400 text-sm mt-1">Select "All Divisions (Batch)" mode and generate</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-2xl p-5 text-white shadow-xl shadow-slate-900/20">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h3 className="font-bold text-lg flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-400" /> Batch Generation Overview
            </h3>
            <p className="text-slate-400 text-xs mt-1">Generated timetables for {timetables.length} divisions simultaneously</p>
          </div>
          <div className="flex gap-4">
            <div className="text-center">
              <p className="text-2xl font-black text-emerald-400 animate-count-up">{totalStats.ok}</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Total OK</p>
            </div>
            <div className="w-px bg-slate-700"></div>
            <div className="text-center">
              <p className={`text-2xl font-black ${totalStats.fail > 0 ? 'text-amber-400' : 'text-slate-300'} animate-count-up`}>{totalStats.fail}</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Conflicts</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
        {timetables.map(t => (
          <button
            key={t.divisionId}
            onClick={() => setCurrentDivision(t.divisionId)}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all flex items-center gap-2 ${currentDivision === t.divisionId
              ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-md shadow-indigo-200/50 hover:shadow-lg'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:border-indigo-300'
              }`}
          >
            Division {t.divisionName}
            <span className={`px-1.5 py-0.5 rounded text-[10px] ${t.stats.fail > 0 ? (currentDivision === t.divisionId ? 'bg-amber-500/30 text-white' : 'bg-amber-100 text-amber-700') :
              (currentDivision === t.divisionId ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-600')
              }`}>
              {t.stats.fail > 0 ? `${t.stats.fail} conflicts` : 'Perfect'}
            </span>
          </button>
        ))}
      </div>

      <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/60">
        {currentTimetable ? (
          <TimetablePreview
            sessions={currentTimetable.sessions}
            meta={currentTimetable.meta}
            stats={currentTimetable.stats}
          />
        ) : (
          <div className="text-center py-10 text-slate-500">
            Select a division above to view its detailed timetable
          </div>
        )}
      </div>
    </div>
  );
}
