import { useState, useEffect, useCallback, FormEvent } from 'react';
import {
  GraduationCap, Lock, User, Eye, EyeOff, ArrowRight,
  Calendar, Users, Clock, Zap, BookOpen, BarChart3
} from 'lucide-react';

interface LoginProps {
  onLogin: (role: 'admin' | 'student' | 'faculty', facultyId?: string) => void;
}

/* ── Animated counter hook ─────────────────────────────────────────── */
function useCounter(target: number, duration = 2000, delay = 0) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    timeoutId = setTimeout(() => {
      let start = 0;
      const step = target / (duration / 16);
      intervalId = setInterval(() => {
        start += step;
        if (start >= target) {
          setCount(target);
          if (intervalId) {
            clearInterval(intervalId);
            intervalId = null;
          }
        } else {
          setCount(Math.floor(start));
        }
      }, 16);
    }, delay);

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };
  }, [target, duration, delay]);
  return count;
}

/* ── Main component ────────────────────────────────────────────────── */
export function Login({ onLogin }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [activeFeature, setActiveFeature] = useState(0);

  const schedules = useCounter(1240, 2000, 800);
  const faculty = useCounter(56, 1600, 1000);
  const uptime = useCounter(99, 1400, 1200);

  useEffect(() => { setMounted(true); }, []);

  const handleLogin = useCallback(async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!username || !password) { setError('Please enter both fields to continue'); return; }
    setIsLoading(true);
    setError('');
    await new Promise(r => setTimeout(r, 1400));
    if (username === 'admin' && password === 'admin') {
      onLogin('admin');
    } else if (username === 'student' && password === 'student') {
      onLogin('student');
    } else if (username === 'faculty' && password === 'faculty') {
      // For demo, use first faculty member
      const { getFaculty } = require('../store/db');
      const faculties = getFaculty();
      onLogin('faculty', faculties[0]?.id);
    } else {
      setError('Invalid credentials — try admin/admin, student/student, or faculty/faculty');
      setIsLoading(false);
    }
  }, [username, password, onLogin]);

  /* ── Features shown on left panel ──────────────────────────────── */
  const features = [
    { icon: Calendar, title: 'Smart Scheduling', desc: 'AI‑powered conflict‑free timetable generation in seconds' },
    { icon: Users, title: 'Faculty Management', desc: 'Effortlessly assign and manage faculty across departments' },
    { icon: BarChart3, title: 'Live Analytics', desc: 'Real‑time utilisation reports and room occupancy insights' },
    { icon: Zap, title: 'Instant Updates', desc: 'Push schedule changes instantly to students and staff' },
  ];

  const testimonials = [
    { name: 'Prof Maya Kurulekar', role: 'HOD, Computer Science', text: 'Reduced our scheduling time by 80%. An absolute game‑changer.' },
    { name: 'Prof. Kailash Patil', role: 'Dean of Engineering', text: 'The cleanest admin tool we\'ve ever used. Our faculty loves it.' },
    { name: 'Anita Desai', role: 'Academic Coordinator', text: 'No more conflicts, no more complaints. It just works perfectly.' },
  ];

  // Rotate featured stat (safe: use testimonials.length and guard empty array)
  useEffect(() => {
    if (!testimonials || testimonials.length === 0) return;
    const t = setInterval(() => setActiveFeature((p: number) => (p + 1) % testimonials.length), 4000);
    return () => clearInterval(t);
  }, [testimonials.length]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0f0a1f] relative overflow-hidden select-none">

      {/* ━━━ BACKGROUND EFFECTS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#0a0515] via-[#0f0a1f] to-[#1a0f2e]" />

      {/* Radial gradient overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(139,92,246,0.08)_0%,_transparent_50%)]" />

      {/* Morphing blob */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-to-br from-purple-600/[0.08] via-indigo-600/[0.05] to-violet-500/[0.08] blur-[120px] animate-morph pointer-events-none" />

      {/* Corner glows */}
      <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-violet-600/[0.08] blur-[100px] animate-glow-pulse" />
      <div className="absolute bottom-[-10%] left-[-5%] w-[450px] h-[450px] rounded-full bg-indigo-500/[0.08] blur-[100px] animate-glow-pulse" style={{ animationDelay: '2s' }} />

      {/* ━━━ LEFT PANEL (hidden) — removed to match single-column login design ━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <div className="hidden">

        {/* Top — brand */}
        <div className={`transition-all duration-1000 delay-200 ${mounted ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-8'}`}>
          <div className="flex items-center gap-3.5 mb-16">
            <div className="w-11 h-11 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl flex items-center justify-center shadow-xl shadow-purple-500/20">
              <GraduationCap className="w-6 h-6 text-white" strokeWidth={1.8} />
            </div>
            <div>
              <span className="font-bold text-white text-lg tracking-tight">Timetable Scheduler</span>
              <span className="block text-[11px] text-white/30 font-medium -mt-0.5 tracking-wider uppercase">Enterprise Edition</span>
            </div>
          </div>
        </div>

        {/* Center — hero text & features */}
        <div className="flex-1 flex flex-col justify-center max-w-xl">
          <div className={`transition-all duration-1000 delay-300 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-purple-500/[0.08] border border-purple-500/15 rounded-full mb-6">
              <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50 animate-pulse" />
              <span className="text-xs text-purple-300/80 font-semibold tracking-wide">Trusted by 200+ Colleges</span>
            </div>

            <h1 className="text-4xl xl:text-5xl font-extrabold text-white leading-[1.15] tracking-tight mb-5">
              Scheduling made
              <span className="block bg-gradient-to-r from-violet-400 via-purple-400 to-indigo-400 bg-clip-text text-transparent">
                effortless & smart.
              </span>
            </h1>

            <p className="text-white/35 text-base xl:text-lg leading-relaxed max-w-md mb-10">
              The all‑in‑one platform that transforms how colleges manage timetables, faculty, and resources — powered by intelligent automation.
            </p>
          </div>

          {/* Feature cards */}
          <div className={`grid grid-cols-2 gap-3 mb-10 transition-all duration-1000 delay-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
            {features.map((f, i) => (
              <div
                key={f.title}
                className="group relative bg-white/[0.03] border border-white/[0.06] rounded-2xl p-4 xl:p-5 hover:bg-white/[0.06] hover:border-purple-500/20 transition-all duration-500 cursor-default"
                style={{ animationDelay: `${0.6 + i * 0.1}s` }}
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500/15 to-violet-500/10 flex items-center justify-center mb-3 group-hover:from-purple-500/25 group-hover:to-violet-500/20 transition-all duration-300">
                  <f.icon className="w-[18px] h-[18px] text-purple-400" strokeWidth={1.8} />
                </div>
                <h3 className="text-sm font-semibold text-white/80 mb-1">{f.title}</h3>
                <p className="text-[12px] text-white/30 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>

          {/* Live stats strip */}
          <div className={`flex items-center gap-6 transition-all duration-1000 delay-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center">
                <BookOpen className="w-4 h-4 text-violet-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-white tracking-tight">{schedules.toLocaleString()}+</p>
                <p className="text-[11px] text-white/25">Schedules Created</p>
              </div>
            </div>
            <div className="w-px h-10 bg-white/[0.06]" />
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Users className="w-4 h-4 text-blue-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-white tracking-tight">{faculty}+</p>
                <p className="text-[11px] text-white/25">Active Faculty</p>
              </div>
            </div>
            <div className="w-px h-10 bg-white/[0.06]" />
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <Clock className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-white tracking-tight">{uptime}.9%</p>
                <p className="text-[11px] text-white/25">Uptime SLA</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom — testimonial carousel */}
        <div className={`transition-all duration-1000 delay-[900ms] ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 xl:p-6 max-w-xl">
            <div className="flex items-start gap-4">
              <div className="text-purple-400/40 shrink-0 mt-1">
                <svg className="w-8 h-8" viewBox="0 0 24 24" fill="currentColor"><path d="M4.583 17.321C3.553 16.227 3 15 3 13.011c0-3.5 2.457-6.637 6.03-8.188l.893 1.378c-3.335 1.804-3.987 4.145-4.247 5.621.537-.278 1.24-.375 1.929-.311C9.591 11.69 11 13.202 11 15c0 1.854-1.5 3.355-3.354 3.355-1.094 0-2.144-.507-3.063-1.034zM14.583 17.321C13.553 16.227 13 15 13 13.011c0-3.5 2.457-6.637 6.03-8.188l.893 1.378c-3.335 1.804-3.987 4.145-4.247 5.621.537-.278 1.24-.375 1.929-.311C19.591 11.69 21 13.202 21 15c0 1.854-1.5 3.355-3.354 3.355-1.094 0-2.144-.507-3.063-1.034z" /></svg>
              </div>
              <div className="min-h-[72px]">
                <p className="text-white/50 text-sm leading-relaxed italic mb-3 transition-all duration-500">
                  {testimonials[activeFeature].text}
                </p>
                <div className="flex items-center gap-2">
                  <p className="text-white/70 text-sm font-semibold">{testimonials[activeFeature].name}</p>
                  <span className="text-white/15">·</span>
                  <p className="text-white/30 text-xs">{testimonials[activeFeature].role}</p>
                </div>
              </div>
            </div>
            <div className="flex gap-1.5 mt-4">
              {testimonials.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActiveFeature(i)}
                  className={`h-1 rounded-full transition-all duration-500 ${i === activeFeature ? 'w-6 bg-purple-400/70' : 'w-2 bg-white/10 hover:bg-white/20'}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ━━━ CENTER PANEL — Login form ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <div className="w-full relative z-10 flex items-center justify-center p-4 sm:p-6">

        <div className={`w-full max-w-[640px] transition-all duration-1000 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>

          {/* Brand header with icon */}
          <div className="flex flex-col items-center mb-10">
            <div className="w-24 h-24 bg-gradient-to-br from-violet-500 via-purple-600 to-indigo-600 rounded-[28px] flex items-center justify-center shadow-2xl shadow-purple-500/30 mb-6 animate-float">
              <GraduationCap className="w-12 h-12 text-white" strokeWidth={2} />
            </div>
            <h1 className="text-5xl font-bold text-white tracking-tight mb-2">Timetable Scheduler</h1>
            <p className="text-white/40 text-base">Sign in to your admin dashboard</p>
          </div>

          {/* Card glow */}
          <div className="absolute -inset-4 bg-gradient-to-br from-purple-500/[0.08] via-transparent to-indigo-500/[0.08] rounded-[40px] blur-2xl opacity-60 pointer-events-none" />

          {/* Glass card */}
          <div className="relative backdrop-blur-xl bg-white/[0.02] border border-white/[0.08] rounded-[32px] shadow-2xl shadow-black/30 overflow-hidden">

            <div className="p-8 sm:p-10">

              <form onSubmit={handleLogin} className="space-y-6">

                {/* Username */}
                <div className="animate-slide-up-delayed">
                  <label className="block text-[13px] font-medium text-white/50 uppercase tracking-wider mb-3">
                    Username
                  </label>
                  <div className={`relative rounded-2xl transition-all duration-300 ${focusedField === 'username' ? 'ring-2 ring-purple-500/40 shadow-lg shadow-purple-500/10' : ''}`}>
                    <div className={`absolute left-5 top-1/2 -translate-y-1/2 transition-colors duration-300 ${focusedField === 'username' ? 'text-purple-400' : 'text-white/30'}`}>
                      <User className="w-5 h-5" strokeWidth={2} />
                    </div>
                    <input
                      type="text"
                      placeholder="Enter your username"
                      value={username}
                      onChange={e => { setUsername(e.target.value); setError(''); }}
                      onFocus={() => setFocusedField('username')}
                      onBlur={() => setFocusedField(null)}
                      className="w-full pl-14 pr-5 py-4 bg-white/[0.03] border border-white/[0.1] rounded-2xl text-white placeholder-white/30 focus:outline-none focus:bg-white/[0.05] focus:border-purple-500/30 transition-all duration-300 text-base"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="animate-slide-up-delayed-2">
                  <label className="block text-[13px] font-medium text-white/50 uppercase tracking-wider mb-3">
                    Password
                  </label>
                  <div className={`relative rounded-2xl transition-all duration-300 ${focusedField === 'password' ? 'ring-2 ring-purple-500/40 shadow-lg shadow-purple-500/10' : ''}`}>
                    <div className={`absolute left-5 top-1/2 -translate-y-1/2 transition-colors duration-300 ${focusedField === 'password' ? 'text-purple-400' : 'text-white/30'}`}>
                      <Lock className="w-5 h-5" strokeWidth={2} />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      value={password}
                      onChange={e => { setPassword(e.target.value); setError(''); }}
                      onFocus={() => setFocusedField('password')}
                      onBlur={() => setFocusedField(null)}
                      className="w-full pl-14 pr-14 py-4 bg-white/[0.03] border border-white/[0.1] rounded-2xl text-white placeholder-white/30 focus:outline-none focus:bg-white/[0.05] focus:border-purple-500/30 transition-all duration-300 text-base"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-all duration-200 p-2 rounded-lg hover:bg-white/[0.05]"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Options row */}
                <div className="flex items-center justify-between pt-1 animate-slide-up-delayed-3">
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <div className="relative">
                      <input type="checkbox" className="peer sr-only" />
                      <div className="w-5 h-5 rounded-md border-2 border-white/20 bg-white/[0.03] peer-checked:bg-purple-500 peer-checked:border-purple-500 transition-all duration-200 group-hover:border-white/30" />
                      <svg className="absolute inset-0 w-5 h-5 text-white opacity-0 peer-checked:opacity-100 transition-opacity p-[3px]" viewBox="0 0 12 12" fill="none">
                        <path d="M2 6L5 9L10 3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <span className="text-[15px] text-white/40 group-hover:text-white/60 transition-colors">Remember me</span>
                  </label>
                  <button type="button" className="text-[15px] text-purple-400/60 hover:text-purple-400 transition-colors duration-200">
                    Forgot password?
                  </button>
                </div>

                {/* Error */}
                {error && (
                  <div className="bg-red-500/[0.08] border border-red-400/20 text-red-300/90 text-sm px-5 py-4 rounded-2xl flex items-center gap-3 animate-slide-up">
                    <div className="w-9 h-9 rounded-xl bg-red-500/15 flex items-center justify-center shrink-0">
                      <svg className="w-5 h-5 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="15" y1="9" x2="9" y2="15" />
                        <line x1="9" y1="9" x2="15" y2="15" />
                      </svg>
                    </div>
                    <span className="text-[14px]">{error}</span>
                  </div>
                )}

                {/* Submit button */}
                <div className="pt-2 animate-slide-up-delayed-4">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="relative w-full py-5 bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 hover:from-violet-500 hover:via-purple-500 hover:to-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-2xl shadow-2xl shadow-purple-900/40 hover:shadow-purple-600/30 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] group overflow-hidden text-lg"
                  >
                    {/* Shimmer */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.1] to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-[1200ms]" />
                    <span className="relative flex items-center justify-center gap-3">
                      {isLoading ? (
                        <>
                          <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          <span>Authenticating…</span>
                        </>
                      ) : (
                        <>
                          <span>Sign In to Dashboard</span>
                          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
                        </>
                      )}
                    </span>
                  </button>
                </div>
              </form>

              {/* Divider */}
              <div className="flex items-center gap-4 my-8 animate-slide-up-delayed-5">
                <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
                <span className="text-[11px] text-white/20 uppercase tracking-[0.15em] font-semibold">Quick Access</span>
                <div className="flex-1 h-px bg-gradient-to-l from-transparent via-white/[0.08] to-transparent" />
              </div>

              {/* Quick login buttons */}
              <div className="grid grid-cols-3 gap-3 animate-slide-up-delayed-5">
                <button
                  type="button"
                  onClick={() => { setUsername('admin'); setPassword('admin'); setError(''); }}
                  className="group/demo bg-white/[0.025] border border-white/[0.06] rounded-xl p-4 hover:bg-purple-500/[0.04] hover:border-purple-500/15 transition-all duration-300 cursor-pointer"
                >
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/15 to-indigo-500/10 flex items-center justify-center">
                      <User className="w-5 h-5 text-purple-400/70" />
                    </div>
                    <div className="text-center">
                      <p className="text-[13px] text-white/50 font-medium group-hover/demo:text-white/70 transition-colors">Admin</p>
                      <code className="text-[11px] text-purple-300/40 font-mono">admin/admin</code>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => { setUsername('faculty'); setPassword('faculty'); setError(''); }}
                  className="group/demo bg-white/[0.025] border border-white/[0.06] rounded-xl p-4 hover:bg-emerald-500/[0.04] hover:border-emerald-500/15 transition-all duration-300 cursor-pointer"
                >
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 flex items-center justify-center">
                      <Users className="w-5 h-5 text-emerald-400/70" />
                    </div>
                    <div className="text-center">
                      <p className="text-[13px] text-white/50 font-medium group-hover/demo:text-white/70 transition-colors">Faculty</p>
                      <code className="text-[11px] text-emerald-300/40 font-mono">faculty/faculty</code>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => { setUsername('student'); setPassword('student'); setError(''); }}
                  className="group/demo bg-white/[0.025] border border-white/[0.06] rounded-xl p-4 hover:bg-blue-500/[0.04] hover:border-blue-500/15 transition-all duration-300 cursor-pointer"
                >
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500/15 to-cyan-500/10 flex items-center justify-center">
                      <GraduationCap className="w-5 h-5 text-blue-400/70" />
                    </div>
                    <div className="text-center">
                      <p className="text-[13px] text-white/50 font-medium group-hover/demo:text-white/70 transition-colors">Student</p>
                      <code className="text-[11px] text-blue-300/40 font-mono">student/student</code>
                    </div>
                  </div>
                </button>
              </div>

              {/* Demo credentials — removed, keeping it minimal */}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
