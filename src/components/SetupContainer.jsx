import { useEffect, useState } from "react";
import OptionsInput from "./OptionsInput";

function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export default function SetupContainer({
  timeGoalInput,
  onMinuteChange,
  onStart,
  totalBreaksToHave,
  totalWallClockMinutes,
  skipBreaks,
  onToggleSkipBreaks,
  handleInputSubmit,
  handleInputBlur,
  breakLengthInput,
  sessionLengthInput,
}) {
  const [areOptionsActive, setAreOptionsActive] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);

  const breakSummary = skipBreaks
    ? "Breaks skipped"
    : totalBreaksToHave === 0
      ? "No breaks for this session"
      : `You'll have ${totalBreaksToHave} ${totalBreaksToHave === 1 ? "break" : "breaks"}`;

  const endTimeText = new Date(
    now + totalWallClockMinutes * 60 * 1000,
  ).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <div className="setupContainer">
      <h2 className="timerTitle">Let's get to work</h2>
      <p className="timerDesc">
        This tool will help you keep track of your daily work time, remember to
        keep a healthy work-life balance!
      </p>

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

      <div className="sessionSummary">
        <div className="breakText">{breakSummary}</div>
        <div className="totalTimeEstimate">
          Total: {formatDuration(totalWallClockMinutes)} (ends ~{endTimeText})
        </div>
      </div>

      <label className="breakSkip">
        <input
          type="checkbox"
          checked={skipBreaks}
          onChange={onToggleSkipBreaks}
        />
        <span>Skip breaks</span>
      </label>

      <button type="button" className="beginBtn" onClick={onStart}>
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
        <div className="optionsContainer">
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
      )}
    </div>
  );
}
