import { Injectable, signal } from '@angular/core';
import { FirebaseApp, initializeApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { environment, isFirebaseConfigured } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class FirebaseService {
  readonly configured = isFirebaseConfigured(environment.firebase);
  readonly app: FirebaseApp | null = null;
  readonly auth: Auth | null = null;
  readonly db: Firestore | null = null;

  readonly currentUser = signal<User | null>(null);
  readonly authReady = signal<boolean>(!this.configured);
  readonly authError = signal<string | null>(null);

  constructor() {
    if (this.configured) {
      this.app = initializeApp(environment.firebase);
      this.auth = getAuth(this.app);
      this.db = getFirestore(this.app);

      onAuthStateChanged(this.auth, (user) => {
        this.currentUser.set(user);
        this.authReady.set(true);
      });
    }
  }

  get modeLabel(): string {
    if (!this.configured) return 'Local Demo';
    return this.currentUser() ? 'Firebase Sync' : 'Sign In';
  }

  async signInEmail(email: string, password: string): Promise<void> {
    if (!this.auth) throw new Error('Firebase is not configured yet.');
    this.authError.set(null);
    await signInWithEmailAndPassword(this.auth, email.trim(), password);
  }

  async signUpEmail(email: string, password: string, displayName: string): Promise<void> {
    if (!this.auth) throw new Error('Firebase is not configured yet.');
    this.authError.set(null);
    const cred = await createUserWithEmailAndPassword(this.auth, email.trim(), password);
    if (displayName.trim()) {
      await updateProfile(cred.user, { displayName: displayName.trim() });
    }
  }

  async signInWithGoogle(): Promise<void> {
    if (!this.auth) throw new Error('Firebase is not configured yet.');
    this.authError.set(null);
    const provider = new GoogleAuthProvider();
    await signInWithPopup(this.auth, provider);
  }

  async signInGuest(): Promise<void> {
    if (!this.auth) throw new Error('Firebase is not configured yet.');
    this.authError.set(null);
    await signInAnonymously(this.auth);
  }

  async signOutUser(): Promise<void> {
    if (!this.auth) return;
    this.authError.set(null);
    await signOut(this.auth);
  }
}
