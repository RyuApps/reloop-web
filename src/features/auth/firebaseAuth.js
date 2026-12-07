/**
 * Firebase 認証の初期化
 */
const firebaseConfig = {
  apiKey: process.env.VUE_APP_FIREBASE_API_KEY,
  authDomain: 'reloop-21508.firebaseapp.com',
  projectId: 'reloop-21508',
  appId: '1:362987247167:web:eff014c3df514348240a8a',
};

let sdkPromise;

export async function getFirebaseAuth() {
  if (!firebaseConfig.apiKey || !firebaseConfig.apiKey.trim()) {
    throw new Error('Missing VUE_APP_FIREBASE_API_KEY');
  }

  if (!sdkPromise) {
    sdkPromise = Promise.all([
      import(/* webpackIgnore: true */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),
      import(/* webpackIgnore: true */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js'),
    ]).then(([appSdk, authSdk]) => ({
      sdk: authSdk,
      auth: authSdk.getAuth(appSdk.initializeApp(firebaseConfig)),
    })).catch((error) => {
      sdkPromise = null;
      throw error;
    });
  }
  return sdkPromise;
}
