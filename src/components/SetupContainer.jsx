import { useState } from "react";
import OptionsInput from "./OptionsInput";

export default function SetupContainer({
  timeGoalMinutes,
  onMinuteChange,
  onModeChange,
  totalBreaksToHave,
  handleInputSubmit,
  breakLengthMinutes,
  workSessionLengthMinutes,
}) {
  const [areOptionsActive, setAreOptionsActive] = useState(false);

  const toggleOptions = () => {
    setAreOptionsActive(!areOptionsActive);
  };

  return (
    <>
      <div className="setupContainer">
        <h2 className="timerTitle">Let's get to work</h2>
        <p className="timerDesc">
          {" "}
          This tool will help you keep track of your daily work time, remember
          to keep a healty work-life balance!
        </p>
        <div className="timerContainer">
          <div className="timerDisplay">
            <OptionsInput
              label=""
              value={timeGoalMinutes}
              handleInputSubmit={handleInputSubmit}
              name="timeGoalInput"
              classForInput="timerDisplayInput"
            />

            <div className="timerText">minutes</div>
          </div>
          <div className="timerDisplayInputs">
            <button
              className="timerDisplayAdd"
              onClick={() => onMinuteChange("plus")}
            >
              +
            </button>
            <button
              className="timerDisplaySub"
              onClick={() => onMinuteChange("minus")}
            >
              -
            </button>
          </div>
        </div>
        <div className="breakText">You'll have {totalBreaksToHave} breaks</div>
        <div className="breakSkip">Skip Breaks</div>
        <button className="beginBtn" onClick={() => onModeChange("work")}>
          ► Begin concentration timer
        </button>
        <button className="showOptionsBtn" onClick={toggleOptions}>
          {areOptionsActive ? "↑ Colapse Options Panel" : "↓ Show more options"}
        </button>
        <div className="optionsContainer">
          {areOptionsActive && (
            <>
              <OptionsInput
                label="Break Length:"
                value={breakLengthMinutes}
                handleInputSubmit={handleInputSubmit}
                name="breakLengthInput"
                classForInput="optionsInput"
              />
              <OptionsInput
                label="Session Length:"
                value={workSessionLengthMinutes}
                handleInputSubmit={handleInputSubmit}
                name="sessionLengthInput"
                classForInput="optionsInput"
              />
            </>
          )}
        </div>
      </div>
    </>
  );
}
