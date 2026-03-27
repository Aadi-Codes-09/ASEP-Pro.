export interface Faculty { id: string; name: string; email?: string; department?: string; designation?: string; }
export interface Division { id: string; name: string; department?: string; strength?: number; }
export interface Classroom { id: string; name: string; type?: 'classroom' | 'lab'; capacity: number; building?: string; }
export interface Subject { id: string; name: string; code?: string; credits?: number; department?: string; semester?: number; }
export interface Timeslot { id: string; day: string; start: string; end: string; isBreak?: boolean; }
export interface Lecture { id: string; facultyId: string; divisionId: string; classroomId: string; timeslotId: string; subject: string; type?: 'lecture' | 'practical' | 'tutorial'; batchLabel?: string; }

export interface BatchFaculty { facultyId: string; labFacultyId: string; }
export interface SubjectConfig {
    subjectId: string; subjectName: string; subjectCode: string; lectures: number; practicals: number; tutorials: number;
    facultyId: string; batchFaculty: BatchFaculty[];
}
export interface CellEntry {
    type: 'lecture' | 'practical' | 'tutorial'; subjectName: string; subjectCode: string;
    facultyInitials: string; roomShort: string; batchLabel: string; isPractical2hr?: boolean;
}
export interface ScheduledSession {
    id?: string; type: 'lecture' | 'practical' | 'tutorial'; subjectName: string; subjectCode?: string; day: string; startMin: number; endMin: number;
    status?: 'ok' | 'conflict'; conflictNote?: string; entries: CellEntry[];
}
export interface TimetableMeta {
    academicYear: string; semester: string; facultyDept: string; department: string; programme: string; version: string;
    formNo: string; dateWef: string; pattern: string; studentStrength: string; division: string;
}
export interface GenerationStats { ok: number; fail: number; lectures?: number; practicals?: number; tutorials?: number; }
export interface DivisionTimetable {
    divisionId: string; divisionName: string; sessions: ScheduledSession[]; meta: TimetableMeta; stats: GenerationStats;
    generatedAt?: string;
}
export interface ConflictResult {
    success: boolean;
    message?: string;
    conflicts?: string[];
    suggestions?: Timeslot[];
}
