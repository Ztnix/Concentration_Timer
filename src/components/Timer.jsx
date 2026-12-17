import { useState, useEffect } from "react";

export default function Timer({
  minutesThisTimer,
  handleModeChange,
  handleElapsedSecondsDailyGoal,
  handleCounterIncrease,
  isFinished,
  mode,
}) {
  const [minutes, setMinutes] = useState(minutesThisTimer);
  const [seconds, setSeconds] = useState(0);
  const [currentSessionTotalSeconds, setCurrentSessionTotalSeconds] =
    useState(0);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    setIsActive(true);
  }, []); //bad crutch?

  useEffect(() => {
    let intervalId;
    if (isActive) {
      intervalId = setInterval(() => {
        setCurrentSessionTotalSeconds(
          (prevCurrentSeconds) => prevCurrentSeconds + 1
        );
        mode === "work" && handleElapsedSecondsDailyGoal();
        setSeconds((prevSeconds) => prevSeconds - 1);
      }, 1000);
    }

    if (seconds <= 0 && isActive) {
      setSeconds(() => 59);
      setCurrentSessionTotalSeconds(
        (prevCurrentSeconds) => prevCurrentSeconds + 1
      );
      mode === "work" && handleElapsedSecondsDailyGoal();
      setMinutes((prevMin) => prevMin - 1);
    }

    if (minutes <= 0 && seconds <= 0) {
      clearInterval(intervalId);
      setIsActive(false);
      if (isFinished) {
        handleModeChange("setup");
      } else {
        mode === "work" ? handleModeChange("break") : handleModeChange("work");
        handleCounterIncrease();
      }
    }

    return () => clearInterval(intervalId);
  }, [
    isActive,
    seconds,
    minutes,
    handleCounterIncrease,
    isFinished,
    handleElapsedSecondsDailyGoal,
    handleModeChange,
    mode,
  ]);

  const toggleTimer = () => {
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    setSeconds(0);
    handleModeChange("setup");
  };

  return (
    <>
      <div className="workProgressBarContainer">
        <div
          style={{
            background: ` conic-gradient(#4285f4 ${
              (currentSessionTotalSeconds / 60 / minutesThisTimer) * 360
            }deg, #fff 0deg)`,
          }}
          className="workProgressBar"
        >
          <div className="workTimerDisplay">
            {minutes}:{seconds.toString().padStart(2, "0")}
          </div>
        </div>
        <div className="workProgressBarCover"></div>
      </div>
      <div className="workTimerControl">
        {isActive ? (
          <button className="pauseBtn" onClick={toggleTimer}>
            ||
          </button>
        ) : (
          <>
            {" "}
            <button className="resumeBtn" onClick={toggleTimer}>
              ▶
            </button>
            <button className="endBtn" onClick={resetTimer}>
              X
            </button>
          </>
        )}
      </div>
    </>
  );
}
