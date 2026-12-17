import { useState } from "react";
import OptionsInput from "./OptionsInput";

export default function DailyGoalContainer({
  dailyGoalInput,
  dailyGoalMinutes,
  elapsedSecondsDailyGoal,
  handleInputSubmit,
  handleInputBlur,
  onTestChime,
}) {
  const [areOptionsActive, setAreOptionsActive] = useState(false);

  const minutesCompleted = elapsedSecondsDailyGoal / 60;
  const wholeMinutesCompleted = Math.floor(minutesCompleted);
  const percent = Math.floor((minutesCompleted / dailyGoalMinutes) * 100);
  const fillDeg = Math.min(360, (minutesCompleted / dailyGoalMinutes) * 360);
  const ringColor = percent >= 100 ? "#4ade80" : "#5fc3fe";

  return (
    <div className="dailyGoalContainer">
      <div className="dailyProgressTitle">Daily Progress</div>

      <div className="barContainer">
        <div
          className="ringBar"
          style={{
            background: `conic-gradient(${ringColor} ${fillDeg}deg, #454549 0deg)`,
          }}
        >
          <div className="percent">{percent}%</div>
        </div>
        <div className="ringBarCover"></div>
      </div>

      <div className="dailyProgressToday">
        {wholeMinutesCompleted}{" "}
        {wholeMinutesCompleted === 1 ? "Minute" : "Minutes"} Completed
      </div>
      <div className="dailyTimeGoal">
        Today's Goal: {dailyGoalMinutes}{" "}
        {dailyGoalMinutes === 1 ? "Minute" : "Minutes"}
      </div>

      <button
        type="button"
        className="showOptionsBtn"
        onClick={() => setAreOptionsActive((prev) => !prev)}
      >
        {areOptionsActive ? "↑ Collapse options" : "↓ Show more options"}
      </button>

      {areOptionsActive && (
        <div className="optionsContainer dailyOptions">
          <OptionsInput
            label="Today's Goal (min):"
            value={dailyGoalInput}
            handleInputSubmit={handleInputSubmit}
            handleInputBlur={handleInputBlur}
            name="dailyGoalMinutes"
            classForInput="optionsInput"
          />
          <button type="button" className="testSoundBtn" onClick={onTestChime}>
            Test chime sound
          </button>
        </div>
      )}
    </div>
  );
}
