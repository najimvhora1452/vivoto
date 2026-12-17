import { ResultFileItem, UserInfo } from '../types/vivoto';

const STORAGE_KEY_RESULTS = 'vivoto_result_storage_v1';
const STORAGE_KEY_USER = 'vivoto_user_session_v1';

// Seeded sample items matching Android's Room/Server result storage structure
const SEED_RESULTS: ResultFileItem[] = [
  {
    id: 'seed-img-1',
    objectPid: 'inpaint_beach_01.jpg',
    title: '2026-12-17 09:12:04',
    createdDate: Date.now() - 86400_000 * 2,
    fileType: 'image',
    reqEditType: 'DEL_OBJ',
    url: '/assets/main_photo.jpg',
    thumbnailUrl: '/assets/main_photo.jpg',
    originalUrl: '/assets/main_photo.jpg',
  },
  {
    id: 'seed-vid-1',
    objectPid: 'trimmed_aerial_02.mp4',
    title: '2026-12-17 10:45:19',
    createdDate: Date.now() - 86400_000,
    fileType: 'video',
    reqEditType: 'DEL_OBJ',
    url: '/assets/main_video.jpg',
    thumbnailUrl: '/assets/main_video.jpg',
    trimRange: [0, 3200],
  },
  {
    id: 'seed-img-2',
    objectPid: 'studio_edit_03.jpg',
    title: '2026-12-17 11:20:51',
    createdDate: Date.now() - 3600_000 * 5,
    fileType: 'image',
    reqEditType: 'DEL_OBJ',
    url: '/assets/main_view.jpg',
    thumbnailUrl: '/assets/main_view.jpg',
    originalUrl: '/assets/main_view.jpg',
  },
];

export const DEFAULT_DEMO_CREDENTIALS = {
  email: 'jsh-me@returnable.co.kr',
  password: 'jsh-me',
};

export function getSavedUser(): UserInfo | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USER);
    return raw ? (JSON.parse(raw) as UserInfo) : null;
  } catch {
    return null;
  }
}

export function loginUser(email: string, password: string): UserInfo | null {
  if (!email.trim() || !password.trim()) {
    return null;
  }
  const displayName = email.includes('@') ? email.split('@')[0] : email;
  const user: UserInfo = {
    email: email.trim(),
    userName: email.trim() === DEFAULT_DEMO_CREDENTIALS.email ? 'Sehee' : displayName,
    avatarUrl: '/assets/sehee.png',
  };
  localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
  return user;
}

export function logoutUser(): void {
  localStorage.removeItem(STORAGE_KEY_USER);
}

export function loadStoredResults(): ResultFileItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RESULTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_RESULTS, JSON.stringify(SEED_RESULTS));
      return SEED_RESULTS;
    }
    const parsed = JSON.parse(raw) as ResultFileItem[];
    return Array.isArray(parsed) ? parsed : SEED_RESULTS;
  } catch {
    return SEED_RESULTS;
  }
}

export function saveResultItem(item: ResultFileItem): ResultFileItem[] {
  const existing = loadStoredResults();
  const updated = [item, ...existing];
  try {
    localStorage.setItem(STORAGE_KEY_RESULTS, JSON.stringify(updated));
  } catch {
    // Handle quota exceeded by trimming oldest entries
    const trimmed = updated.slice(0, 8);
    try {
      localStorage.setItem(STORAGE_KEY_RESULTS, JSON.stringify(trimmed));
      return trimmed;
    } catch {
      return updated;
    }
  }
  return updated;
}

export function deleteResultItem(id: string): ResultFileItem[] {
  const existing = loadStoredResults();
  const updated = existing.filter((item) => item.id !== id);
  localStorage.setItem(STORAGE_KEY_RESULTS, JSON.stringify(updated));
  return updated;
}
