import { useState } from 'react';
import { Flame, Check, Plus, Trash2, Award, Sparkles, Zap, Calendar, Heart, Shield } from 'lucide-react';
import type { Habit } from '../services/firebase';
import confetti from 'canvas-confetti';

interface HabitsGoalsProps {
  habits: Habit[];
  onAddHabit: (habit: Omit<Habit, 'id'>) => void;
  onDeleteHabit: (id: string) => void;
  onUpdateHabit: (habit: Habit) => void;
}

export default function HabitsGoals({
  habits,
  onAddHabit,
  onDeleteHabit,
  onUpdateHabit
}: HabitsGoalsProps) {
  
  const [habitTitle, setHabitTitle] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitTitle.trim()) return;

    onAddHabit({
      title: habitTitle.trim(),
      streak: 0,
      lastCompleted: null,
      history: []
    });

    setHabitTitle('');
    setShowAdd(false);
  };

  const handleToggleHabit = (habit: Habit) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const isCompletedToday = habit.history.includes(todayStr);

    let updatedHistory = [...habit.history];
    let updatedStreak = habit.streak;

    if (isCompletedToday) {
      // Un-complete habit
      updatedHistory = updatedHistory.filter(date => date !== todayStr);
      updatedStreak = Math.max(0, updatedStreak - 1);
    } else {
      // Complete habit
      updatedHistory.push(todayStr);
      updatedStreak += 1;
      
      // Fun streak milestone sounds/conffetis
      confetti({
        particleCount: 40,
        spread: 40,
        origin: { y: 0.8 },
        colors: ['#f59e0b', '#ef4444', '#f43f5e']
      });
    }

    onUpdateHabit({
      ...habit,
      streak: updatedStreak,
      lastCompleted: isCompletedToday ? (habit.history[habit.history.length - 2] || null) : todayStr,
      history: updatedHistory
    });
  };

  // Get completion status
  const isCompletedToday = (habit: Habit) => {
    const todayStr = new Date().toISOString().split('T')[0];
    return habit.history.includes(todayStr);
  };

  // Calculate overall stats
  const totalStreakDays = habits.reduce((acc, h) => acc + h.streak, 0);
  const longestStreak = habits.length > 0 ? Math.max(...habits.map(h => h.streak), 0) : 0;

  // Generate badges
  const getBadges = () => {
    const badges = [];
    if (longestStreak >= 1) badges.push({ title: 'Ignition', desc: 'Started a streak', icon: Zap, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' });
    if (longestStreak >= 3) badges.push({ title: 'Unstoppable', desc: 'Maintain 3 day streak', icon: Flame, color: 'text-red-400 bg-red-500/10 border-red-500/20' });
    if (totalStreakDays >= 10) badges.push({ title: 'Iron Will', desc: 'Accumulate 10 total logs', icon: Shield, color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' });
    if (habits.length >= 3) badges.push({ title: 'Habit Architect', desc: 'Build 3 target habits', icon: Heart, color: 'text-pink-400 bg-pink-500/10 border-pink-500/20' });
    return badges;
  };

  const badges = getBadges();

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">Habit Tracker & Badges</h1>
          <p className="text-gray-400 text-sm">Lock in daily focus loops to automate progress and earn pilot achievements.</p>
        </div>

        <button
          onClick={() => setShowAdd(!showAdd)}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all duration-200 flex items-center space-x-1.5 hover:shadow-[0_0_15px_rgba(99,102,241,0.3)] self-start md:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Habit</span>
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleSubmit} className="glass-panel p-5 rounded-xl border-indigo-500/20 max-w-md mx-auto flex gap-3 animate-in fade-in slide-in-from-top-3 duration-250">
          <input
            type="text"
            required
            placeholder="e.g. Read for 30 mins"
            value={habitTitle}
            onChange={(e) => setHabitTitle(e.target.value)}
            className="glass-input flex-1"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all cursor-pointer"
          >
            Create
          </button>
        </form>
      )}

      {/* Main split grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Habits Checklist */}
        <div className="lg:col-span-2 space-y-4">
          <div className="glass-panel p-6 rounded-2xl space-y-4">
            <h2 className="text-xl font-display font-bold text-indigo-300 flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-indigo-400" />
              <span>Daily Target Trackers</span>
            </h2>

            <div className="space-y-3">
              {habits.map(habit => {
                const completed = isCompletedToday(habit);
                return (
                  <div
                    key={habit.id}
                    className={`p-4 rounded-xl border flex items-center justify-between transition-all duration-200 ${
                      completed 
                        ? 'bg-emerald-950/15 border-emerald-500/20' 
                        : 'bg-gray-900/40 border-white/5 hover:border-white/10'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <button
                        onClick={() => handleToggleHabit(habit)}
                        className={`p-1.5 rounded-full border transition-all ${
                          completed
                            ? 'bg-emerald-500 border-emerald-400 text-white'
                            : 'bg-transparent border-white/20 text-transparent hover:border-white/40'
                        }`}
                      >
                        <Check className="w-4 h-4 fill-current" />
                      </button>

                      <div className="min-w-0">
                        <span className={`text-sm font-semibold block truncate ${
                          completed ? 'line-through text-gray-500' : 'text-white'
                        }`}>
                          {habit.title}
                        </span>
                        
                        <span className="text-[10px] text-gray-400 flex items-center mt-0.5 space-x-1">
                          <Flame className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                          <span>{habit.streak} day streak</span>
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => onDeleteHabit(habit.id)}
                      className="p-1 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}

              {habits.length === 0 && (
                <div className="p-8 text-center border border-dashed border-white/5 rounded-xl text-xs text-gray-500">
                  No habits defined yet. Click "Add New Habit" to log your routines!
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Badges & Milestones */}
        <div className="space-y-4">
          <div className="glass-panel p-6 rounded-2xl space-y-4">
            <h2 className="text-xl font-display font-bold text-amber-400 flex items-center space-x-2">
              <Award className="w-5 h-5" />
              <span>Pilot Achievements</span>
            </h2>
            <p className="text-xs text-gray-400 leading-normal">
              Earn status badges by keeping streaks and maintaining productivity.
            </p>

            <div className="space-y-3 pt-2">
              {badges.map((badge, idx) => {
                const IconComponent = badge.icon;
                return (
                  <div key={idx} className={`p-3 rounded-xl border flex items-center space-x-3.5 ${badge.color} animate-in zoom-in-95 duration-300`}>
                    <div className="p-2 rounded-lg bg-black/20 shrink-0">
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white leading-tight">{badge.title}</h4>
                      <p className="text-[10px] text-gray-400 mt-0.5">{badge.desc}</p>
                    </div>
                  </div>
                );
              })}

              {badges.length === 0 && (
                <div className="p-8 text-center text-gray-500 text-xs border border-dashed border-white/5 rounded-xl">
                  Achievements will display here once you start completed habits!
                </div>
              )}
            </div>
          </div>
          
          {/* Motivation panel */}
          {habits.length > 0 && (
            <div className="glass-panel p-5 rounded-2xl bg-gradient-to-br from-indigo-950/20 to-pink-950/20 border-pink-500/10 space-y-2">
              <h4 className="text-xs font-bold text-pink-300 uppercase tracking-wider flex items-center space-x-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Habit Insight</span>
              </h4>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                Consistency beats intensity. Starting a habit requires just 2 minutes. Focus on completion, not perfection, to maintain your streaks.
              </p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
