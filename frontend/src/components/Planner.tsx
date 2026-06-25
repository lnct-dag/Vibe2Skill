import { Calendar, Clock, RefreshCw, AlertTriangle, Sparkles, Bookmark } from 'lucide-react';
import type { Task, ScheduleItem } from '../services/firebase';

interface PlannerProps {
  tasks: Task[];
  schedule: ScheduleItem[];
  onGenerateSchedule: () => void;
  isGeneratingSchedule: boolean;
  onSyncCalendar: () => void;
  isSyncingCalendar: boolean;
}

export default function Planner({
  tasks,
  schedule,
  onGenerateSchedule,
  isGeneratingSchedule,
  onSyncCalendar,
  isSyncingCalendar
}: PlannerProps) {
  
  const pendingTasks = tasks.filter(t => t.status !== 'completed');
  const atRiskTasks = pendingTasks.filter(t => t.riskLevel === 'high' || t.riskLevel === 'medium');

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">AI Schedule & Timeline</h1>
          <p className="text-gray-400 text-sm">Review your automatically allocated blocks, rest cycles, and calendar sync.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onSyncCalendar}
            disabled={isSyncingCalendar || tasks.length === 0}
            className="px-4 py-2 rounded-xl bg-pink-700 hover:bg-pink-600 text-white font-medium text-sm transition-all duration-200 flex items-center space-x-1.5 hover:shadow-[0_0_15px_rgba(236,72,153,0.3)] disabled:opacity-50 cursor-pointer"
          >
            <Calendar className="w-4 h-4" />
            <span>{isSyncingCalendar ? 'Syncing...' : 'Sync Google Calendar'}</span>
          </button>

          <button
            onClick={onGenerateSchedule}
            disabled={isGeneratingSchedule || tasks.length === 0}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all duration-200 flex items-center space-x-1.5 hover:shadow-[0_0_15px_rgba(99,102,241,0.3)] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isGeneratingSchedule ? 'animate-spin' : ''}`} />
            <span>{isGeneratingSchedule ? 'Creating schedule...' : 'AI Re-Plan Day'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timeline Schedule Column */}
        <div className="lg:col-span-2 space-y-4">
          <div className="glass-panel p-6 rounded-2xl space-y-4">
            <h2 className="text-xl font-display font-bold flex items-center space-x-2 text-indigo-300">
              <Clock className="w-5 h-5" />
              <span>Today's Flight Schedule</span>
            </h2>

            <div className="relative border-l-2 border-indigo-500/20 ml-3 pl-6 space-y-6 pt-2">
              {schedule.map((item, idx) => {
                const isFocus = item.type === 'focus';
                const isBreak = item.type === 'break';
                const isRoutine = item.type === 'routine';
                
                return (
                  <div key={item.id || idx} className="relative group">
                    {/* Dot on the timeline */}
                    <div className={`absolute -left-[31px] top-1.5 w-4 h-4 rounded-full border-2 transition-all duration-300 ${
                      isFocus ? 'bg-indigo-500 border-indigo-400 group-hover:scale-125' :
                      isBreak ? 'bg-emerald-500 border-emerald-400 group-hover:scale-125' :
                      isRoutine ? 'bg-cyan-500 border-cyan-400 group-hover:scale-125' :
                      'bg-gray-500 border-gray-400'
                    }`}></div>

                    {/* Timeline card content */}
                    <div className="glass-panel p-4 rounded-xl glass-panel-hover flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-indigo-400 font-semibold">{item.startTime} - {item.endTime}</span>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                            isFocus ? 'bg-indigo-500/10 text-indigo-400' :
                            isBreak ? 'bg-emerald-500/10 text-emerald-400' :
                            'bg-cyan-500/10 text-cyan-400'
                          }`}>
                            {item.type}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-white">{item.title}</h4>
                      </div>
                      
                      <div className="text-right text-xs text-gray-400 font-medium">
                        {item.duration} mins
                      </div>
                    </div>
                  </div>
                );
              })}

              {schedule.length === 0 && (
                <div className="p-8 text-center text-gray-500 text-sm pl-0">
                  <Sparkles className="w-8 h-8 mx-auto text-gray-600 mb-2 animate-pulse" />
                  <span>No schedule generated yet. Click "AI Re-Plan Day" to build an optimal timeline!</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* AI Recovery Plan & Risk Column */}
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-2xl space-y-4">
            <h2 className="text-xl font-display font-bold flex items-center space-x-2 text-rose-400">
              <AlertTriangle className="w-5 h-5 text-rose-500" />
              <span>Deadline Risks</span>
            </h2>
            <p className="text-xs text-gray-400 leading-relaxed">
              If a task's estimated workload exceeds the hours left before the deadline, it will trigger an alert.
            </p>

            <div className="space-y-4 pt-2">
              {atRiskTasks.map(task => (
                <div key={task.id} className="p-4 rounded-xl border border-white/5 bg-gray-900/30 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-white truncate max-w-[130px]">{task.title}</span>
                    <span className={`text-[9px] px-2 py-0.5 rounded font-bold ${
                      task.riskLevel === 'high' ? 'bg-red-500/20 text-red-300' : 'bg-amber-500/20 text-amber-300'
                    }`}>
                      {task.riskLevel} risk
                    </span>
                  </div>

                  <div className="text-xs text-gray-400 space-y-1">
                    <div className="flex items-center justify-between">
                      <span>Deadline:</span>
                      <span className="text-white">{new Date(task.deadline).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Est. Workload:</span>
                      <span className="text-white font-semibold">{task.workload} hrs</span>
                    </div>
                  </div>

                  {/* AI Recommendation Box */}
                  <div className="p-3 rounded-lg bg-indigo-500/5 border border-indigo-500/10 space-y-1">
                    <div className="flex items-center space-x-1 text-indigo-400 text-[10px] font-bold uppercase">
                      <Sparkles className="w-3 h-3" />
                      <span>Copilot Mitigation Plan</span>
                    </div>
                    <p className="text-[11px] text-gray-400 leading-relaxed">
                      {task.riskLevel === 'high' 
                        ? `Immediately allocate a 90-minute Pomodoro Block. Push back lower priority Q3 tasks to free up ${task.workload} hours.`
                        : `Schedule a 60-minute buffer block today to begin scoping requirements and avoid a last-minute crunch.`}
                    </p>
                  </div>
                </div>
              ))}

              {atRiskTasks.length === 0 && (
                <div className="text-center py-6 border border-dashed border-white/5 rounded-xl text-xs text-gray-500">
                  All systems green. No tasks currently at risk!
                </div>
              )}
            </div>
          </div>
          
          {/* Proactive Tip */}
          <div className="glass-panel p-5 rounded-2xl bg-gradient-to-br from-indigo-950/20 to-purple-950/20 border-indigo-500/20 space-y-2">
            <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center space-x-1">
              <Bookmark className="w-3.5 h-3.5" />
              <span>Proactive Tip</span>
            </h4>
            <p className="text-[11px] text-gray-400 leading-relaxed">
              Did you know you can talk to the Copilot? Switch to the "Voice Assistant" tab and speak commands like <em>"plan my day"</em> or <em>"add study task due tomorrow"</em> to schedule items autonomously.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
