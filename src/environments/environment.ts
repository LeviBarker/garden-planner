export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export const environment = {
  production: false,
  /**
   * Replace these placeholder values with your Firebase Web App config from:
   *   npx -y firebase-tools@latest apps:sdkconfig WEB <APP_ID> --project <PROJECT_ID>
   *
   * When placeholder values are detected, Verdant automatically runs in
   * Local Demo Mode backed by localStorage so you can explore every feature right away.
   */
  firebase: {
    apiKey: 'YOUR_FIREBASE_API_KEY',
    authDomain: 'your-firebase-project-id.firebaseapp.com',
    projectId: 'your-firebase-project-id',
    storageBucket: 'your-firebase-project-id.firebasestorage.app',
    messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
    appId: 'YOUR_FIREBASE_APP_ID',
  } as FirebaseWebConfig,
};

export function isFirebaseConfigured(config: FirebaseWebConfig = environment.firebase): boolean {
  return Boolean(
    config.apiKey &&
      config.projectId &&
      !config.apiKey.startsWith('YOUR_') &&
      config.projectId !== 'your-firebase-project-id'
  );
}
