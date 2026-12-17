export default function OptionsInput({
  label,
  value,
  name,
  handleInputSubmit,
  classForInput,
}) {
  return (
    <div className="input">
      <div className="inputLabel">{label}</div>
      <input
        type="text"
        onChange={handleInputSubmit}
        value={value}
        name={name}
        className={classForInput}
      />
    </div>
  );
}
