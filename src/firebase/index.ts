'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore'

// This interface defines the shape of the object returned by getSdks
interface FirebaseServices {
  firebaseApp: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
}

// IMPORTANT: DO NOT MODIFY THIS FUNCTION
export function initializeFirebase(): FirebaseServices {
  // Check if any Firebase apps have been initialized
  if (!getApps().length) {
    // If not, initialize the default app with the provided config
    initializeApp(firebaseConfig);
  }
  
  // Get the initialized app. This will be the default app.
  const firebaseApp = getApp();
  
  // Return the SDK instances for the app
  return getSdks(firebaseApp);
}

// This function takes a FirebaseApp instance and returns the Auth and Firestore SDKs
export function getSdks(firebaseApp: FirebaseApp): FirebaseServices {
  return {
    firebaseApp,
    auth: getAuth(firebaseApp),
    firestore: getFirestore(firebaseApp)
  };
}


export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './non-blocking-login';
export * from './errors';
export * from './error-emitter';
