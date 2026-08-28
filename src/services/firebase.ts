import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  User,
  updateProfile,
  linkWithCredential,
  EmailAuthProvider,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { FullAppState } from '../types';

// Initialize Firebase App
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

// Initialize Firestore with custom Database ID if specified
export const db: Firestore = (firebaseConfig as any).firestoreDatabaseId
  ? getFirestore(app, (firebaseConfig as any).firestoreDatabaseId)
  : getFirestore(app);

export const firebaseService = {
  auth,
  db,

  // Get current user ID or fallback
  getCurrentUserId(): string | null {
    return auth.currentUser ? auth.currentUser.uid : null;
  },

  // Auto initialize Auth (signs in anonymously if no session)
  initAuth(onUserChange: (user: User | null) => void): () => void {
    return onAuthStateChanged(auth, async (user) => {
      if (user) {
        onUserChange(user);
      } else {
        try {
          // Auto sign-in anonymously for instant, frictionless persistent storage
          const credential = await signInAnonymously(auth);
          onUserChange(credential.user);
        } catch (err) {
          console.warn('Anonymous auth note:', err);
          onUserChange(null);
        }
      }
    });
  },

  // Sign in with Google (Default Firebase Provider)
  async loginWithGoogle(): Promise<User> {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (err: any) {
      console.error('Google Sign In Error:', err);
      throw err;
    }
  },

  async loginWithEmail(email: string, pass: string): Promise<User> {
    const cred = await signInWithEmailAndPassword(auth, email, pass);
    return cred.user;
  },

  async registerWithEmail(email: string, pass: string, name?: string): Promise<User> {
    try {
      // If user is currently anonymous, try linking their account first
      if (auth.currentUser && auth.currentUser.isAnonymous) {
        try {
          const credential = EmailAuthProvider.credential(email, pass);
          const linked = await linkWithCredential(auth.currentUser, credential);
          if (name && linked.user) {
            await updateProfile(linked.user, { displayName: name });
          }
          return linked.user;
        } catch (linkErr: any) {
          // If linking fails (e.g. credential already in use), fall back to create
          console.warn('Link anonymous account failed, creating new:', linkErr?.code);
        }
      }

      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      if (name && cred.user) {
        await updateProfile(cred.user, { displayName: name });
      }
      return cred.user;
    } catch (err) {
      throw err;
    }
  },

  async logout(): Promise<void> {
    await signOut(auth);
    // After sign out, create a clean anonymous user for instant session
    try {
      await signInAnonymously(auth);
    } catch (e) {
      console.warn('Post-logout anonymous auth note:', e);
    }
  },

  // Load state from Firestore for a user
  async loadUserState(userId: string): Promise<FullAppState | null> {
    try {
      const stateDocRef = doc(db, 'users', userId, 'state', 'main');
      const snap = await getDoc(stateDocRef);
      if (snap.exists()) {
        return snap.data() as FullAppState;
      }
      return null;
    } catch (err) {
      console.error('Error loading user state from Firestore:', err);
      return null;
    }
  },

  // Save state to Firestore for a user
  async saveUserState(userId: string, state: FullAppState): Promise<void> {
    try {
      const stateDocRef = doc(db, 'users', userId, 'state', 'main');
      const userDocRef = doc(db, 'users', userId);
      
      const cleanState = JSON.parse(JSON.stringify(state));
      await setDoc(stateDocRef, {
        ...cleanState,
        updatedAt: new Date().toISOString(),
      }, { merge: true });

      await setDoc(userDocRef, {
        userId,
        email: auth.currentUser?.email || null,
        displayName: auth.currentUser?.displayName || 'مستخدم رِقّة',
        updatedAt: new Date().toISOString(),
      }, { merge: true });
    } catch (err) {
      console.error('Error saving user state to Firestore:', err);
    }
  },

  // Realtime subscription to state
  subscribeToUserState(userId: string, onUpdate: (state: FullAppState) => void): () => void {
    const stateDocRef = doc(db, 'users', userId, 'state', 'main');
    return onSnapshot(stateDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data() as FullAppState;
        onUpdate(data);
      }
    }, (error) => {
      console.warn('Firestore snapshot listener error:', error);
    });
  },
};

