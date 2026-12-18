import {
  browserLocalPersistence,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  deleteUser,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  verifyPasswordResetCode,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase/config';

export async function loginWithGoogle() {
  await setPersistence(auth, browserLocalPersistence);
  return signInWithPopup(auth, googleProvider);
}

export async function loginWithEmail(email: string, password: string) {
  await setPersistence(auth, browserLocalPersistence);
  return signInWithEmailAndPassword(auth, email, password);
}

export async function signupWithEmail(name: string, email: string, password: string) {
  await setPersistence(auth, browserLocalPersistence);
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: name });
  await sendEmailVerification(cred.user);
  return cred;
}

export async function requestPasswordReset(email: string) {
  return sendPasswordResetEmail(auth, email);
}

export async function validateResetCode(oobCode: string) {
  return verifyPasswordResetCode(auth, oobCode);
}

export async function applyNewPassword(oobCode: string, newPassword: string) {
  return confirmPasswordReset(auth, oobCode, newPassword);
}

export async function resendVerificationEmail(user: User) {
  return sendEmailVerification(user);
}

export async function updateUserDisplayProfile(user: User, displayName: string, photoURL?: string) {
  return updateProfile(user, { displayName, photoURL: photoURL || undefined });
}

export async function changeUserPassword(user: User, newPassword: string) {
  return updatePassword(user, newPassword);
}

export async function logoutUser() {
  return signOut(auth);
}

export async function deleteUserAccount(user: User) {
  return deleteUser(user);
}
