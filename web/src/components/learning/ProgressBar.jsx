export default function ProgressBar({ value, label = 'Avance del curso' }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className="learning-progress"
    >
      <div style={{ width: `${value}%` }} />
    </div>
  );
}
