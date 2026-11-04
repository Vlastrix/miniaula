import { AlertCircle } from 'lucide-react';

export function ErrorBox({ error }) {
  if (!error) return null;
  return (
    <div className="error-box" role="alert">
      <AlertCircle size={19} />
      <div>
        <strong>{error.message}</strong>
        {error.details?.length > 0 && (
          <ul>
            {error.details.map((detail, index) => (
              <li key={index}>{detail.message}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
