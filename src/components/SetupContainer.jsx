import { useEffect, useState } from "react";
import OptionsInput from "./OptionsInput";

function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

function formatClockTime(timestampMs) {
  return new Date(timestampMs).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function isLongBreakNumber(
  breakNumber,
  enableLongBreaks,
  shortBreaksBeforeLong,
) {
  if (!enableLongBreaks) return false;
  const cycleSize = Math.max(1, shortBreaksBeforeLong) + 1;
  return breakNumber > 0 && breakNumber % cycleSize === 0;
}

export function getBreakDurationMinutes(
  breakNumber,
  breakLengthMinutes,
  enableLongBreaks,
  longBreakLengthMinutes,
  shortBreaksBeforeLong,
) {
  return isLongBreakNumber(breakNumber, enableLongBreaks, shortBreaksBeforeLong)
    ? longBreakLengthMinutes
    : breakLengthMinutes;
}

export function getBreakBreakdown(
  totalBreaks,
  breakLengthMinutes,
  enableLongBreaks,
  longBreakLengthMinutes,
  shortBreaksBeforeLong,
) {
  if (totalBreaks <= 0) {
    return { shortBreaks: 0, longBreaks: 0, totalBreakMinutes: 0 };
  }

  const cycleSize = Math.max(1, shortBreaksBeforeLong) + 1;
  const longBreaks = enableLongBreaks ? Math.floor(totalBreaks / cycleSize) : 0;
  const shortBreaks = totalBreaks - longBreaks;
  const totalBreakMinutes =
    shortBreaks * breakLengthMinutes + longBreaks * longBreakLengthMinutes;

  return { shortBreaks, longBreaks, totalBreakMinutes };
}

export function calculateEndTimePlan(
  endTimeStr,
  sessionLength,
  breakLength,
  skipBreaks,
  enableLongBreaks,
  longBreakLength,
  shortBreaksBeforeLong,
  nowMs = Date.now(),
) {
  if (!endTimeStr || !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTimeStr)) {
    return null;
  }

  const [hours, minutes] = endTimeStr.split(":").map(Number);
  const now = new Date(nowMs);
  const target = new Date(now);
  target.setHours(hours, minutes, 0, 0);

  const isTomorrow = target.getTime() <= now.getTime();
  if (isTomorrow) {
    target.setDate(target.getDate() + 1);
  }

  const availableMinutes = Math.min(
    1440,
    Math.floor((target.getTime() - now.getTime()) / 60000),
  );
  if (availableMinutes < 1) return null;

  if (skipBreaks) {
    return {
      totalFocusMinutes: availableMinutes,
      fullSessions: 1,
      shortLastSession: 0,
      totalSessions: 1,
      breakCount: 0,
      shortBreaks: 0,
      longBreaks: 0,
      totalBreakMinutes: 0,
      totalWallClockMinutes: availableMinutes,
      availableMinutes,
      targetTimeMs: target.getTime(),
      actualFinishMs: nowMs + availableMinutes * 60 * 1000,
      isTomorrow,
    };
  }

  const safeSession = Math.max(1, sessionLength);
  const safeShortBreak = Math.max(1, breakLength);
  const safeLongBreak = Math.max(1, longBreakLength);

  let usedMinutes = 0;
  let fullSessions = 0;
  let shortLastSession = 0;
  let shortBreaks = 0;
  let longBreaks = 0;

  if (availableMinutes < safeSession) {
    shortLastSession = availableMinutes;
    usedMinutes = availableMinutes;
  } else {
    fullSessions = 1;
    usedMinutes = safeSession;

    while (true) {
      const nextBreakNumber = shortBreaks + longBreaks + 1;
      const nextBreakIsLong = isLongBreakNumber(
        nextBreakNumber,
        enableLongBreaks,
        shortBreaksBeforeLong,
      );
      const nextBreakLen = nextBreakIsLong ? safeLongBreak : safeShortBreak;

      const timeLeftAfterBreak = availableMinutes - usedMinutes - nextBreakLen;
      if (timeLeftAfterBreak < 1) {
        break;
      }

      if (nextBreakIsLong) {
        longBreaks += 1;
      } else {
        shortBreaks += 1;
      }
      usedMinutes += nextBreakLen;

      if (timeLeftAfterBreak >= safeSession) {
        fullSessions += 1;
        usedMinutes += safeSession;
      } else {
        shortLastSession = timeLeftAfterBreak;
        usedMinutes += shortLastSession;
        break;
      }
    }
  }

  const totalFocusMinutes = fullSessions * safeSession + shortLastSession;
  const totalSessions = fullSessions + (shortLastSession > 0 ? 1 : 0);
  const breakCount = shortBreaks + longBreaks;
  const totalBreakMinutes =
    shortBreaks * safeShortBreak + longBreaks * safeLongBreak;

  return {
    totalFocusMinutes,
    fullSessions,
    shortLastSession,
    totalSessions,
    breakCount,
    shortBreaks,
    longBreaks,
    totalBreakMinutes,
    totalWallClockMinutes: usedMinutes,
    availableMinutes,
    targetTimeMs: target.getTime(),
    actualFinishMs: nowMs + usedMinutes * 60 * 1000,
    isTomorrow,
  };
}

export default function SetupContainer({
  timeGoalInput,
  onMinuteChange,
  inputMode,
  onInputModeChange,
  endTimeInput,
  onEndTimeChange,
  onStart,
  totalBreaksToHave,
  totalShortBreaks,
  totalLongBreaks,
  totalWallClockMinutes,
  skipBreaks,
  onToggleSkipBreaks,
  enableLongBreaks,
  onToggleLongBreaks,
  onApplyPomodoroPreset,
  handleInputSubmit,
  handleInputBlur,
  breakLengthInput,
  sessionLengthInput,
  longBreakLengthInput,
  shortBreaksBeforeLongInput,
  sessionLengthMinutes,
  breakLengthMinutes,
  longBreakLengthMinutes,
  shortBreaksBeforeLong,
}) {
  const [areOptionsActive, setAreOptionsActive] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);

  const isEndTimeMode = inputMode === "endTime";
  const endTimePlan = isEndTimeMode
    ? calculateEndTimePlan(
        endTimeInput,
        sessionLengthMinutes,
        breakLengthMinutes,
        skipBreaks,
        enableLongBreaks,
        longBreakLengthMinutes,
        shortBreaksBeforeLong,
        now,
      )
    : null;

  const activeBreaks = isEndTimeMode
    ? (endTimePlan?.breakCount ?? 0)
    : totalBreaksToHave;
  const activeShortBreaks = isEndTimeMode
    ? (endTimePlan?.shortBreaks ?? 0)
    : totalShortBreaks;
  const activeLongBreaks = isEndTimeMode
    ? (endTimePlan?.longBreaks ?? 0)
    : totalLongBreaks;

  const breakSummary = skipBreaks
    ? "Breaks skipped"
    : activeBreaks === 0
      ? "No breaks for this session"
      : activeLongBreaks > 0
        ? `You'll have ${activeBreaks} breaks (${activeShortBreaks} short, ${activeLongBreaks} long)`
        : `You'll have ${activeBreaks} ${activeBreaks === 1 ? "break" : "breaks"}`;

  const manualEndTimeText = formatClockTime(
    now + totalWallClockMinutes * 60 * 1000,
  );

  const parsedTimeGoal = parseInt(timeGoalInput, 10);
  const manualTotalMinutes =
    Number.isNaN(parsedTimeGoal) || parsedTimeGoal < 1 ? 1 : parsedTimeGoal;
  const manualFullSessions = Math.floor(
    manualTotalMinutes / sessionLengthMinutes,
  );
  const manualShortLastSession = manualTotalMinutes % sessionLengthMinutes;

  const targetTimeText = endTimePlan
    ? formatClockTime(endTimePlan.targetTimeMs)
    : "";
  const actualEndTimeText = endTimePlan
    ? formatClockTime(endTimePlan.actualFinishMs)
    : "";

  const breakRuleText =
    enableLongBreaks && endTimePlan?.longBreaks > 0
      ? `${sessionLengthMinutes}m work, ${breakLengthMinutes}m short / ${longBreakLengthMinutes}m long breaks`
      : `${sessionLengthMinutes}m work / ${breakLengthMinutes}m breaks`;

  const tooltipText = endTimePlan
    ? skipBreaks
      ? `Ending by ${targetTimeText}${endTimePlan.isTomorrow ? " tomorrow" : ""} gives you ${endTimePlan.totalFocusMinutes} min (${formatDuration(endTimePlan.totalFocusMinutes)}) of continuous concentration with breaks skipped.`
      : `Ending by ${targetTimeText}${endTimePlan.isTomorrow ? " tomorrow" : ""} with ${breakRuleText} gives you ${endTimePlan.totalFocusMinutes} min (${formatDuration(endTimePlan.totalFocusMinutes)}) of actual concentration across ${endTimePlan.totalSessions} ${endTimePlan.totalSessions === 1 ? "session" : "sessions"} and ${endTimePlan.totalBreakMinutes}m of breaks.`
    : "";

  const isPomodoroActive =
    !skipBreaks &&
    sessionLengthMinutes === 25 &&
    breakLengthMinutes === 5 &&
    enableLongBreaks &&
    longBreakLengthMinutes === 15 &&
    shortBreaksBeforeLong === 3;

  const isStartDisabled = isEndTimeMode && !endTimePlan;

  return (
    <div className="setupContainer">
      <h2 className="timerTitle">Let's get to work</h2>
      <p className="timerDesc">
        This tool will help you keep track of your daily work time, remember to
        keep a healthy work-life balance!
      </p>

      <div className="modeToggle" role="tablist" aria-label="Goal input mode">
        <button
          type="button"
          role="tab"
          aria-selected={!isEndTimeMode}
          className={`modeToggleBtn ${!isEndTimeMode ? "active" : ""}`}
          onClick={() => onInputModeChange("minutes")}
        >
          Minutes
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isEndTimeMode}
          className={`modeToggleBtn ${isEndTimeMode ? "active" : ""}`}
          onClick={() => onInputModeChange("endTime")}
        >
          End Time
        </button>
      </div>

      {!isEndTimeMode ? (
        <div className="timerContainer">
          <div className="timerDisplay">
            <OptionsInput
              label=""
              value={timeGoalInput}
              handleInputSubmit={handleInputSubmit}
              handleInputBlur={handleInputBlur}
              name="timeGoalInput"
              classForInput="timerDisplayInput"
            />
            <div className="timerText">minutes</div>
          </div>
          <div className="timerDisplayInputs">
            <button
              type="button"
              className="timerDisplayAdd"
              onClick={() => onMinuteChange("plus")}
              aria-label="Increase minutes"
            >
              +
            </button>
            <button
              type="button"
              className="timerDisplaySub"
              onClick={() => onMinuteChange("minus")}
              aria-label="Decrease minutes"
            >
              −
            </button>
          </div>
        </div>
      ) : (
        <div className="timerContainer endTimeContainer">
          <div className="endTimeDisplay">
            <input
              type="time"
              className="endTimeInput"
              value={endTimeInput}
              onChange={(e) => onEndTimeChange(e.target.value)}
              aria-label="Target end time"
            />
            <div className="timerText">
              {endTimePlan?.isTomorrow
                ? "target end (tomorrow)"
                : "target end time"}
            </div>
          </div>
        </div>
      )}

      {!isEndTimeMode ? (
        <div className="sessionSummary">
          <div className="breakText">{breakSummary}</div>
          <div className="totalTimeEstimate">
            Total: {formatDuration(totalWallClockMinutes)} (ends ~
            {manualEndTimeText})
          </div>
          {!skipBreaks &&
            manualFullSessions > 0 &&
            manualShortLastSession > 0 && (
              <div className="shortSessionWarning" role="status">
                Last session will be {formatDuration(manualShortLastSession)}{" "}
                (shorter than your {formatDuration(sessionLengthMinutes)}{" "}
                sessions).
              </div>
            )}
        </div>
      ) : endTimePlan ? (
        <div className="sessionSummary">
          <div className="focusSummaryRow">
            <span className="focusSummaryText">
              Focus: {formatDuration(endTimePlan.totalFocusMinutes)}
            </span>
            <button
              type="button"
              className="tooltipTrigger"
              aria-label="Concentration time breakdown"
            >
              i
            </button>
            <span className="tooltipContent" role="tooltip">
              {tooltipText}
            </span>
          </div>

          <div className="breakText">{breakSummary}</div>
          <div className="totalTimeEstimate">
            Total: {formatDuration(endTimePlan.totalWallClockMinutes)} (ends ~
            {actualEndTimeText})
          </div>

          {!skipBreaks && endTimePlan.shortLastSession > 0 && (
            <div className="shortSessionWarning" role="status">
              {endTimePlan.fullSessions > 0
                ? `Last session will be ${formatDuration(endTimePlan.shortLastSession)} (shorter than your ${formatDuration(sessionLengthMinutes)} sessions).`
                : `Only ${formatDuration(endTimePlan.shortLastSession)} fits before ${targetTimeText} (shorter than your ${formatDuration(sessionLengthMinutes)} session length).`}
            </div>
          )}
        </div>
      ) : (
        <div className="sessionSummary">
          <div className="totalTimeEstimate">
            Pick an end time at least 1 minute from now.
          </div>
        </div>
      )}

      <div className="setupQuickRow">
        <label className="breakSkip">
          <input
            type="checkbox"
            checked={skipBreaks}
            onChange={onToggleSkipBreaks}
          />
          <span>Skip breaks</span>
        </label>

        <button
          type="button"
          className={`presetBtn ${isPomodoroActive ? "active" : ""}`}
          onClick={onApplyPomodoroPreset}
          title="Set 25m work, 5m short break, and 15m long break after 3 short breaks"
        >
          Pomodoro (25/5)
        </button>
      </div>

      <button
        type="button"
        className="beginBtn"
        onClick={onStart}
        disabled={isStartDisabled}
      >
        ▶ Begin concentration timer
      </button>

      <button
        type="button"
        className="showOptionsBtn"
        onClick={() => setAreOptionsActive((prev) => !prev)}
      >
        {areOptionsActive ? "↑ Collapse options" : "↓ Show more options"}
      </button>

      {areOptionsActive && (
        <div className="optionsContainer setupOptions">
          <div className="optionsRow">
            <OptionsInput
              label="Break Length (min):"
              value={breakLengthInput}
              handleInputSubmit={handleInputSubmit}
              handleInputBlur={handleInputBlur}
              name="breakLengthInput"
              classForInput="optionsInput"
            />
            <OptionsInput
              label="Session Length (min):"
              value={sessionLengthInput}
              handleInputSubmit={handleInputSubmit}
              handleInputBlur={handleInputBlur}
              name="sessionLengthInput"
              classForInput="optionsInput"
            />
          </div>

          <label className="breakSkip longBreakToggle">
            <input
              type="checkbox"
              checked={enableLongBreaks}
              onChange={onToggleLongBreaks}
            />
            <span>Enable long breaks</span>
          </label>

          {enableLongBreaks && (
            <>
              <div className="optionsRow">
                <OptionsInput
                  label="Long Break (min):"
                  value={longBreakLengthInput}
                  handleInputSubmit={handleInputSubmit}
                  handleInputBlur={handleInputBlur}
                  name="longBreakLengthInput"
                  classForInput="optionsInput"
                />
                <OptionsInput
                  label="After short breaks:"
                  value={shortBreaksBeforeLongInput}
                  handleInputSubmit={handleInputSubmit}
                  handleInputBlur={handleInputBlur}
                  name="shortBreaksBeforeLongInput"
                  classForInput="optionsInput"
                />
              </div>
              <div className="longBreakHint">
                Pattern: {shortBreaksBeforeLong} short ({breakLengthMinutes}m) →
                1 long ({longBreakLengthMinutes}m)
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
