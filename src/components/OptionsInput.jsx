export default function OptionsInput({
  label,
  value,
  name,
  handleInputSubmit,
  handleInputBlur,
  classForInput,
}) {
  return (
    <div className="input">
      {label && <div className="inputLabel">{label}</div>}
      <input
        type="text"
        inputMode="numeric"
        onChange={handleInputSubmit}
        onBlur={handleInputBlur}
        value={value}
        name={name}
        className={classForInput}
      />
    </div>
  );
}
