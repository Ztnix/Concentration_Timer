import { useEffect, useRef, useState } from "react";

export default function Timer({
  minutesThisTimer,
  initialRemainingMs = null,
  initialActive = true,
  onTimerComplete,
  onCancel,
  onPause,
  onResume,
  onRemainingChange,
  onWorkSecondsElapsed,
  mode,
}) {
  const totalMs = Math.max(1, minutesThisTimer) * 60 * 1000;
  const startMs =
    initialRemainingMs != null
      ? Math.min(totalMs, Math.max(1000, initialRemainingMs))
      : totalMs;

  const [remainingMs, setRemainingMs] = useState(startMs);
  const [isActive, setIsActive] = useState(initialActive);

  const remainingMsRef = useRef(startMs);
  const endTimeRef = useRef(null);
  const reportedWholeSecondsRef = useRef(
    Math.floor((totalMs - startMs) / 1000),
  );
  const completedRef = useRef(false);

  const onCompleteRef = useRef(onTimerComplete);
  const onWorkSecondsRef = useRef(onWorkSecondsElapsed);
  const onRemainingChangeRef = useRef(onRemainingChange);

  useEffect(() => {
    onCompleteRef.current = onTimerComplete;
  }, [onTimerComplete]);

  useEffect(() => {
    onWorkSecondsRef.current = onWorkSecondsElapsed;
  }, [onWorkSecondsElapsed]);

  useEffect(() => {
    onRemainingChangeRef.current = onRemainingChange;
  }, [onRemainingChange]);

  useEffect(() => {
    onRemainingChangeRef.current?.(remainingMsRef.current);
  }, []);

  useEffect(() => {
    if (!isActive || completedRef.current) return;

    endTimeRef.current = Date.now() + remainingMsRef.current;

    const tick = () => {
      const nextRemaining = Math.max(0, endTimeRef.current - Date.now());
      remainingMsRef.current = nextRemaining;
      onRemainingChangeRef.current?.(nextRemaining);
      setRemainingMs(nextRemaining);

      const totalElapsedSec = Math.floor((totalMs - nextRemaining) / 1000);
      const delta = totalElapsedSec - reportedWholeSecondsRef.current;
      if (delta > 0) {
        reportedWholeSecondsRef.current = totalElapsedSec;
        if (mode === "work") {
          onWorkSecondsRef.current(delta);
        }
      }

      if (nextRemaining <= 0 && !completedRef.current) {
        completedRef.current = true;
        setIsActive(false);
        onCompleteRef.current();
      }
    };

    const intervalId = setInterval(tick, 250);
    return () => clearInterval(intervalId);
  }, [isActive, totalMs, mode]);

  const handlePause = () => {
    if (endTimeRef.current !== null) {
      const nextRemaining = Math.max(0, endTimeRef.current - Date.now());
      remainingMsRef.current = nextRemaining;
      onRemainingChangeRef.current?.(nextRemaining);
      setRemainingMs(nextRemaining);
    }
    setIsActive(false);
    onPause?.();
  };

  const handleResume = () => {
    setIsActive(true);
    onResume?.(remainingMsRef.current);
  };

  const displaySecondsTotal = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(displaySecondsTotal / 60);
  const seconds = displaySecondsTotal % 60;
  const formattedTime = `${minutes}:${seconds.toString().padStart(2, "0")}`;

  useEffect(() => {
    const label = mode === "work" ? "Focus" : "Break";
    document.title = `${formattedTime} · ${label}`;
    return () => {
      document.title = "Concentration Timer";
    };
  }, [formattedTime, mode]);

  const elapsedMs = totalMs - remainingMs;
  const progressDeg = Math.min(360, (elapsedMs / totalMs) * 360);
  const ringColor = mode === "work" ? "#5fc3fe" : "#4ade80";

  return (
    <>
      <div className="workProgressBarContainer">
        <div
          style={{
            background: `conic-gradient(${ringColor} ${progressDeg}deg, #454549 0deg)`,
          }}
          className="workProgressBar"
        >
          <div className="workTimerDisplay">{formattedTime}</div>
        </div>
        <div className="workProgressBarCover"></div>
      </div>

      <div className="workTimerControl">
        {isActive ? (
          <button
            type="button"
            className="pauseBtn"
            onClick={handlePause}
            aria-label="Pause timer"
            title="Pause"
          >
            ❚❚
          </button>
        ) : (
          <>
            <button
              type="button"
              className="resumeBtn"
              onClick={handleResume}
              aria-label="Resume timer"
              title="Resume"
            >
              ▶
            </button>
            <button
              type="button"
              className="endBtn"
              onClick={onCancel}
              aria-label="End session"
              title="End session"
            >
              ✕
            </button>
          </>
        )}
      </div>
    </>
  );
}
