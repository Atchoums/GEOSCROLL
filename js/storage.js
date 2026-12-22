import { GRADES, STORAGE_KEYS } from './data.js';

export function getOwnedItems() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.OWNED_ITEMS) || '[]');
  } catch {
    return [];
  }
}

export function getXPSpent() {
  return parseInt(localStorage.getItem(STORAGE_KEYS.XP_SPENT) || '0', 10);
}

export function getAvailableXP() {
  return Math.max(0, getXP() - getXPSpent());
}

export function getCompletedTopics() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.COMPLETED_TOPICS) || '[]');
  } catch {
    return [];
  }
}

export function getXP() {
  return parseInt(localStorage.getItem(STORAGE_KEYS.XP) || '0', 10);
}

export function addXP(amount) {
  const total = getXP() + amount;
  localStorage.setItem(STORAGE_KEYS.XP, String(total));
  if (typeof window.updateXPUI === 'function') window.updateXPUI();
  if (typeof window.syncProgressToCloud === 'function') window.syncProgressToCloud();
  return total;
}

export function getGradeInfo(xp) {
  let currentIdx = 0;
  for (let i = 0; i < GRADES.length; i++) {
    if (xp >= GRADES[i].min) currentIdx = i;
  }
  const current = GRADES[currentIdx];
  const next = GRADES[currentIdx + 1] || null;
  const progress = next
    ? Math.min(100, Math.round(((xp - current.min) / (next.min - current.min)) * 100))
    : 100;
  return { current, next, progress, level: currentIdx + 1 };
}

export function updateStreakUI() {
  const streak = parseInt(localStorage.getItem(STORAGE_KEYS.STREAK) || '0', 10);
  const el = document.getElementById('streak-count');
  if (el) el.textContent = streak;
}

export function markTopicCompleted(topicId) {
  const completed = getCompletedTopics();
  const isFirstTime = !completed.includes(topicId);

  if (isFirstTime) {
    completed.push(topicId);
    localStorage.setItem(STORAGE_KEYS.COMPLETED_TOPICS, JSON.stringify(completed));
  }

  const today = new Date().toISOString().split('T')[0];
  const lastDate = localStorage.getItem(STORAGE_KEYS.LAST_DATE);
  let streak = parseInt(localStorage.getItem(STORAGE_KEYS.STREAK) || '0', 10);

  if (lastDate !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    streak = (lastDate === yesterday) ? streak + 1 : 1;
    localStorage.setItem(STORAGE_KEYS.STREAK, String(streak));
    localStorage.setItem(STORAGE_KEYS.LAST_DATE, today);
    updateStreakUI();
  }

  if (typeof window.syncProgressToCloud === 'function') window.syncProgressToCloud();
  return isFirstTime;
}
