import { formatDistanceToNow, format } from 'date-fns';

export function formatDate(date: string | Date): string {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const now = new Date();
    const diff = now.getTime() - dateObj.getTime();
    const daysDiff = diff / (1000 * 60 * 60 * 24);

    if (daysDiff < 1) {
      return formatDistanceToNow(dateObj, { addSuffix: true });
    } else if (daysDiff < 7) {
      return format(dateObj, 'MMM d');
    } else {
      return format(dateObj, 'MMM d, yyyy');
    }
  } catch {
    return '';
  }
}

export function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}

export function validateEmail(email: string): boolean {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

export function validateUsername(username: string): boolean {
  const re = /^[a-zA-Z0-9_]{3,50}$/;
  return re.test(username);
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

export function getImageUrl(path: string | null | undefined): string {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  return `${API_URL}${path}`;
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;

  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export function handleApiError(error: any): string {
  if (error.response?.data?.error) {
    return error.response.data.error;
  } else if (error.response?.data?.errors) {
    return error.response.data.errors[0].msg || 'Validation error';
  } else if (error.message) {
    return error.message;
  }
  return 'An unexpected error occurred';
}
