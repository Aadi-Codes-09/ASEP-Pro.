import { AlertTriangle, TrendingUp, Lightbulb, CheckCircle2, Building2 } from 'lucide-react';
import { getFaculty, getClassrooms, getTimeslots, getLectures } from '../store/db';

interface AIInsightsProps {
  selectedFaculty?: string;
  selectedClassroom?: string;
  selectedDivision?: string;
  selectedTimeslot?: string;
}

export function AIInsights({ 
  selectedFaculty, 
  selectedDivision,
  selectedTimeslot 
}: AIInsightsProps) {
  const faculty = getFaculty();
  const classrooms = getClassrooms();
  const timeslots = getTimeslots();
  const lectures = getLectures();

  // Calculate faculty workload warning
  const getFacultyWarning = () => {
    if (!selectedFaculty) return null;

    const facultyLectures = lectures.filter(l => l.facultyId === selectedFaculty);
    const hours = facultyLectures.reduce((total, lecture) => {
      const slot = timeslots.find(t => t.id === lecture.timeslotId);
      if (slot) {
        const [startH, startM] = slot.start.split(':').map(Number);
        const [endH, endM] = slot.end.split(':').map(Number);
        return total + (endH * 60 + endM - (startH * 60 + startM)) / 60;
      }
      return total;
    }, 0);

    const facultyMember = faculty.find(f => f.id === selectedFaculty);
    
    if (hours > 24) {
      return {
        type: 'error' as const,
        icon: AlertTriangle,
        title: 'Faculty Overload Warning',
        message: `${facultyMember?.name} is already teaching ${hours.toFixed(1)} hours/week (exceeds 24h limit). Consider redistributing workload.`
      };
    } else if (hours > 20) {
      return {
        type: 'warning' as const,
        icon: AlertTriangle,
        title: 'High Workload Alert',
        message: `${facultyMember?.name} is teaching ${hours.toFixed(1)} hours/week. Approaching maximum capacity.`
      };
    } else if (hours < 12) {
      return {
        type: 'info' as const,
        icon: TrendingUp,
        title: 'Capacity Available',
        message: `${facultyMember?.name} is teaching ${hours.toFixed(1)} hours/week. Can handle more classes.`
      };
    }

    return {
      type: 'success' as const,
      icon: CheckCircle2,
      title: 'Balanced Workload',
      message: `${facultyMember?.name} has a balanced workload of ${hours.toFixed(1)} hours/week.`
    };
  };

  // Predict conflict probability
  const getConflictProbability = () => {
    if (!selectedTimeslot) return null;

    const slotLectures = lectures.filter(l => l.timeslotId === selectedTimeslot);
    const slot = timeslots.find(t => t.id === selectedTimeslot);
    
    if (!slot) return null;

    const occupiedRooms = slotLectures.length;
    const totalRooms = classrooms.length;
    const probability = (occupiedRooms / totalRooms) * 100;

    let type: 'success' | 'warning' | 'error' = 'success';
    let message = '';

    if (probability > 80) {
      type = 'error';
      message = `High conflict risk! ${occupiedRooms}/${totalRooms} rooms occupied during ${slot.day} ${slot.start}-${slot.end}. Limited availability.`;
    } else if (probability > 50) {
      type = 'warning';
      message = `Moderate conflict risk. ${occupiedRooms}/${totalRooms} rooms occupied during ${slot.day} ${slot.start}-${slot.end}.`;
    } else {
      type = 'success';
      message = `Low conflict risk. ${totalRooms - occupiedRooms} rooms available during ${slot.day} ${slot.start}-${slot.end}.`;
    }

    return {
      type,
      icon: type === 'error' ? AlertTriangle : type === 'warning' ? AlertTriangle : CheckCircle2,
      title: 'Conflict Probability',
      message,
      probability: Math.round(probability)
    };
  };

  // Smart room suggestions
  const getRoomSuggestions = () => {
    if (!selectedFaculty || !selectedDivision || !selectedTimeslot) return null;

    const currentSlot = timeslots.find(t => t.id === selectedTimeslot);
    
    if (!currentSlot) return null;

    // Find rooms available at this timeslot
    const occupiedRooms = new Set(
      lectures
        .filter(l => l.timeslotId === selectedTimeslot)
        .map(l => l.classroomId)
    );

    const availableRooms = classrooms.filter(r => !occupiedRooms.has(r.id));

    if (availableRooms.length === 0) {
      return {
        type: 'error' as const,
        icon: Building2,
        title: 'No Rooms Available',
        message: `All rooms are occupied during ${currentSlot.day} ${currentSlot.start}-${currentSlot.end}. Try a different time slot.`,
        rooms: []
      };
    }

    // Sort by capacity (prefer larger rooms for flexibility)
    const sortedRooms = availableRooms.sort((a, b) => b.capacity - a.capacity);

    return {
      type: 'success' as const,
      icon: Building2,
      title: 'Smart Room Suggestions',
      message: `${availableRooms.length} rooms available for ${currentSlot.day} ${currentSlot.start}-${currentSlot.end}:`,
      rooms: sortedRooms.slice(0, 3).map(r => ({
        name: r.name,
        capacity: r.capacity,
        reason: r.capacity > 50 ? 'Large capacity' : r.capacity > 30 ? 'Medium capacity' : 'Small capacity'
      }))
    };
  };

  const facultyWarning = getFacultyWarning();
  const conflictProb = getConflictProbability();
  const roomSuggestions = getRoomSuggestions();

  const insights = [facultyWarning, conflictProb, roomSuggestions].filter((insight): insight is NonNullable<typeof insight> => insight !== null);

  if (insights.length === 0) {
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center shrink-0">
            <Lightbulb className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-blue-900 mb-1">AI Insights</h3>
            <p className="text-xs text-blue-700">
              Select faculty, division, and timeslot to see intelligent suggestions and warnings.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {insights.map((insight, idx) => {
        if (!insight) return null;
        
        const Icon = insight.icon;
        const bgColor = insight.type === 'error' ? 'bg-red-50 border-red-200' :
                        insight.type === 'warning' ? 'bg-amber-50 border-amber-200' :
                        insight.type === 'info' ? 'bg-blue-50 border-blue-200' :
                        'bg-emerald-50 border-emerald-200';
        
        const iconColor = insight.type === 'error' ? 'bg-red-500' :
                         insight.type === 'warning' ? 'bg-amber-500' :
                         insight.type === 'info' ? 'bg-blue-500' :
                         'bg-emerald-500';
        
        const textColor = insight.type === 'error' ? 'text-red-900' :
                         insight.type === 'warning' ? 'text-amber-900' :
                         insight.type === 'info' ? 'text-blue-900' :
                         'text-emerald-900';
        
        const subTextColor = insight.type === 'error' ? 'text-red-700' :
                            insight.type === 'warning' ? 'text-amber-700' :
                            insight.type === 'info' ? 'text-blue-700' :
                            'text-emerald-700';

        return (
          <div key={idx} className={`border rounded-xl p-4 ${bgColor}`}>
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 ${iconColor} rounded-lg flex items-center justify-center shrink-0`}>
                <Icon className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <h3 className={`text-sm font-semibold mb-1 ${textColor}`}>
                  {insight.title}
                  {'probability' in insight && typeof insight.probability === 'number' && (
                    <span className="ml-2 text-xs font-normal">({insight.probability}% occupied)</span>
                  )}
                </h3>
                <p className={`text-xs ${subTextColor}`}>{insight.message}</p>
                
                {('rooms' in insight && insight.rooms && Array.isArray(insight.rooms) && insight.rooms.length > 0) ? (
                  <div className="mt-3 space-y-2">
                    {insight.rooms.map((room: any, ridx: number) => (
                      <div key={ridx} className="flex items-center justify-between bg-white/60 rounded-lg px-3 py-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{room.name}</p>
                          <p className="text-xs text-slate-600">{room.reason}</p>
                        </div>
                        <span className="text-xs font-medium text-slate-700">
                          {room.capacity} seats
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
