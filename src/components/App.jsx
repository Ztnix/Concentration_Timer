import { useEffect, useState } from "react";
import "../styles/App.css";
import BreakContainer from "./BreakContainer";
import SetupContainer from "./SetupContainer";
import WorkContainer from "./WorkContainer";
import DailyGoalContainer from "./DailyGoalContainer";

function App() {
  const [timeGoalMinutes, setTimeGoalMinutes] = useState(10);
  const [mode, setMode] = useState("setup");
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(5);
  const [elapsedSecondsDailyGoal, setElapsedSecondsDailyGoal] = useState(0);
  const [workSessionLengthMinutes, setWorkSessionLengthMinutes] = useState(2);
  const [breakLengthMinutes, setBreakLengthMinutes] = useState(1);
  const [totalBreaksToHave, setTotalBreaksToHave] = useState(0);
  const [breakCounter, setBreakCounter] = useState(1);
  const [sessionsToHave, setSessionsToHave] = useState(0);
  const [sessionsCounter, setSessionsCounter] = useState(1);
  const [isFinished, setIsFinished] = useState(false);

  function handleTimerChange(op) {
    let updata = timeGoalMinutes;
    op === "plus" ? updata++ : updata--;
    setTimeGoalMinutes(updata);
  }

  function handleModeChange(newMode) {
    setMode(newMode);
  }

  function handleElapsedSecondsDailyGoal() {
    setElapsedSecondsDailyGoal((prev) => prev + 1);
  }

  function handleBreakCounterIncrease() {
    setBreakCounter((prev) => prev + 1);
  }

  function handleSessionCounterIncrease() {
    setSessionsCounter((prev) => prev + 1);
  }

  function handleInputSubmit(e) {
    e.preventDefault();
    if (e.target.name === "breakLengthInput") {
      setBreakLengthMinutes(() => e.target.value);
      console.log(breakLengthMinutes);
    } else if (e.target.name === "sessionLengthInput") {
      setWorkSessionLengthMinutes(() => e.target.value);
    } else if (e.target.name === "dailyGoalMinutes") {
      setDailyGoalMinutes(() => e.target.value);
    } else if (e.target.name === "timeGoalInput") {
      setTimeGoalMinutes(() => e.target.value);
    }
  }

  useEffect(() => {
    setSessionsToHave(() =>
      Math.ceil(timeGoalMinutes / workSessionLengthMinutes)
    );
    setTotalBreaksToHave(() => Math.max(0, sessionsToHave - 1));
    sessionsCounter === sessionsToHave && setIsFinished(true);
  }, [
    timeGoalMinutes,
    workSessionLengthMinutes,
    sessionsCounter,
    sessionsToHave,
  ]);

  return (
    <>
      <div className="mainContainer">
        {mode === "setup" ? (
          <SetupContainer
            timeGoalMinutes={timeGoalMinutes}
            onMinuteChange={handleTimerChange}
            onModeChange={handleModeChange}
            totalBreaksToHave={totalBreaksToHave}
            handleInputSubmit={handleInputSubmit}
            breakLengthMinutes={breakLengthMinutes}
            workSessionLengthMinutes={workSessionLengthMinutes}
          />
        ) : mode === "work" ? (
          <WorkContainer
            sessionLengthMinutes={workSessionLengthMinutes}
            handleModeChange={handleModeChange}
            handleElapsedSecondsDailyGoal={handleElapsedSecondsDailyGoal}
            breakCounter={breakCounter}
            sessionsCounter={sessionsCounter}
            sessionsToHave={sessionsToHave}
            totalBreaksToHave={totalBreaksToHave}
            breakLengthMinutes={breakLengthMinutes}
            handleSessionCounterIncrease={handleSessionCounterIncrease}
            isFinished={isFinished}
            mode={mode}
          />
        ) : (
          <BreakContainer
            breakLengthMinutes={breakLengthMinutes}
            handleModeChange={handleModeChange}
            handleElapsedSecondsDailyGoal={handleElapsedSecondsDailyGoal}
            breakCounter={breakCounter}
            sessionsCounter={sessionsCounter}
            sessionsToHave={sessionsToHave}
            totalBreaksToHave={totalBreaksToHave}
            workSessionLengthMinutes={workSessionLengthMinutes}
            handleBreakCounterIncrease={handleBreakCounterIncrease}
            isFinished={isFinished}
            mode={mode}
          />
        )}
        <DailyGoalContainer
          dailyGoalMinutes={dailyGoalMinutes}
          elapsedSecondsDailyGoal={elapsedSecondsDailyGoal}
          handleInputSubmit={handleInputSubmit}
        />
      </div>
    </>
  );
}

export default App;
