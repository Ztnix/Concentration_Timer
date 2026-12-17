import Timer from "./Timer";

export default function BreakContainer({
  breakLengthMinutes,
  initialRemainingMs,
  initialActive,
  onTimerComplete,
  onCancel,
  onPause,
  onResume,
  onSkipBreak,
  onRemainingChange,
  onWorkSecondsElapsed,
  sessionsCounter,
  sessionsToHave,
  breakCounter,
  totalBreaksToHave,
  nextWorkSessionMinutes,
  estimatedEndText,
  pausedSummary,
  isTimerPaused,
  showFinishDetails,
  onToggleFinishDetails,
  mode,
}) {
  return (
    <div className="breakContainer">
      <div className="breakTitle">
        Time to relax... ({breakCounter}/{totalBreaksToHave})
      </div>
      <Timer
        key={`break-${breakCounter}`}
        minutesThisTimer={breakLengthMinutes}
        initialRemainingMs={initialRemainingMs}
        initialActive={initialActive}
        onTimerComplete={onTimerComplete}
        onCancel={onCancel}
        onPause={onPause}
        onResume={onResume}
        onRemainingChange={onRemainingChange}
        onWorkSecondsElapsed={onWorkSecondsElapsed}
        mode={mode}
      />
      <button type="button" className="skipBreakBtn" onClick={onSkipBreak}>
        Skip break →
      </button>
      <div className="workText">
        Next up: {nextWorkSessionMinutes} Min Work Session ({sessionsCounter}/
        {sessionsToHave})
      </div>

      <button
        type="button"
        className="showOptionsBtn"
        onClick={onToggleFinishDetails}
      >
        {showFinishDetails ? "↑ Hide finish estimate" : "↓ Finish estimate"}
      </button>

      {showFinishDetails && (
        <div className="finishEstimateBox">
          <div className="finishEstimateRow">
            <span className="finishEstimateLabel">Est. finish</span>
            <span className="finishEstimateValue">
              {isTimerPaused
                ? `~${estimatedEndText}+ (paused)`
                : `~${estimatedEndText}`}
            </span>
          </div>
          <div className="finishEstimateRow">
            <span className="finishEstimateLabel">Total paused</span>
            <span className="finishEstimateValue">{pausedSummary}</span>
          </div>
          {isTimerPaused && (
            <div className="finishPausedNote">Updates when you resume</div>
          )}
        </div>
      )}
    </div>
  );
}
