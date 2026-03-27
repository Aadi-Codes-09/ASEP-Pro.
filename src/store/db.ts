// ===== Types =====
import type { Faculty, Division, Classroom, Timeslot, Subject, Lecture, ConflictResult } from '../types';
export type { Faculty, Division, Classroom, Timeslot, Subject, Lecture, ConflictResult };


// ===== Helpers =====
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

function getItems<T>(key: string): T[] {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

function setItems<T>(key: string, items: T[]): void {
  localStorage.setItem(key, JSON.stringify(items));
}

// ===== Faculty CRUD =====
export function getFaculty(): Faculty[] {
  return getItems<Faculty>('tts_faculty');
}

export function addFaculty(name: string): Faculty {
  const items = getFaculty();
  const item: Faculty = { id: generateId(), name };
  items.push(item);
  setItems('tts_faculty', items);
  return item;
}

export function updateFaculty(id: string, name: string): Faculty | null {
  const items = getFaculty();
  const index = items.findIndex(f => f.id === id);
  if (index === -1) return null;
  items[index].name = name;
  setItems('tts_faculty', items);
  return items[index];
}

export function deleteFaculty(id: string): void {
  setItems('tts_faculty', getFaculty().filter(f => f.id !== id));
}

// ===== Division CRUD =====
export function getDivisions(): Division[] {
  return getItems<Division>('tts_divisions');
}

export function addDivision(name: string): Division {
  const items = getDivisions();
  const item: Division = { id: generateId(), name };
  items.push(item);
  setItems('tts_divisions', items);
  return item;
}

export function updateDivision(id: string, name: string): Division | null {
  const items = getDivisions();
  const index = items.findIndex(d => d.id === id);
  if (index === -1) return null;
  items[index].name = name;
  setItems('tts_divisions', items);
  return items[index];
}

export function deleteDivision(id: string): void {
  setItems('tts_divisions', getDivisions().filter(d => d.id !== id));
}

// ===== Subject CRUD =====
const SUBJECTS_KEY = 'timetable_subjects';

export function getSubjects(): Subject[] {
  const data = localStorage.getItem(SUBJECTS_KEY);
  return data ? JSON.parse(data) : [];
}

function saveSubjects(subjects: Subject[]): void {
  localStorage.setItem(SUBJECTS_KEY, JSON.stringify(subjects));
}

export function addSubject(name: string, code?: string): Subject {
  const subjects = getSubjects();
  const newSubject: Subject = {
    id: crypto.randomUUID(),
    name,
    code,
  };
  subjects.push(newSubject);
  saveSubjects(subjects);
  return newSubject;
}

export function updateSubject(id: string, name: string, code?: string): Subject | null {
  const subjects = getSubjects();
  const index = subjects.findIndex(s => s.id === id);
  if (index === -1) return null;

  subjects[index] = {
    ...subjects[index],
    name,
    code,
  };
  saveSubjects(subjects);
  return subjects[index];
}

export function deleteSubject(id: string): boolean {
  const subjects = getSubjects();
  const filtered = subjects.filter(s => s.id !== id);
  if (filtered.length === subjects.length) return false;
  saveSubjects(filtered);
  return true;
}

export function getSubjectById(id: string): Subject | undefined {
  const subjects = getSubjects();
  return subjects.find(s => s.id === id);
}

// ===== Classroom CRUD =====
export function getClassrooms(): Classroom[] {
  return getItems<Classroom>('tts_classrooms');
}

export function addClassroom(name: string, capacity: number): Classroom {
  const items = getClassrooms();
  const item: Classroom = { id: generateId(), name, capacity };
  items.push(item);
  setItems('tts_classrooms', items);
  return item;
}

export function updateClassroom(id: string, name: string, capacity: number): Classroom | null {
  const items = getClassrooms();
  const index = items.findIndex(c => c.id === id);
  if (index === -1) return null;
  items[index].name = name;
  items[index].capacity = capacity;
  setItems('tts_classrooms', items);
  return items[index];
}

export function deleteClassroom(id: string): void {
  setItems('tts_classrooms', getClassrooms().filter(c => c.id !== id));
}

// ===== Timeslot CRUD =====
export function getTimeslots(): Timeslot[] {
  return getItems<Timeslot>('tts_timeslots');
}

export function addTimeslot(day: string, start: string, end: string): Timeslot {
  const items = getTimeslots();
  const item: Timeslot = { id: generateId(), day, start, end };
  items.push(item);
  setItems('tts_timeslots', items);
  return item;
}

export function updateTimeslot(id: string, day: string, start: string, end: string): Timeslot | null {
  const items = getTimeslots();
  const index = items.findIndex(t => t.id === id);
  if (index === -1) return null;
  items[index].day = day;
  items[index].start = start;
  items[index].end = end;
  setItems('tts_timeslots', items);
  return items[index];
}

export function deleteTimeslot(id: string): void {
  setItems('tts_timeslots', getTimeslots().filter(t => t.id !== id));
}

// ===== Lecture / Timetable =====
export function getLectures(): Lecture[] {
  return getItems<Lecture>('tts_lectures');
}

export function deleteLecture(id: string): void {
  setItems('tts_lectures', getLectures().filter(l => l.id !== id));
}

export function clearLecturesByDivision(divisionId: string): void {
  setItems('tts_lectures', getLectures().filter(l => l.divisionId !== divisionId));
}

export function updateLecture(id: string, updatedLecture: Lecture): Lecture | null {
  const lectures = getLectures();
  const index = lectures.findIndex(l => l.id === id);
  if (index === -1) return null;
  lectures[index] = updatedLecture;
  setItems('tts_lectures', lectures);
  return updatedLecture;
}

export function copyLecture(lectureId: string, newTimeslotId: string): { success: boolean; message?: string } {
  console.log('copyLecture called with:', { lectureId, newTimeslotId });
  const lectures = getLectures();
  console.log('Current lectures count:', lectures.length);
  const lecture = lectures.find(l => l.id === lectureId);

  if (!lecture) {
    console.error('copyLecture: Lecture not found');
    return { success: false, message: 'Lecture not found' };
  }

  console.log('Original lecture:', lecture);

  // Check if there's already a lecture in this slot for the same division
  const existingLecture = lectures.find(
    l => l.timeslotId === newTimeslotId &&
      l.divisionId === lecture.divisionId
  );

  if (existingLecture) {
    console.warn('copyLecture: Slot already occupied for this division');
    return { success: false, message: 'This time slot is already occupied for this division' };
  }

  // Create a copy with new timeslot
  const newLecture: Lecture = {
    id: generateId(),
    facultyId: lecture.facultyId,
    divisionId: lecture.divisionId,
    classroomId: lecture.classroomId,
    timeslotId: newTimeslotId,
    subject: lecture.subject,
  };

  console.log('New lecture created:', newLecture);

  const updated = [...lectures, newLecture];
  console.log('Saving lectures, new count:', updated.length);
  setItems('tts_lectures', updated);
  console.log('Lectures saved to localStorage');
  return { success: true, message: 'Lecture copied successfully!' };
}
export function clearSchedule(): void {
  if (!confirm('This will clear all scheduled lectures. Continue?')) return;
  setItems('tts_lectures', []);
}





// ===== Conflict Detection + Scheduling =====
export function scheduleLecture(
  facultyId: string,
  divisionId: string,
  classroomId: string,
  timeslotId: string,
  subject: string,
  type: 'lecture' | 'practical' | 'tutorial' = 'lecture',
  batchLabel?: string
): ConflictResult {
  const lectures = getLectures();
  const conflicts: string[] = [];
  const faculty = getFaculty();
  const classrooms = getClassrooms();
  const divisions = getDivisions();
  const timeslots = getTimeslots();

  const timeslot = timeslots.find(t => t.id === timeslotId);
  if (!timeslot) return { success: false, message: 'Invalid timeslot', conflicts: ['Selected time slot not found'] };

  // Check all existing lectures for this timeslot
  for (const lecture of lectures) {
    if (lecture.timeslotId === timeslotId) {
      if (lecture.facultyId === facultyId) {
        const f = faculty.find(x => x.id === facultyId);
        conflicts.push(`Faculty "${f?.name || 'Unknown'}" is already teaching during ${timeslot.day} ${timeslot.start}–${timeslot.end}`);
      }
      if (lecture.classroomId === classroomId) {
        const c = classrooms.find(x => x.id === classroomId);
        conflicts.push(`Classroom "${c?.name || 'Unknown'}" is already occupied during ${timeslot.day} ${timeslot.start}–${timeslot.end}`);
      }
      if (lecture.divisionId === divisionId) {
        const d = divisions.find(x => x.id === divisionId);
        conflicts.push(`Division "${d?.name || 'Unknown'}" already has a lecture during ${timeslot.day} ${timeslot.start}–${timeslot.end}`);
      }
    }
  }

  if (conflicts.length > 0) {
    const suggestions = suggestFreeSlots(facultyId, divisionId, classroomId);
    return { success: false, conflicts, suggestions };
  }

  // No conflict — save lecture
  const newLecture: Lecture = {
    id: generateId(),
    facultyId,
    divisionId,
    classroomId,
    timeslotId,
    subject,
    type,
    batchLabel,
  };
  const updated = [...lectures, newLecture];
  setItems('tts_lectures', updated);
  return { success: true, message: 'Lecture scheduled successfully!' };
}

// ===== Free Slot Suggestions =====
export function suggestFreeSlots(
  facultyId: string,
  divisionId: string,
  classroomId: string
): Timeslot[] {
  const lectures = getLectures();
  const timeslots = getTimeslots();

  return timeslots.filter(ts => {
    const hasConflict = lectures.some(
      l =>
        l.timeslotId === ts.id &&
        (l.facultyId === facultyId || l.classroomId === classroomId || l.divisionId === divisionId)
    );
    return !hasConflict;
  });
}

// ===== Seed Demo Data =====
export function seedData(): void {
  if (localStorage.getItem('tts_seeded_v5')) return;

  // Clear old data to apply the new hardcoded items
  localStorage.clear();

  const faculties = ['Prof. J.A Ansari', 'Prof. Jupinder Kaur', 'Prof. Maya Kurulekar', 'Prof. Srinivas Chippalkatti', 'Prof. Yogita Patil', 'Prof. Aditya Bhope', 'Prof. Swapnil', 'Prof. Ketki Shinde', 'Prof. Hemlata Uday Karne', 'Prof.Vishal B Ambhore', 'Prof.Kailas R Patil', 'Prof.Kaustubh M Utpat'];
  faculties.forEach(name => addFaculty(name));

  const divs = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  divs.forEach(name => addDivision(name));

  const rooms = [
    { name: 'Room 2403', capacity: 60 },
    { name: 'Room 2404', capacity: 60 },
    { name: 'Room 2405', capacity: 60 },
    { name: 'Room 2406', capacity: 60 },
    { name: 'Lab 2408', capacity: 30 },
    { name: 'Lab 2416', capacity: 40 },
  ];
  rooms.forEach(r => addClassroom(r.name, r.capacity));

  // Subjects are now managed by users - no pre-seeded subjects

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const times = [
    { start: '09:15', end: '10:15' },
    { start: '10:15', end: '11:15' },
    { start: '11:15', end: '12:15' },
    { start: '12:15', end: '13:15' },
    { start: '14:15', end: '15:15' },
    { start: '15:15', end: '16:15' },
  ];
  days.forEach(day => {
    times.forEach(t => addTimeslot(day, t.start, t.end));
  });

  localStorage.setItem('tts_seeded_v5', 'true');
}

// ===== Data Management Utilities =====
export function clearAllData(): void {
  const confirmClear = confirm('Are you sure you want to clear ALL data? This cannot be undone!');
  if (!confirmClear) return;

  localStorage.removeItem('tts_faculty');
  localStorage.removeItem('tts_divisions');
  localStorage.removeItem('tts_classrooms');
  localStorage.removeItem('tts_subjects');
  localStorage.removeItem('tts_timeslots');
  localStorage.removeItem('tts_lectures');
  localStorage.removeItem('tts_seeded_v4');

  alert('All data cleared successfully! The page will reload.');
  window.location.reload();
}

export function exportData(): string {
  const data = {
    faculty: getFaculty(),
    divisions: getDivisions(),
    classrooms: getClassrooms(),
    timeslots: getTimeslots(),
    lectures: getLectures(),
    exportDate: new Date().toISOString(),
  };
  return JSON.stringify(data, null, 2);
}

export function importData(jsonString: string): boolean {
  try {
    const data = JSON.parse(jsonString);

    if (data.faculty) setItems('tts_faculty', data.faculty);
    if (data.divisions) setItems('tts_divisions', data.divisions);
    if (data.classrooms) setItems('tts_classrooms', data.classrooms);
    if (data.timeslots) setItems('tts_timeslots', data.timeslots);
    if (data.lectures) setItems('tts_lectures', data.lectures);

    alert('Data imported successfully! The page will reload.');
    window.location.reload();
    return true;
  } catch (error) {
    alert('Failed to import data. Please check the JSON format.');
    return false;
  }
}

export function downloadBackup(): void {
  const data = exportData();
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `timetable-backup-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
