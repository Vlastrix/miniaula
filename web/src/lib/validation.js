export function passwordError(value) {
  if (value.length < 8) return 'Usa al menos 8 caracteres para tu contraseña.';
  if (new TextEncoder().encode(value).length > 72)
    return 'La contraseña debe tener como máximo 72 bytes.';
  return null;
}
