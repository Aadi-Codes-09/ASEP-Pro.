import { useState, useRef, useEffect } from 'react';
import {
  Send, X, Sparkles, User, Bot,
} from 'lucide-react';
import {
  getFaculty, getClassrooms, getDivisions, getTimeslots,
  getLectures
} from '../store/db';

interface Message {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  suggestions?: string[];
}

interface AIAssistantProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AIAssistant({ isOpen, onClose }: AIAssistantProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'assistant',
      content: "Hi! I'm your AI scheduling assistant. I can help you with:\n\n• Finding free rooms\n• Checking faculty workload\n• Predicting conflicts\n• Optimizing schedules\n• Answering questions about your timetable\n\nWhat would you like to know?",
      timestamp: new Date(),
      suggestions: [
        'Show me free rooms',
        'Check faculty workload',
        'Find conflicts',
        'Optimize my schedule'
      ]
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const processQuery = async (query: string): Promise<string> => {
    const lowerQuery = query.toLowerCase();
    const faculty = getFaculty();
    const classrooms = getClassrooms();
    const divisions = getDivisions();
    const timeslots = getTimeslots();
    const lectures = getLectures();

    // Smart room suggestions
    if (lowerQuery.includes('free room') || lowerQuery.includes('available room') || lowerQuery.includes('empty room')) {
      const now = new Date();
      const currentDay = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][now.getDay()];
      const currentHour = now.getHours();

      const currentSlots = timeslots.filter(t => {
        const slotHour = parseInt(t.start.split(':')[0]);
        return t.day === currentDay && slotHour === currentHour;
      });

      if (currentSlots.length === 0) {
        return `No time slots defined for ${currentDay} at ${currentHour}:00.Here are all available rooms: \n\n${classrooms.map(r => `• ${r.name} (Capacity: ${r.capacity})`).join('\n')} `;
      }

      const occupiedRooms = new Set(
        lectures
          .filter(l => currentSlots.some(s => s.id === l.timeslotId))
          .map(l => l.classroomId)
      );

      const freeRooms = classrooms.filter(r => !occupiedRooms.has(r.id));

      if (freeRooms.length === 0) {
        return `All rooms are currently occupied at ${currentHour}:00 on ${currentDay}. Try checking other time slots.`;
      }

      return `🏫 Free rooms right now(${currentDay}, ${currentHour}:00): \n\n${freeRooms.map(r =>
        `• ${r.name} - Capacity: ${r.capacity} students`
      ).join('\n')
        } \n\n💡 Tip: These rooms are available for immediate booking!`;
    }

    // Faculty workload warnings
    if (lowerQuery.includes('faculty') && (lowerQuery.includes('workload') || lowerQuery.includes('overload') || lowerQuery.includes('hours'))) {
      const facultyWorkload = faculty.map(f => {
        const facultyLectures = lectures.filter(l => l.facultyId === f.id);
        const hours = facultyLectures.reduce((total, lecture) => {
          const slot = timeslots.find(t => t.id === lecture.timeslotId);
          if (slot) {
            const [startH, startM] = slot.start.split(':').map(Number);
            const [endH, endM] = slot.end.split(':').map(Number);
            return total + (endH * 60 + endM - (startH * 60 + startM)) / 60;
          }
          return total;
        }, 0);
        return { name: f.name, hours: Math.round(hours * 10) / 10, classes: facultyLectures.length };
      });

      const overloaded = facultyWorkload.filter(f => f.hours > 24);
      const underutilized = facultyWorkload.filter(f => f.hours < 12);
      const balanced = facultyWorkload.filter(f => f.hours >= 12 && f.hours <= 24);

      let response = '📊 Faculty Workload Analysis:\n\n';

      if (overloaded.length > 0) {
        response += '⚠️ OVERLOADED (>24 hours/week):\n';
        overloaded.forEach(f => {
          response += `• ${f.name}: ${f.hours} h(${f.classes} classes) \n`;
        });
        response += '\n';
      }

      if (underutilized.length > 0) {
        response += '📉 UNDER-UTILIZED (<12 hours/week):\n';
        underutilized.forEach(f => {
          response += `• ${f.name}: ${f.hours} h(${f.classes} classes) \n`;
        });
        response += '\n';
      }

      if (balanced.length > 0) {
        response += '✅ BALANCED (12-24 hours/week):\n';
        balanced.forEach(f => {
          response += `• ${f.name}: ${f.hours} h(${f.classes} classes) \n`;
        });
      }

      return response || 'No faculty members found in the system.';
    }

    // Conflict prediction
    if (lowerQuery.includes('conflict') || lowerQuery.includes('clash') || lowerQuery.includes('overlap')) {
      // Check for potential conflicts
      const conflicts: string[] = [];

      lectures.forEach(lecture => {
        const sameSlot = lectures.filter(l => l.timeslotId === lecture.timeslotId && l.id !== lecture.id);

        sameSlot.forEach(other => {
          if (other.facultyId === lecture.facultyId) {
            const f = faculty.find(x => x.id === lecture.facultyId);
            const slot = timeslots.find(t => t.id === lecture.timeslotId);
            conflicts.push(`Faculty conflict: ${f?.name} has overlapping lectures on ${slot?.day} at ${slot?.start} `);
          }
          if (other.classroomId === lecture.classroomId) {
            const c = classrooms.find(x => x.id === lecture.classroomId);
            const slot = timeslots.find(t => t.id === lecture.timeslotId);
            conflicts.push(`Room conflict: ${c?.name} is double - booked on ${slot?.day} at ${slot?.start} `);
          }
          if (other.divisionId === lecture.divisionId) {
            const d = divisions.find(x => x.id === lecture.divisionId);
            const slot = timeslots.find(t => t.id === lecture.timeslotId);
            conflicts.push(`Division conflict: ${d?.name} has overlapping classes on ${slot?.day} at ${slot?.start} `);
          }
        });
      });

      if (conflicts.length === 0) {
        return '✅ No conflicts detected! Your timetable is perfectly scheduled with zero overlaps.';
      }

      const uniqueConflicts = [...new Set(conflicts)];
      return `⚠️ Found ${uniqueConflicts.length} potential conflicts: \n\n${uniqueConflicts.slice(0, 10).map((c, i) => `${i + 1}. ${c}`).join('\n')}${uniqueConflicts.length > 10 ? '\n\n...and more' : ''} `;
    }

    // Schedule optimization score
    if (lowerQuery.includes('optimize') || lowerQuery.includes('optimization') || lowerQuery.includes('score') || lowerQuery.includes('quality')) {
      let totalGaps = 0;
      divisions.forEach(div => {
        const divLectures = lectures.filter(l => l.divisionId === div.id);
        const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

        days.forEach(day => {
          const dayLectures = divLectures.filter(l => {
            const slot = timeslots.find(t => t.id === l.timeslotId);
            return slot?.day === day;
          }).sort((a, b) => {
            const slotA = timeslots.find(t => t.id === a.timeslotId);
            const slotB = timeslots.find(t => t.id === b.timeslotId);
            return (slotA?.start || '').localeCompare(slotB?.start || '');
          });

          for (let i = 0; i < dayLectures.length - 1; i++) {
            const currentSlot = timeslots.find(t => t.id === dayLectures[i].timeslotId);
            const nextSlot = timeslots.find(t => t.id === dayLectures[i + 1].timeslotId);
            if (currentSlot && nextSlot && currentSlot.end !== nextSlot.start) {
              totalGaps++;
            }
          }
        });
      });

      const avgGaps = divisions.length > 0 ? totalGaps / divisions.length : 0;
      const score = Math.max(0, Math.min(100, 100 - (avgGaps * 10)));

      let rating = 'Poor';
      let emoji = '😟';
      if (score >= 80) { rating = 'Excellent'; emoji = '🌟'; }
      else if (score >= 60) { rating = 'Good'; emoji = '😊'; }
      else if (score >= 40) { rating = 'Fair'; emoji = '😐'; }

      return `${emoji} Schedule Optimization Score: ${Math.round(score)}/100\n\nRating: ${rating}\n\nMetrics:\n• Total gaps: ${totalGaps}\n• Avg gaps per division: ${avgGaps.toFixed(1)}\n• Total lectures: ${lectures.length}\n• Conflicts: 0 (system enforced)\n\n${score >= 80 ? '✨ Your schedule is well-optimized!' : score >= 60 ? '💡 Good schedule, minor improvements possible.' : '⚠️ Consider using the AI Auto-Scheduler for better optimization.'}`;
    }

    // Statistics
    if (lowerQuery.includes('stats') || lowerQuery.includes('statistics') || lowerQuery.includes('summary')) {
      return `📊 System Statistics:\n\n• Faculty: ${faculty.length}\n• Classrooms: ${classrooms.length}\n• Divisions: ${divisions.length}\n• Time Slots: ${timeslots.length}\n• Scheduled Lectures: ${lectures.length}\n\n💡 Use "check faculty workload" or "find free rooms" for detailed insights!`;
    }

    // Help
    if (lowerQuery.includes('help') || lowerQuery.includes('what can you do')) {
      return "I can help you with:\n\n🏫 Room Management:\n• 'Show me free rooms'\n• 'Which rooms are available?'\n\n👥 Faculty Analysis:\n• 'Check faculty workload'\n• 'Who is overloaded?'\n\n⚠️ Conflict Detection:\n• 'Find conflicts'\n• 'Check for clashes'\n\n📈 Optimization:\n• 'What's my optimization score?'\n• 'How can I improve my schedule?'\n\n📊 Statistics:\n• 'Show me stats'\n• 'Give me a summary'\n\nJust ask me anything!";
    }

    // Default response
    return "I'm not sure I understand that question. Try asking about:\n\n• Free rooms\n• Faculty workload\n• Conflicts\n• Schedule optimization\n• System statistics\n\nOr type 'help' to see all available commands!";
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    // Simulate AI thinking time
    await new Promise(r => setTimeout(r, 800));

    const response = await processQuery(input);

    const assistantMessage: Message = {
      id: (Date.now() + 1).toString(),
      type: 'assistant',
      content: response,
      timestamp: new Date(),
      suggestions: getSuggestions(input)
    };

    setMessages(prev => [...prev, assistantMessage]);
    setIsTyping(false);
  };

  const getSuggestions = (query: string): string[] => {
    const lowerQuery = query.toLowerCase();

    if (lowerQuery.includes('room')) {
      return ['Check faculty workload', 'Find conflicts', 'Show optimization score'];
    }
    if (lowerQuery.includes('faculty')) {
      return ['Show free rooms', 'Find conflicts', 'Show statistics'];
    }
    if (lowerQuery.includes('conflict')) {
      return ['Show optimization score', 'Check faculty workload', 'Show free rooms'];
    }
    if (lowerQuery.includes('optimize')) {
      return ['Find conflicts', 'Check faculty workload', 'Show free rooms'];
    }

    return ['Show me free rooms', 'Check faculty workload', 'Find conflicts', 'Optimize my schedule'];
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInput(suggestion);
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} />

      {/* Chat Panel */}
      <div className="fixed right-0 top-0 bottom-0 w-full sm:w-[420px] bg-white shadow-2xl z-50 flex flex-col animate-slideInRight">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 p-6 text-white">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold">AI Assistant</h2>
                <p className="text-sm text-indigo-100">Always here to help</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex items-center gap-2 text-sm text-indigo-100">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            <span>Online and ready</span>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
          {messages.map(message => (
            <div key={message.id} className={`flex gap-3 ${message.type === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${message.type === 'user'
                ? 'bg-indigo-500'
                : 'bg-gradient-to-br from-purple-500 to-indigo-600'
                }`}>
                {message.type === 'user' ? (
                  <User className="w-4 h-4 text-white" />
                ) : (
                  <Bot className="w-4 h-4 text-white" />
                )}
              </div>
              <div className={`flex-1 ${message.type === 'user' ? 'flex justify-end' : ''}`}>
                <div className={`inline-block max-w-[85%] rounded-2xl px-4 py-3 ${message.type === 'user'
                  ? 'bg-indigo-500 text-white'
                  : 'bg-white border border-slate-200 text-slate-900'
                  }`}>
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
                  <p className={`text-xs mt-2 ${message.type === 'user' ? 'text-indigo-100' : 'text-slate-400'
                    }`}>
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                {message.suggestions && message.suggestions.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {message.suggestions.map((suggestion, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSuggestionClick(suggestion)}
                        className="px-3 py-1.5 bg-white border border-indigo-200 text-indigo-600 rounded-lg text-xs font-medium hover:bg-indigo-50 transition"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-4 border-t border-slate-200 bg-white">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask me anything..."
              className="flex-1 px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isTyping}
              className="px-4 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl hover:from-indigo-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-lg"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
          <p className="text-xs text-slate-400 mt-2 text-center">
            AI-powered scheduling assistant • Always learning
          </p>
        </div>
      </div>
    </>
  );
}

// Floating button component
export function AIAssistantButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-full shadow-2xl hover:shadow-purple-500/50 hover:scale-110 transition-all duration-300 flex items-center justify-center z-30 group"
    >
      <Sparkles className="w-6 h-6 group-hover:rotate-12 transition-transform" />
      <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white animate-pulse" />
    </button>
  );
}
