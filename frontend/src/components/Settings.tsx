import { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Key, Calendar, Database, ShieldAlert, Sparkles, Check, RefreshCw } from 'lucide-react';
import { isFirebaseEnabled } from '../services/firebase';

interface SettingsProps {
  onRefreshData: () => void;
}

export default function Settings({ onRefreshData }: SettingsProps) {
  const [geminiKey, setGeminiKey] = useState('');
  const [googleCalToken, setGoogleCalToken] = useState('');
  const [savedGemini, setSavedGemini] = useState(false);
  const [savedCal, setSavedCal] = useState(false);

  useEffect(() => {
    setGeminiKey(localStorage.getItem('dp_gemini_api_key') || '');
    setGoogleCalToken(localStorage.getItem('dp_google_cal_token') || '');
  }, []);

  const saveGeminiKey = () => {
    localStorage.setItem('dp_gemini_api_key', geminiKey.trim());
    setSavedGemini(true);
    setTimeout(() => setSavedGemini(false), 2000);
    onRefreshData();
  };

  const saveCalToken = () => {
    localStorage.setItem('dp_google_cal_token', googleCalToken.trim());
    setSavedCal(true);
    setTimeout(() => setSavedCal(false), 2000);
  };

  const clearAllData = () => {
    if (confirm("Are you sure you want to clear all settings and cached tasks? This cannot be undone.")) {
      localStorage.clear();
      setGeminiKey('');
      setGoogleCalToken('');
      onRefreshData();
      alert("Local data wiped. Reloading...");
      window.location.reload();
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center space-x-3 mb-2">
        <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
          <SettingsIcon className="w-6 h-6 animate-spin-slow" />
        </div>
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">System Settings</h1>
          <p className="text-gray-400 text-sm">Configure your AI co-pilot, databases, and integrations.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Connection Status Card */}
        <div className="glass-panel p-6 rounded-2xl md:col-span-1 space-y-4">
          <h2 className="text-lg font-display font-semibold flex items-center space-x-2 text-indigo-300">
            <RefreshCw className="w-5 h-5" />
            <span>Connection Dashboard</span>
          </h2>
          
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-900/40 border border-white/5">
              <div className="flex items-center space-x-3">
                <Sparkles className={`w-5 h-5 ${geminiKey ? 'text-cyan-400' : 'text-gray-500'}`} />
                <span className="text-sm font-medium">Gemini 2.5 Flash</span>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${geminiKey ? 'bg-cyan-500/10 text-cyan-400' : 'bg-amber-500/10 text-amber-400'}`}>
                {geminiKey ? 'Active' : 'Offline'}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-900/40 border border-white/5">
              <div className="flex items-center space-x-3">
                <Database className={`w-5 h-5 ${isFirebaseEnabled ? 'text-indigo-400' : 'text-emerald-400'}`} />
                <span className="text-sm font-medium">Data Storage</span>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${isFirebaseEnabled ? 'bg-indigo-500/10 text-indigo-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                {isFirebaseEnabled ? 'Firebase Cloud' : 'Local Sandbox'}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-900/40 border border-white/5">
              <div className="flex items-center space-x-3">
                <Calendar className={`w-5 h-5 ${googleCalToken ? 'text-pink-400' : 'text-gray-500'}`} />
                <span className="text-sm font-medium">Google Calendar</span>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${googleCalToken ? 'bg-pink-500/10 text-pink-400' : 'bg-gray-500/10 text-gray-400'}`}>
                {googleCalToken ? 'Synced' : 'Simulator'}
              </span>
            </div>
          </div>
          
          {!geminiKey && (
            <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 flex items-start space-x-2 text-amber-300 text-xs leading-relaxed">
              <ShieldAlert className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
              <span>Without a Gemini API Key, DeadlinePilot AI runs in simulator mode with smart mock outputs.</span>
            </div>
          )}
        </div>

        {/* Inputs panel */}
        <div className="md:col-span-2 space-y-6">
          {/* Gemini Config */}
          <div className="glass-panel p-6 rounded-2xl space-y-4">
            <h3 className="text-lg font-display font-semibold flex items-center space-x-2 text-cyan-300">
              <Key className="w-5 h-5 text-cyan-400" />
              <span>Google AI Studio Key</span>
            </h3>
            <p className="text-gray-400 text-xs leading-relaxed">
              Enter your Gemini API key from Google AI Studio. This enables structured task analysis, schedule planning, and voice commands. Keys are stored locally in your browser.
            </p>
            <div className="flex gap-3">
              <input
                type="password"
                placeholder="AIzaSy..."
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                className="glass-input flex-1 font-mono text-sm tracking-wider"
              />
              <button
                onClick={saveGeminiKey}
                className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-sm transition-all duration-250 flex items-center space-x-1 hover:shadow-[0_0_15px_rgba(6,182,212,0.4)] cursor-pointer"
              >
                {savedGemini ? <Check className="w-4 h-4" /> : 'Save Key'}
              </button>
            </div>
          </div>

          {/* Google Calendar integration */}
          <div className="glass-panel p-6 rounded-2xl space-y-4">
            <h3 className="text-lg font-display font-semibold flex items-center space-x-2 text-pink-300">
              <Calendar className="w-5 h-5 text-pink-400" />
              <span>Google Calendar Integration</span>
            </h3>
            <p className="text-gray-400 text-xs leading-relaxed">
              Connect your tasks to Google Calendar by adding an OAuth2 Access Token. If left blank, schedule tasks will sync locally in a simulated calendar layout.
            </p>
            <div className="flex gap-3">
              <input
                type="password"
                placeholder="ya29.a0AfH6SM..."
                value={googleCalToken}
                onChange={(e) => setGoogleCalToken(e.target.value)}
                className="glass-input flex-1 font-mono text-sm tracking-wider"
              />
              <button
                onClick={saveCalToken}
                className="px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-medium text-sm transition-all duration-250 flex items-center space-x-1 hover:shadow-[0_0_15px_rgba(236,72,153,0.4)] cursor-pointer"
              >
                {savedCal ? <Check className="w-4 h-4" /> : 'Connect'}
              </button>
            </div>
          </div>

          {/* Data Management */}
          <div className="glass-panel p-6 rounded-2xl space-y-4">
            <h3 className="text-lg font-display font-semibold text-red-400 flex items-center space-x-2">
              <ShieldAlert className="w-5 h-5 text-red-500" />
              <span>Danger Zone</span>
            </h3>
            <p className="text-gray-400 text-xs">
              Clear your browser cache, task lists, habits trackers, and stored credentials.
            </p>
            <button
              onClick={clearAllData}
              className="px-5 py-2.5 rounded-xl bg-red-950/40 hover:bg-red-900/30 border border-red-500/30 text-red-400 font-medium text-sm transition-all duration-200 cursor-pointer"
            >
              Wipe Local Database
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
