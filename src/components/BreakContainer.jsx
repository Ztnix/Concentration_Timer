// import { use, useState } from "react";
import Timer from "./Timer";

export default function WorkContainer({
  breakLengthMinutes,
  handleModeChange,
  handleElapsedSecondsDailyGoal,
  handleBreakCounterIncrease,
  sessionsCounter,
  sessionsToHave,
  breakCounter,
  totalBreaksToHave,
  workSessionLengthMinutes,
  isFinished,
  mode,
}) {
  return (
    <>
      <div className="breakContainer">
        <div className="breakTitle">
          Time to relax... ({breakCounter}/{totalBreaksToHave})
        </div>
        <Timer
          minutesThisTimer={breakLengthMinutes}
          handleModeChange={handleModeChange}
          handleElapsedSecondsDailyGoal={handleElapsedSecondsDailyGoal}
          handleCounterIncrease={handleBreakCounterIncrease}
          isFinished={isFinished}
          mode={mode}
        />
        <div className="workText">
          Next up: {workSessionLengthMinutes} Work Session ({sessionsCounter}/
          {sessionsToHave})
        </div>
      </div>
    </>
  );
}
