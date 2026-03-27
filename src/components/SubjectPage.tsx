import { useState } from 'react';
import { BookOpen, Plus, Pencil, Trash2, Save, X } from 'lucide-react';
import { getSubjects, addSubject, updateSubject, deleteSubject } from '../store/db';

export function SubjectPage() {
  const [subjects, setSubjects] = useState(getSubjects());
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addSubject(name.trim(), code.trim() || undefined);
    setSubjects(getSubjects());
    setName('');
    setCode('');
  };

  const handleEdit = (id: string, currentName: string, currentCode?: string) => {
    setEditId(id);
    setEditName(currentName);
    setEditCode(currentCode || '');
  };

  const handleSave = (id: string) => {
    if (!editName.trim()) return;
    updateSubject(id, editName.trim(), editCode.trim() || undefined);
    setSubjects(getSubjects());
    setEditId(null);
  };

  const handleDelete = (id: string) => {
    if (!confirm('Delete this subject? This cannot be undone.')) return;
    const success = deleteSubject(id);
    if (success) {
      setSubjects(getSubjects());
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Subject Management</h1>
        <p className="text-slate-500 mt-1">Manage your master list of subjects</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Form */}
        <div className="lg:col-span-1">
          <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-slate-200/60 shadow-sm p-6 sticky top-6">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
                <Plus className="w-5 h-5 text-indigo-600" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">Add Subject</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Subject Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g., Data Structures"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Subject Code (Optional)
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={e => setCode(e.target.value)}
                  placeholder="e.g., DS"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-semibold rounded-xl shadow-lg shadow-indigo-200/50 hover:shadow-xl transition-all duration-300 flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Subject
              </button>
            </div>
          </form>
        </div>

        {/* List */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-slate-600" />
                  <h2 className="text-lg font-semibold text-slate-900">All Subjects</h2>
                </div>
                <span className="text-sm text-slate-500 bg-slate-100 px-3 py-1 rounded-full font-medium">
                  {subjects.length} {subjects.length === 1 ? 'subject' : 'subjects'}
                </span>
              </div>
            </div>

            {subjects.length === 0 ? (
              <div className="p-12 text-center">
                <BookOpen className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                <p className="text-slate-400 text-sm">No subjects yet. Add your first subject!</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {subjects.map(subject => (
                  <div
                    key={subject.id}
                    className="p-4 hover:bg-slate-50/50 transition group"
                  >
                    {editId === subject.id ? (
                      <div className="flex items-center gap-3">
                        <div className="flex-1 grid grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={editName}
                            onChange={e => setEditName(e.target.value)}
                            className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                            placeholder="Subject name"
                            autoFocus
                          />
                          <input
                            type="text"
                            value={editCode}
                            onChange={e => setEditCode(e.target.value)}
                            className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                            placeholder="Code (optional)"
                          />
                        </div>
                        <button
                          onClick={() => handleSave(subject.id)}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition"

                          >
                          <Save className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setEditId(null)}
                          className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg transition"
                          title="Cancel"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
                            <BookOpen className="w-5 h-5 text-indigo-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800">{subject.name}</p>
                            {subject.code && (
                              <p className="text-xs text-slate-500 mt-0.5">Code: {subject.code}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                          <button
                            onClick={() => handleEdit(subject.id, subject.name, subject.code)}
                            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(subject.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
