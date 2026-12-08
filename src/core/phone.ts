/** يحوّل ٠٥xxxxxxxx أو ٥xxxxxxxx أو +9665xxxxxxxx لصيغة E.164 */
export function normalizeSaudiPhone(input: string): string | null {
  const digits = input.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/\D/g, '');
  const local = digits.replace(/^(00966|966)/, '').replace(/^0/, '');
  return /^5\d{8}$/.test(local) ? `+966${local}` : null;
}
