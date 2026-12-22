import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// Configuration Firebase de GéoFlash
const firebaseConfig = {
  apiKey: "AIzaSyCV9wia5WOkxJNIDSRZvIKhbQm0pP4_a9Y",
  authDomain: "geoflash-48587.firebaseapp.com",
  projectId: "geoflash-48587",
  storageBucket: "geoflash-48587.firebasestorage.app",
  messagingSenderId: "747329891957",
  appId: "1:747329891957:web:817404ecc99c12f9f9923c"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

let currentUser = null;

function updateAuthUI(user) {
  const title = document.getElementById('auth-status-title');
  const sub = document.getElementById('auth-status-sub');
  const btn = document.getElementById('auth-action-btn');
  const avatar = document.getElementById('auth-avatar');
  if (!title || !btn) return;

  if (user) {
    title.textContent = user.displayName || 'Compte Google';
    sub.textContent = 'Synchronisé avec le cloud ✓';
    btn.textContent = 'Déconnexion';
    btn.className = 'px-3 py-1.5 rounded-full bg-geo-card hover:bg-geo-cardLight border border-slate-700 text-geo-text text-xs font-semibold transition shrink-0 active:scale-95';
    avatar.innerHTML = user.photoURL
      ? `<img src="${user.photoURL}" class="w-full h-full rounded-full object-cover" alt="" />`
      : '👤';
  } else {
    title.textContent = 'Sauvegarde locale';
    sub.textContent = 'Connecte-toi pour synchroniser';
    btn.textContent = 'Google';
    btn.className = 'px-3 py-1.5 rounded-full bg-geo-blue hover:bg-sky-400 text-slate-950 text-xs font-bold transition shrink-0 active:scale-95';
    avatar.textContent = '☁️';
  }
}

// Sauvegarde la progression locale vers Firestore
window.syncProgressToCloud = async function () {
  if (!currentUser) return;
  try {
    const ref = doc(db, 'users', currentUser.uid);
    await setDoc(ref, {
      xp: parseInt(localStorage.getItem('geoflash_xp') || '0', 10),
      xpSpent: parseInt(localStorage.getItem('geoflash_xp_spent') || '0', 10),
      ownedItems: JSON.parse(localStorage.getItem('geoflash_owned_items') || '[]'),
      streak: parseInt(localStorage.getItem('geoflash_streak') || '0', 10),
      lastDate: localStorage.getItem('geoflash_last_completed_date') || null,
      completedTopics: JSON.parse(localStorage.getItem('geoflash_completed_topics') || '[]'),
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    console.error('Erreur sauvegarde Firestore :', err);
  }
};

// Fusionne les données cloud et locales au moment de la connexion
async function mergeCloudProgress(user) {
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);

    const localXP = parseInt(localStorage.getItem('geoflash_xp') || '0', 10);
    const localXPSpent = parseInt(localStorage.getItem('geoflash_xp_spent') || '0', 10);
    const localOwned = JSON.parse(localStorage.getItem('geoflash_owned_items') || '[]');
    const localStreak = parseInt(localStorage.getItem('geoflash_streak') || '0', 10);
    const localLastDate = localStorage.getItem('geoflash_last_completed_date') || null;
    const localCompleted = JSON.parse(localStorage.getItem('geoflash_completed_topics') || '[]');

    if (snap.exists()) {
      const cloud = snap.data();
      const mergedXP = Math.max(localXP, cloud.xp || 0);
      const mergedXPSpent = Math.max(localXPSpent, cloud.xpSpent || 0);
      const mergedOwned = Array.from(new Set([...(cloud.ownedItems || []), ...localOwned]));
      const mergedStreak = Math.max(localStreak, cloud.streak || 0);
      const mergedLastDate = [localLastDate, cloud.lastDate].filter(Boolean).sort().pop() || null;
      const mergedCompleted = Array.from(new Set([...(cloud.completedTopics || []), ...localCompleted]));

      localStorage.setItem('geoflash_xp', String(mergedXP));
      localStorage.setItem('geoflash_xp_spent', String(mergedXPSpent));
      localStorage.setItem('geoflash_owned_items', JSON.stringify(mergedOwned));
      localStorage.setItem('geoflash_streak', String(mergedStreak));
      if (mergedLastDate) localStorage.setItem('geoflash_last_completed_date', mergedLastDate);
      localStorage.setItem('geoflash_completed_topics', JSON.stringify(mergedCompleted));

      if (typeof window.updateXPUI === 'function') window.updateXPUI();
      if (typeof window.updateStreakUI === 'function') window.updateStreakUI();
    }

    await window.syncProgressToCloud();
    if (typeof window.showToast === 'function') {
      window.showToast('☁️ Progression synchronisée !');
    }
  } catch (err) {
    console.error('Erreur lecture Firestore :', err);
    if (typeof window.showToast === 'function') {
      window.showToast('Erreur de synchronisation cloud');
    }
  }
}

window.handleAuthClick = async function () {
  try {
    if (currentUser) {
      await signOut(auth);
      if (typeof window.showToast === 'function') window.showToast('Déconnecté du cloud');
    } else {
      await signInWithPopup(auth, provider);
    }
  } catch (err) {
    console.error('Erreur auth :', err);
    if (typeof window.showToast === 'function') {
      window.showToast('Connexion annulée ou domaine non autorisé');
    }
  }
};

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  updateAuthUI(user);
  if (user) {
    await mergeCloudProgress(user);
  }
});