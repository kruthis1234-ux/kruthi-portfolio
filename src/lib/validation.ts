export function sanitizeSafeHttpUrl(raw: string | null | undefined): string {
  const value = (raw || '').trim();
  if (!value) return '';
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function isValidSafeHttpUrlOrEmpty(raw: string | null | undefined): boolean {
  const value = (raw || '').trim();
  if (!value) return true;
  return sanitizeSafeHttpUrl(value) !== '';
}

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'project';
}

export function folderSlugify(input: string): string {
  return input
    .trim()
    .replace(/[^a-zA-Z0-9\s_-]+/g, '')
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '') || 'Project';
}

export function sanitizeFileName(name: string): string {
  const cleaned = name.replace(/[/\\?%*:|"<>]/g, '_').trim();
  return cleaned || 'uploaded-file';
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && trimmed.length <= 254;
}
