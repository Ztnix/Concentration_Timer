// import { use, useState } from "react";
// import { useEffect, useRef } from "react";
import Timer from "./Timer";

export default function WorkContainer({
  sessionLengthMinutes,
  handleModeChange,
  handleElapsedSecondsDailyGoal,
  handleSessionCounterIncrease,
  sessionsCounter,
  sessionsToHave,
  breakCounter,
  totalBreaksToHave,
  breakLengthMinutes,
  isFinished,
  mode,
}) {
  // const loaded = useRef(false);
  // useEffect(() => {
  //   if (!loaded.current) {
  //     handleSessionCounterIncrease();
  //     loaded.current = true;
  //   }
  // }, [handleSessionCounterIncrease]);

  return (
    <>
      <div className="workContainer">
        <div className="workTitle">
          Time to concentrate! ({sessionsCounter}/{sessionsToHave})
        </div>
        <Timer
          minutesThisTimer={sessionLengthMinutes}
          handleModeChange={handleModeChange}
          handleElapsedSecondsDailyGoal={handleElapsedSecondsDailyGoal}
          handleCounterIncrease={handleSessionCounterIncrease}
          isFinished={isFinished}
          mode={mode}
        />
        <div className="workText">
          Next up: {breakLengthMinutes} Min Break ({breakCounter}/
          {totalBreaksToHave})
        </div>
      </div>
    </>
  );
}
