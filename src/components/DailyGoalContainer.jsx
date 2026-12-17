import { useState } from "react";
import OptionsInput from "./OptionsInput";

export default function DailyGoalContainer({
  dailyGoalMinutes,
  elapsedSecondsDailyGoal,
  handleInputSubmit,
}) {
  let minutesCompleted = elapsedSecondsDailyGoal / 60;
  const [areOptionsActive, setAreOptionsActive] = useState(false);

  const toggleOptions = () => {
    setAreOptionsActive(!areOptionsActive);
  };
  return (
    <>
      <div className="dailyGoalContainer">
        <div className="dailyProgressTitle">Daily Progress</div>
        <div className="barContainer">
          <div
            className="ringBar"
            style={{
              background: ` conic-gradient(#4285f4 ${
                (minutesCompleted / dailyGoalMinutes) * 360
              }deg, #fff 0deg)`,
            }}
          >
            <div className="percent">
              {Math.floor((minutesCompleted / dailyGoalMinutes) * 100)}%
            </div>
          </div>
          <div className="ringBarCover"></div>
        </div>
        <div className="dailyProgressToday">
          {Math.floor(minutesCompleted)} Minutes Completed
        </div>
        <div className="dailyTimeGoal">
          Today's Goal: {dailyGoalMinutes} Minutes
        </div>
        <button className="showOptionsBtn" onClick={toggleOptions}>
          {areOptionsActive ? "↑ Colapse Options Panel" : "↓ Show more options"}
        </button>
        <div className="optionsContainer">
          {areOptionsActive && (
            <>
              <OptionsInput
                label="Today's Time Goal:"
                value={dailyGoalMinutes}
                handleInputSubmit={handleInputSubmit}
                name="dailyGoalMinutes"
                classForInput="optionsInput"
              />
            </>
          )}
        </div>
      </div>
    </>
  );
}
