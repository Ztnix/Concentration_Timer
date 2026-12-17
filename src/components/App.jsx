import { useCallback, useEffect, useRef, useState } from "react";
import BreakContainer from "./BreakContainer";
import DailyGoalContainer from "./DailyGoalContainer";
import SetupContainer, {
  calculateEndTimePlan,
  getBreakBreakdown,
  getBreakDurationMinutes,
} from "./SetupContainer";
import WorkContainer from "./WorkContainer";

const STORAGE_KEY = "concentration_timer_state_v1";

const getLocalDateKey = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const getDefaultEndTime = (nowMs = Date.now()) => {
  const target = new Date(nowMs + 60 * 60 * 1000);
  const hh = String(target.getHours()).padStart(2, "0");
  const mm = String(target.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
};

const sanitizeTimeInput = (raw, fallback) => {
  return typeof raw === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(raw)
    ? raw
    : fallback;
};

const parsePositiveInt = (raw, fallback = 1) => {
  const parsed = parseInt(raw, 10);
  return Number.isNaN(parsed) || parsed < 1 ? fallback : parsed;
};

const sanitizeDigitInput = (raw, fallback) => {
  const str = typeof raw === "string" ? raw : String(raw ?? "");
  return /^\d{1,4}$/.test(str) && parseInt(str, 10) >= 1 ? str : fallback;
};

const getSessionDurationMinutes = (
  sessionNumber,
  totalMinutes,
  sessionLengthMinutes,
  sessionsToHave,
  skipBreaks,
) => {
  if (skipBreaks) return totalMinutes;
  if (sessionNumber < sessionsToHave) return sessionLengthMinutes;
  return Math.max(
    1,
    totalMinutes - (sessionsToHave - 1) * sessionLengthMinutes,
  );
};

const getFutureRemainingMs = ({
  activeMode,
  currentSession,
  currentBreak,
  sessionsToHave,
  totalBreaksToHave,
  totalMinutes,
  sessionLengthMinutes,
  breakLengthMinutes,
  enableLongBreaks,
  longBreakLengthMinutes,
  shortBreaksBeforeLong,
  skipBreaks,
}) => {
  let futureMinutes = 0;

  if (activeMode === "work") {
    for (let s = currentSession + 1; s <= sessionsToHave; s++) {
      futureMinutes += getSessionDurationMinutes(
        s,
        totalMinutes,
        sessionLengthMinutes,
        sessionsToHave,
        skipBreaks,
      );
    }
    if (!skipBreaks) {
      for (let b = currentSession; b <= totalBreaksToHave; b++) {
        futureMinutes += getBreakDurationMinutes(
          b,
          breakLengthMinutes,
          enableLongBreaks,
          longBreakLengthMinutes,
          shortBreaksBeforeLong,
        );
      }
    }
  } else if (activeMode === "break") {
    for (let s = currentSession; s <= sessionsToHave; s++) {
      futureMinutes += getSessionDurationMinutes(
        s,
        totalMinutes,
        sessionLengthMinutes,
        sessionsToHave,
        skipBreaks,
      );
    }
    if (!skipBreaks) {
      for (let b = currentBreak + 1; b <= totalBreaksToHave; b++) {
        futureMinutes += getBreakDurationMinutes(
          b,
          breakLengthMinutes,
          enableLongBreaks,
          longBreakLengthMinutes,
          shortBreaksBeforeLong,
        );
      }
    }
  }

  return futureMinutes * 60 * 1000;
};

const formatPausedDuration = (ms) => {
  const totalSec = Math.floor(ms / 1000);
  if (totalSec < 1) return "None";
  if (totalSec < 60) return `${totalSec}s`;
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
};

const loadSavedState = () => {
  const today = getLocalDateKey();
  const loadedAt = Date.now();
  const defaultEndTime = getDefaultEndTime(loadedAt);
  const defaults = {
    dateKey: today,
    loadedAt,
    inputMode: "minutes",
    endTimeInput: defaultEndTime,
    timeGoalInput: "30",
    dailyGoalInput: "60",
    sessionLengthInput: "25",
    breakLengthInput: "5",
    enableLongBreaks: false,
    longBreakLengthInput: "15",
    shortBreaksBeforeLongInput: "3",
    skipBreaks: false,
    showFinishDetails: false,
    elapsedSecondsDailyGoal: 0,
    mode: "setup",
    sessionsCounter: 1,
    breakCounter: 1,
    totalPausedMs: 0,
    estimatedEndMs: null,
    isTimerPaused: false,
    initialRemainingMs: null,
    startPaused: false,
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== "object") return defaults;

    const inputMode = saved.inputMode === "endTime" ? "endTime" : "minutes";
    const endTimeInput = sanitizeTimeInput(saved.endTimeInput, defaultEndTime);
    const timeGoalInput = sanitizeDigitInput(saved.timeGoalInput, "30");
    const dailyGoalInput = sanitizeDigitInput(saved.dailyGoalInput, "60");
    const sessionLengthInput = sanitizeDigitInput(
      saved.sessionLengthInput,
      "25",
    );
    const breakLengthInput = sanitizeDigitInput(saved.breakLengthInput, "5");
    const enableLongBreaks = Boolean(saved.enableLongBreaks);
    const longBreakLengthInput = sanitizeDigitInput(
      saved.longBreakLengthInput,
      "15",
    );
    const shortBreaksBeforeLongInput = sanitizeDigitInput(
      saved.shortBreaksBeforeLongInput,
      "3",
    );
    const skipBreaks = Boolean(saved.skipBreaks);
    const showFinishDetails = Boolean(saved.showFinishDetails);

    // New day: keep user settings, reset daily progress and any active session
    if (saved.dateKey !== today) {
      return {
        ...defaults,
        inputMode,
        endTimeInput,
        timeGoalInput,
        dailyGoalInput,
        sessionLengthInput,
        breakLengthInput,
        enableLongBreaks,
        longBreakLengthInput,
        shortBreaksBeforeLongInput,
        skipBreaks,
        showFinishDetails,
      };
    }

    const elapsedSecondsDailyGoal =
      typeof saved.elapsedSecondsDailyGoal === "number" &&
      Number.isFinite(saved.elapsedSecondsDailyGoal) &&
      saved.elapsedSecondsDailyGoal >= 0
        ? Math.floor(saved.elapsedSecondsDailyGoal)
        : 0;

    const totalMinutes = parsePositiveInt(timeGoalInput, 1);
    const sessionLengthMinutes = parsePositiveInt(sessionLengthInput, 1);
    const breakLengthMinutes = parsePositiveInt(breakLengthInput, 1);
    const longBreakLengthMinutes = parsePositiveInt(longBreakLengthInput, 15);
    const shortBreaksBeforeLong = Math.min(
      99,
      parsePositiveInt(shortBreaksBeforeLongInput, 3),
    );
    const sessionsToHave = skipBreaks
      ? 1
      : Math.ceil(totalMinutes / sessionLengthMinutes);
    const totalBreaksToHave = skipBreaks ? 0 : Math.max(0, sessionsToHave - 1);

    const hasActiveSession =
      (saved.mode === "work" || saved.mode === "break") &&
      typeof saved.remainingMs === "number" &&
      Number.isFinite(saved.remainingMs) &&
      saved.remainingMs > 0;

    if (!hasActiveSession) {
      return {
        ...defaults,
        inputMode,
        endTimeInput,
        timeGoalInput,
        dailyGoalInput,
        sessionLengthInput,
        breakLengthInput,
        enableLongBreaks,
        longBreakLengthInput,
        shortBreaksBeforeLongInput,
        skipBreaks,
        showFinishDetails,
        elapsedSecondsDailyGoal,
      };
    }

    const sessionsCounter = Math.min(
      sessionsToHave,
      Math.max(1, parsePositiveInt(saved.sessionsCounter, 1)),
    );
    const breakCounter = Math.min(
      Math.max(1, totalBreaksToHave),
      Math.max(1, parsePositiveInt(saved.breakCounter, 1)),
    );
    const totalPausedMs =
      typeof saved.totalPausedMs === "number" &&
      Number.isFinite(saved.totalPausedMs) &&
      saved.totalPausedMs >= 0
        ? saved.totalPausedMs
        : 0;

    const activeBlockMinutes =
      saved.mode === "work"
        ? getSessionDurationMinutes(
            sessionsCounter,
            totalMinutes,
            sessionLengthMinutes,
            sessionsToHave,
            skipBreaks,
          )
        : getBreakDurationMinutes(
            breakCounter,
            breakLengthMinutes,
            enableLongBreaks,
            longBreakLengthMinutes,
            shortBreaksBeforeLong,
          );

    const restoredRemainingMs = Math.min(
      activeBlockMinutes * 60 * 1000,
      Math.max(1000, saved.remainingMs),
    );

    const futureMs = getFutureRemainingMs({
      activeMode: saved.mode,
      currentSession: sessionsCounter,
      currentBreak: breakCounter,
      sessionsToHave,
      totalBreaksToHave,
      totalMinutes,
      sessionLengthMinutes,
      breakLengthMinutes,
      enableLongBreaks,
      longBreakLengthMinutes,
      shortBreaksBeforeLong,
      skipBreaks,
    });

    return {
      ...defaults,
      inputMode,
      endTimeInput,
      timeGoalInput,
      dailyGoalInput,
      sessionLengthInput,
      breakLengthInput,
      enableLongBreaks,
      longBreakLengthInput,
      shortBreaksBeforeLongInput,
      skipBreaks,
      showFinishDetails,
      elapsedSecondsDailyGoal,
      mode: saved.mode,
      sessionsCounter,
      breakCounter,
      totalPausedMs,
      estimatedEndMs: loadedAt + restoredRemainingMs + futureMs,
      isTimerPaused: true,
      initialRemainingMs: restoredRemainingMs,
      startPaused: true,
    };
  } catch {
    return defaults;
  }
};

function App() {
  const [initial] = useState(loadSavedState);

  const [activeDateKey, setActiveDateKey] = useState(initial.dateKey);
  const [inputMode, setInputMode] = useState(initial.inputMode);
  const [endTimeInput, setEndTimeInput] = useState(initial.endTimeInput);
  const [timeGoalInput, setTimeGoalInput] = useState(initial.timeGoalInput);
  const [dailyGoalInput, setDailyGoalInput] = useState(initial.dailyGoalInput);
  const [sessionLengthInput, setSessionLengthInput] = useState(
    initial.sessionLengthInput,
  );
  const [breakLengthInput, setBreakLengthInput] = useState(
    initial.breakLengthInput,
  );
  const [enableLongBreaks, setEnableLongBreaks] = useState(
    initial.enableLongBreaks,
  );
  const [longBreakLengthInput, setLongBreakLengthInput] = useState(
    initial.longBreakLengthInput,
  );
  const [shortBreaksBeforeLongInput, setShortBreaksBeforeLongInput] = useState(
    initial.shortBreaksBeforeLongInput,
  );
  const [skipBreaks, setSkipBreaks] = useState(initial.skipBreaks);

  const [mode, setMode] = useState(initial.mode);
  const [elapsedSecondsDailyGoal, setElapsedSecondsDailyGoal] = useState(
    initial.elapsedSecondsDailyGoal,
  );
  const [sessionsCounter, setSessionsCounter] = useState(
    initial.sessionsCounter,
  );
  const [breakCounter, setBreakCounter] = useState(initial.breakCounter);

  const [estimatedEndMs, setEstimatedEndMs] = useState(initial.estimatedEndMs);
  const [totalPausedMs, setTotalPausedMs] = useState(initial.totalPausedMs);
  const [isTimerPaused, setIsTimerPaused] = useState(initial.isTimerPaused);
  const [showFinishDetails, setShowFinishDetails] = useState(
    initial.showFinishDetails,
  );
  const [initialRemainingMs, setInitialRemainingMs] = useState(
    initial.initialRemainingMs,
  );
  const [startPaused, setStartPaused] = useState(initial.startPaused);

  const audioCtxRef = useRef(null);
  const pauseStartRef = useRef(initial.isTimerPaused ? initial.loadedAt : null);
  const currentRemainingMsRef = useRef(initial.initialRemainingMs);
  const latestSnapshotRef = useRef(null);

  const totalMinutes = parsePositiveInt(timeGoalInput, 1);
  const dailyGoalMinutes = parsePositiveInt(dailyGoalInput, 1);
  const sessionLengthMinutes = parsePositiveInt(sessionLengthInput, 1);
  const breakLengthMinutes = parsePositiveInt(breakLengthInput, 1);
  const longBreakLengthMinutes = parsePositiveInt(longBreakLengthInput, 15);
  const shortBreaksBeforeLong = Math.min(
    99,
    parsePositiveInt(shortBreaksBeforeLongInput, 3),
  );

  const sessionsToHave = skipBreaks
    ? 1
    : Math.ceil(totalMinutes / sessionLengthMinutes);
  const totalBreaksToHave = skipBreaks ? 0 : Math.max(0, sessionsToHave - 1);
  const {
    shortBreaks: totalShortBreaks,
    longBreaks: totalLongBreaks,
    totalBreakMinutes,
  } = getBreakBreakdown(
    totalBreaksToHave,
    breakLengthMinutes,
    enableLongBreaks,
    longBreakLengthMinutes,
    shortBreaksBeforeLong,
  );
  const totalWallClockMinutes = totalMinutes + totalBreakMinutes;

  const persistNow = useCallback(() => {
    try {
      const snap = latestSnapshotRef.current;
      if (!snap) return;
      const payload = {
        ...snap,
        remainingMs:
          snap.mode === "setup" ? null : currentRemainingMsRef.current,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, []);

  useEffect(() => {
    latestSnapshotRef.current = {
      dateKey: activeDateKey,
      inputMode,
      endTimeInput,
      timeGoalInput,
      dailyGoalInput,
      sessionLengthInput,
      breakLengthInput,
      enableLongBreaks,
      longBreakLengthInput,
      shortBreaksBeforeLongInput,
      skipBreaks,
      showFinishDetails,
      elapsedSecondsDailyGoal,
      mode,
      sessionsCounter,
      breakCounter,
      totalPausedMs,
    };
    persistNow();
  }, [
    persistNow,
    activeDateKey,
    inputMode,
    endTimeInput,
    timeGoalInput,
    dailyGoalInput,
    sessionLengthInput,
    breakLengthInput,
    enableLongBreaks,
    longBreakLengthInput,
    shortBreaksBeforeLongInput,
    skipBreaks,
    showFinishDetails,
    elapsedSecondsDailyGoal,
    mode,
    sessionsCounter,
    breakCounter,
    totalPausedMs,
    isTimerPaused,
  ]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        persistNow();
      }
    };
    window.addEventListener("pagehide", persistNow);
    window.addEventListener("beforeunload", persistNow);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", persistNow);
      window.removeEventListener("beforeunload", persistNow);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [persistNow]);

  const unlockAudio = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === "suspended") {
        audioCtxRef.current.resume();
      }
    } catch {
      // Ignore if audio is unavailable in this browser environment
    }
  }, []);

  const playChime = useCallback(async (kind) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        await ctx.resume();
      }

      const notes =
        kind === "complete"
          ? [523.25, 659.25, 783.99, 1046.5] // C5 -> E5 -> G5 -> C6 (all done)
          : kind === "break"
            ? [587.33, 783.99] // D5 -> G5 (time for a break)
            : [659.25, 880.0]; // E5 -> A5 (back to focus)

      const startAt = ctx.currentTime + 0.03;
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = startAt + idx * 0.18;

        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.42, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(t);
        osc.stop(t + 0.7);
      });
    } catch {
      // Ignore audio playback failures
    }
  }, []);

  const handleTimerChange = (op) => {
    const next =
      op === "plus"
        ? Math.min(1440, totalMinutes + 1)
        : Math.max(1, totalMinutes - 1);
    setTimeGoalInput(String(next));
  };

  const handleInputModeChange = (nextMode) => {
    if (nextMode === "endTime" && !endTimeInput) {
      setEndTimeInput(getDefaultEndTime());
    }
    setInputMode(nextMode);
  };

  const handleApplyPomodoroPreset = () => {
    setSessionLengthInput("25");
    setBreakLengthInput("5");
    setEnableLongBreaks(true);
    setLongBreakLengthInput("15");
    setShortBreaksBeforeLongInput("3");
    setSkipBreaks(false);
  };

  const handleInputSubmit = (e) => {
    const { name, value } = e.target;
    if (!/^\d{0,4}$/.test(value)) return;

    if (name === "breakLengthInput") {
      setBreakLengthInput(value);
    } else if (name === "sessionLengthInput") {
      setSessionLengthInput(value);
    } else if (name === "longBreakLengthInput") {
      setLongBreakLengthInput(value);
    } else if (name === "shortBreaksBeforeLongInput") {
      setShortBreaksBeforeLongInput(value);
    } else if (name === "dailyGoalMinutes") {
      setDailyGoalInput(value);
    } else if (name === "timeGoalInput") {
      setTimeGoalInput(value);
    }
  };

  const handleInputBlur = (e) => {
    const { name, value } = e.target;
    const clamped = String(Math.min(1440, parsePositiveInt(value, 1)));

    if (name === "breakLengthInput") {
      setBreakLengthInput(clamped);
    } else if (name === "sessionLengthInput") {
      setSessionLengthInput(clamped);
    } else if (name === "longBreakLengthInput") {
      setLongBreakLengthInput(clamped);
    } else if (name === "shortBreaksBeforeLongInput") {
      setShortBreaksBeforeLongInput(
        String(Math.min(99, parsePositiveInt(value, 1))),
      );
    } else if (name === "dailyGoalMinutes") {
      setDailyGoalInput(clamped);
    } else if (name === "timeGoalInput") {
      setTimeGoalInput(clamped);
    }
  };

  const handleStartSession = () => {
    const now = Date.now();
    let startTotalMinutes = totalMinutes;

    if (inputMode === "endTime") {
      const plan = calculateEndTimePlan(
        endTimeInput,
        sessionLengthMinutes,
        breakLengthMinutes,
        skipBreaks,
        enableLongBreaks,
        longBreakLengthMinutes,
        shortBreaksBeforeLong,
        now,
      );
      if (!plan || plan.totalFocusMinutes < 1) return;
      startTotalMinutes = plan.totalFocusMinutes;
    }

    const today = getLocalDateKey();
    if (activeDateKey !== today) {
      setActiveDateKey(today);
      setElapsedSecondsDailyGoal(0);
    }

    const startSessionsToHave = skipBreaks
      ? 1
      : Math.ceil(startTotalMinutes / sessionLengthMinutes);
    const startBreaksToHave = skipBreaks
      ? 0
      : Math.max(0, startSessionsToHave - 1);
    const startBreakBreakdown = getBreakBreakdown(
      startBreaksToHave,
      breakLengthMinutes,
      enableLongBreaks,
      longBreakLengthMinutes,
      shortBreaksBeforeLong,
    );
    const startWallClockMinutes =
      startTotalMinutes + startBreakBreakdown.totalBreakMinutes;

    const firstWorkMs =
      getSessionDurationMinutes(
        1,
        startTotalMinutes,
        sessionLengthMinutes,
        startSessionsToHave,
        skipBreaks,
      ) *
      60 *
      1000;

    setTimeGoalInput(String(startTotalMinutes));
    setSessionLengthInput(String(sessionLengthMinutes));
    setBreakLengthInput(String(breakLengthMinutes));
    setLongBreakLengthInput(String(longBreakLengthMinutes));
    setShortBreaksBeforeLongInput(String(shortBreaksBeforeLong));
    setDailyGoalInput(String(dailyGoalMinutes));
    setSessionsCounter(1);
    setBreakCounter(1);
    pauseStartRef.current = null;
    currentRemainingMsRef.current = firstWorkMs;
    setInitialRemainingMs(null);
    setStartPaused(false);
    setTotalPausedMs(0);
    setIsTimerPaused(false);
    setEstimatedEndMs(now + startWallClockMinutes * 60 * 1000);
    unlockAudio();
    setMode("work");
  };

  const handleCancelSession = useCallback(() => {
    pauseStartRef.current = null;
    currentRemainingMsRef.current = null;
    setInitialRemainingMs(null);
    setStartPaused(false);
    setIsTimerPaused(false);
    setTotalPausedMs(0);
    setEstimatedEndMs(null);
    setMode("setup");
    setSessionsCounter(1);
    setBreakCounter(1);
  }, []);

  const handleWorkSecondsElapsed = useCallback((deltaSeconds) => {
    setElapsedSecondsDailyGoal((prev) => prev + deltaSeconds);
  }, []);

  const handleRemainingChange = useCallback((nextRemainingMs) => {
    currentRemainingMsRef.current = nextRemainingMs;
  }, []);

  const handleTimerPause = useCallback(() => {
    pauseStartRef.current = Date.now();
    setIsTimerPaused(true);
  }, []);

  const handleTimerResume = useCallback(
    (remainingMs) => {
      const now = Date.now();
      unlockAudio();
      currentRemainingMsRef.current = remainingMs;
      if (pauseStartRef.current !== null) {
        const pausedDelta = Math.max(0, now - pauseStartRef.current);
        setTotalPausedMs((prev) => prev + pausedDelta);
        pauseStartRef.current = null;
      }
      setIsTimerPaused(false);

      const futureMs = getFutureRemainingMs({
        activeMode: mode,
        currentSession: sessionsCounter,
        currentBreak: breakCounter,
        sessionsToHave,
        totalBreaksToHave,
        totalMinutes,
        sessionLengthMinutes,
        breakLengthMinutes,
        enableLongBreaks,
        longBreakLengthMinutes,
        shortBreaksBeforeLong,
        skipBreaks,
      });
      setEstimatedEndMs(now + remainingMs + futureMs);
    },
    [
      unlockAudio,
      mode,
      sessionsCounter,
      breakCounter,
      sessionsToHave,
      totalBreaksToHave,
      totalMinutes,
      sessionLengthMinutes,
      breakLengthMinutes,
      enableLongBreaks,
      longBreakLengthMinutes,
      shortBreaksBeforeLong,
      skipBreaks,
    ],
  );

  const handleTimerComplete = useCallback(() => {
    const now = Date.now();
    pauseStartRef.current = null;
    setInitialRemainingMs(null);
    setStartPaused(false);
    setIsTimerPaused(false);

    if (mode === "work") {
      if (sessionsCounter >= sessionsToHave) {
        playChime("complete");
        currentRemainingMsRef.current = null;
        setMode("setup");
        setSessionsCounter(1);
        setBreakCounter(1);
        setTotalPausedMs(0);
        setEstimatedEndMs(null);
      } else {
        const nextSession = sessionsCounter + 1;
        const nextBreakMs =
          getBreakDurationMinutes(
            breakCounter,
            breakLengthMinutes,
            enableLongBreaks,
            longBreakLengthMinutes,
            shortBreaksBeforeLong,
          ) *
          60 *
          1000;
        const futureMs = getFutureRemainingMs({
          activeMode: "break",
          currentSession: nextSession,
          currentBreak: breakCounter,
          sessionsToHave,
          totalBreaksToHave,
          totalMinutes,
          sessionLengthMinutes,
          breakLengthMinutes,
          enableLongBreaks,
          longBreakLengthMinutes,
          shortBreaksBeforeLong,
          skipBreaks,
        });
        playChime("break");
        currentRemainingMsRef.current = nextBreakMs;
        setSessionsCounter(nextSession);
        setEstimatedEndMs(now + nextBreakMs + futureMs);
        setMode("break");
      }
    } else if (mode === "break") {
      const nextBreak = breakCounter + 1;
      const nextWorkMs =
        getSessionDurationMinutes(
          sessionsCounter,
          totalMinutes,
          sessionLengthMinutes,
          sessionsToHave,
          skipBreaks,
        ) *
        60 *
        1000;
      const futureMs = getFutureRemainingMs({
        activeMode: "work",
        currentSession: sessionsCounter,
        currentBreak: nextBreak,
        sessionsToHave,
        totalBreaksToHave,
        totalMinutes,
        sessionLengthMinutes,
        breakLengthMinutes,
        enableLongBreaks,
        longBreakLengthMinutes,
        shortBreaksBeforeLong,
        skipBreaks,
      });
      playChime("work");
      currentRemainingMsRef.current = nextWorkMs;
      setBreakCounter(nextBreak);
      setEstimatedEndMs(now + nextWorkMs + futureMs);
      setMode("work");
    }
  }, [
    mode,
    sessionsCounter,
    breakCounter,
    sessionsToHave,
    totalBreaksToHave,
    totalMinutes,
    sessionLengthMinutes,
    breakLengthMinutes,
    enableLongBreaks,
    longBreakLengthMinutes,
    shortBreaksBeforeLong,
    skipBreaks,
    playChime,
  ]);

  const handleSkipBreak = () => {
    const now = Date.now();
    if (pauseStartRef.current !== null) {
      const pausedDelta = Math.max(0, now - pauseStartRef.current);
      setTotalPausedMs((prev) => prev + pausedDelta);
      pauseStartRef.current = null;
    }
    setInitialRemainingMs(null);
    setStartPaused(false);
    setIsTimerPaused(false);

    const nextBreak = breakCounter + 1;
    const nextWorkMs =
      getSessionDurationMinutes(
        sessionsCounter,
        totalMinutes,
        sessionLengthMinutes,
        sessionsToHave,
        skipBreaks,
      ) *
      60 *
      1000;
    const futureMs = getFutureRemainingMs({
      activeMode: "work",
      currentSession: sessionsCounter,
      currentBreak: nextBreak,
      sessionsToHave,
      totalBreaksToHave,
      totalMinutes,
      sessionLengthMinutes,
      breakLengthMinutes,
      enableLongBreaks,
      longBreakLengthMinutes,
      shortBreaksBeforeLong,
      skipBreaks,
    });

    unlockAudio();
    currentRemainingMsRef.current = nextWorkMs;
    setBreakCounter(nextBreak);
    setEstimatedEndMs(now + nextWorkMs + futureMs);
    setMode("work");
  };

  const currentWorkMinutes = getSessionDurationMinutes(
    sessionsCounter,
    totalMinutes,
    sessionLengthMinutes,
    sessionsToHave,
    skipBreaks,
  );

  const currentBreakMinutes = getBreakDurationMinutes(
    breakCounter,
    breakLengthMinutes,
    enableLongBreaks,
    longBreakLengthMinutes,
    shortBreaksBeforeLong,
  );

  const estimatedEndText = estimatedEndMs
    ? new Date(estimatedEndMs).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

  const pausedSummary = formatPausedDuration(totalPausedMs);

  return (
    <div className="mainContainer">
      {mode === "setup" ? (
        <SetupContainer
          timeGoalInput={timeGoalInput}
          onMinuteChange={handleTimerChange}
          inputMode={inputMode}
          onInputModeChange={handleInputModeChange}
          endTimeInput={endTimeInput}
          onEndTimeChange={setEndTimeInput}
          onStart={handleStartSession}
          totalBreaksToHave={totalBreaksToHave}
          totalShortBreaks={totalShortBreaks}
          totalLongBreaks={totalLongBreaks}
          totalWallClockMinutes={totalWallClockMinutes}
          skipBreaks={skipBreaks}
          onToggleSkipBreaks={() => setSkipBreaks((prev) => !prev)}
          enableLongBreaks={enableLongBreaks}
          onToggleLongBreaks={() => setEnableLongBreaks((prev) => !prev)}
          onApplyPomodoroPreset={handleApplyPomodoroPreset}
          handleInputSubmit={handleInputSubmit}
          handleInputBlur={handleInputBlur}
          breakLengthInput={breakLengthInput}
          sessionLengthInput={sessionLengthInput}
          longBreakLengthInput={longBreakLengthInput}
          shortBreaksBeforeLongInput={shortBreaksBeforeLongInput}
          sessionLengthMinutes={sessionLengthMinutes}
          breakLengthMinutes={breakLengthMinutes}
          longBreakLengthMinutes={longBreakLengthMinutes}
          shortBreaksBeforeLong={shortBreaksBeforeLong}
        />
      ) : mode === "work" ? (
        <WorkContainer
          sessionLengthMinutes={currentWorkMinutes}
          initialRemainingMs={initialRemainingMs}
          initialActive={!startPaused}
          onTimerComplete={handleTimerComplete}
          onCancel={handleCancelSession}
          onPause={handleTimerPause}
          onResume={handleTimerResume}
          onRemainingChange={handleRemainingChange}
          onWorkSecondsElapsed={handleWorkSecondsElapsed}
          breakCounter={breakCounter}
          sessionsCounter={sessionsCounter}
          sessionsToHave={sessionsToHave}
          totalBreaksToHave={totalBreaksToHave}
          breakLengthMinutes={currentBreakMinutes}
          estimatedEndText={estimatedEndText}
          pausedSummary={pausedSummary}
          isTimerPaused={isTimerPaused}
          showFinishDetails={showFinishDetails}
          onToggleFinishDetails={() => setShowFinishDetails((prev) => !prev)}
          mode={mode}
        />
      ) : (
        <BreakContainer
          breakLengthMinutes={currentBreakMinutes}
          initialRemainingMs={initialRemainingMs}
          initialActive={!startPaused}
          onTimerComplete={handleTimerComplete}
          onCancel={handleCancelSession}
          onPause={handleTimerPause}
          onResume={handleTimerResume}
          onSkipBreak={handleSkipBreak}
          onRemainingChange={handleRemainingChange}
          onWorkSecondsElapsed={handleWorkSecondsElapsed}
          breakCounter={breakCounter}
          sessionsCounter={sessionsCounter}
          sessionsToHave={sessionsToHave}
          totalBreaksToHave={totalBreaksToHave}
          nextWorkSessionMinutes={currentWorkMinutes}
          estimatedEndText={estimatedEndText}
          pausedSummary={pausedSummary}
          isTimerPaused={isTimerPaused}
          showFinishDetails={showFinishDetails}
          onToggleFinishDetails={() => setShowFinishDetails((prev) => !prev)}
          mode={mode}
        />
      )}

      <DailyGoalContainer
        dailyGoalInput={dailyGoalInput}
        dailyGoalMinutes={dailyGoalMinutes}
        elapsedSecondsDailyGoal={elapsedSecondsDailyGoal}
        handleInputSubmit={handleInputSubmit}
        handleInputBlur={handleInputBlur}
        onTestChime={() => playChime("break")}
      />
    </div>
  );
}

export default App;
