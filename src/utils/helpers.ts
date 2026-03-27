import type { Classroom } from '../types';

export function toMinutes(timeStr: string): number {
    const [h, m] = timeStr.split(':').map(Number); return h * 60 + m;
}

export function getInitials(name: string): string {
    if (!name) return '';
    return name.replace(/^(Dr\.|Prof\.)\s*/i, '').split(' ').map(n => n[0]).join('').toUpperCase();
}

export function getRoomShortName(name: string): string {
    if (!name) return '';
    if (name.toLowerCase().includes('lab')) return `Lab ${name.replace(/[^0-9]/g, '')}`;
    return name.replace(/[^v0-9]/ig, '');
}

export function shuffleArray<T>(array: T[]): T[] {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

export function crossesBreak(startMin: number, durMin: number, breaks: Set<number>): boolean {
    for (let m = startMin; m < startMin + durMin; m += 15) {
        if (breaks.has(m)) return true;
    }
    return false;
}

export function generateBatchLabels(count: number): string[] {
    return Array.from({ length: count }, (_, i) => `B${i + 1}`);
}

export function classifyClassrooms(rooms: Classroom[]): { classrooms: Classroom[]; labs: Classroom[] } {
    const classrooms = rooms.filter(r => r.name.toLowerCase().includes('room') || (!r.name.toLowerCase().includes('lab') && r.capacity >= 50));
    const labs = rooms.filter(r => r.name.toLowerCase().includes('lab') || r.capacity < 50);
    return { classrooms, labs };
}

export function formatDateDDMMYYYY(date: Date): string {
    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const y = date.getFullYear();
    return `${d}/${m}/${y}`;
}

export function getCurrentAcademicYear(): string {
    const y = new Date().getFullYear();
    return `${y}-${(y + 1).toString().slice(2)}`;
}

export const SESSION_COLORS: Record<string, { bg: string; border: string; text: string }> = {
    lecture: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-800' },
    practical: { bg: 'bg-amber-50', border: 'border-amber-300', text: 'text-amber-900' },
    tutorial: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-800' },
};

export const TYPE_LABELS: Record<string, string> = { lecture: 'L', practical: 'P', tutorial: 'T' };
