/** Normalises an Uzbek phone number to +998XXXXXXXXX, or returns null. */
export function normalizeUzPhone(input: string): string | null {
  if (!/^[\d\s()+\-.]+$/.test(input)) return null;
  let digits = input.replace(/\D/g, "");
  if (digits.length === 9) digits = `998${digits}`;
  return /^998[1-9]\d{8}$/.test(digits) ? `+${digits}` : null;
}

export function formatPhone(phone: string): string {
  const m = phone.match(/^\+998(\d{2})(\d{3})(\d{2})(\d{2})$/);
  return m ? `+998 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : phone;
}
