import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errors';
import type {
  AIToolId,
  ChatMessage,
  Conversation,
  ProjectWorkspace,
  ThemeMode,
  ThinkingLevel,
  UploadedFileRecord,
  UsageRecord,
  UserPreferences,
  UserProfile,
} from '../types';
import { getTodayDateKey, sanitizeStringLength } from '../utils/validators';

export async function upsertUserProfile(input: {
  userId: string;
  displayName: string;
  email: string;
  photoURL?: string;
  focusArea?: string;
  onboardingCompleted?: boolean;
}): Promise<void> {
  const path = `users/${input.userId}`;
  try {
    const ref = doc(db, 'users', input.userId);
    const snap = await getDoc(ref);
    const safeName = sanitizeStringLength(input.displayName || 'NEXORA User', 120) || 'NEXORA User';
    const safeEmail = sanitizeStringLength(input.email || '', 254);

    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        userId: input.userId,
        displayName: safeName,
        email: safeEmail,
        plan: 'free',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (input.photoURL) payload.photoURL = sanitizeStringLength(input.photoURL, 2048);
      if (input.focusArea) payload.focusArea = sanitizeStringLength(input.focusArea, 80);
      if (input.onboardingCompleted !== undefined) payload.onboardingCompleted = input.onboardingCompleted;
      await setDoc(ref, payload);
    } else {
      const updates: Record<string, unknown> = {
        displayName: safeName,
        updatedAt: serverTimestamp(),
      };
      if (input.photoURL !== undefined) updates.photoURL = sanitizeStringLength(input.photoURL, 2048);
      if (input.focusArea !== undefined) updates.focusArea = sanitizeStringLength(input.focusArea, 80);
      if (input.onboardingCompleted !== undefined) updates.onboardingCompleted = input.onboardingCompleted;
      await updateDoc(ref, updates);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const path = `users/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getUserPreferences(userId: string): Promise<UserPreferences> {
  const path = `preferences/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'preferences', userId));
    if (snap.exists()) return snap.data() as UserPreferences;
    return {
      userId,
      theme: 'dark',
      emailNotifications: true,
      saveHistory: true,
      defaultModel: 'gemini-4-hydrogen',
      thinkingLevel: 'medium',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserPreferences(
  userId: string,
  prefs: {
    theme: ThemeMode;
    emailNotifications: boolean;
    saveHistory: boolean;
    defaultModel: string;
    thinkingLevel: ThinkingLevel;
  }
): Promise<void> {
  const path = `preferences/${userId}`;
  try {
    const ref = doc(db, 'preferences', userId);
    await setDoc(ref, {
      userId,
      theme: prefs.theme,
      emailNotifications: prefs.emailNotifications,
      saveHistory: prefs.saveHistory,
      defaultModel: sanitizeStringLength(prefs.defaultModel || 'gemini-4-hydrogen', 80),
      thinkingLevel: prefs.thinkingLevel,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createConversation(
  userId: string,
  title: string,
  modelId: string,
  tool: AIToolId,
  projectId?: string | null
): Promise<string> {
  const path = 'conversations';
  try {
    const ref = await addDoc(collection(db, path), {
      userId,
      title: sanitizeStringLength(title || 'New Conversation', 160) || 'New Conversation',
      modelId: sanitizeStringLength(modelId || 'gemini-4-hydrogen', 80),
      tool,
      projectId: projectId || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listConversations(userId: string, maxItems = 50): Promise<Conversation[]> {
  const path = 'conversations';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      orderBy('updatedAt', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Conversation, 'id'>) }));
  } catch (error) {
    // Fallback without orderBy if composite index is still building
    try {
      const fallbackQ = query(collection(db, path), where('userId', '==', userId), limit(maxItems));
      const snap = await getDocs(fallbackQ);
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Conversation, 'id'>) }));
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, path);
    }
  }
}

export async function renameConversation(conversationId: string, title: string): Promise<void> {
  const path = `conversations/${conversationId}`;
  try {
    await updateDoc(doc(db, 'conversations', conversationId), {
      title: sanitizeStringLength(title || 'Untitled Conversation', 160) || 'Untitled Conversation',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteConversation(userId: string, conversationId: string): Promise<void> {
  const path = `conversations/${conversationId}`;
  try {
    const msgsQuery = query(
      collection(db, 'messages'),
      where('userId', '==', userId),
      where('conversationId', '==', conversationId),
      limit(200)
    );
    const msgSnap = await getDocs(msgsQuery);
    const batch = writeBatch(db);
    msgSnap.docs.forEach((m) => batch.delete(m.ref));
    batch.delete(doc(db, 'conversations', conversationId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addMessage(
  userId: string,
  conversationId: string,
  role: 'user' | 'model',
  content: string,
  attachmentNames: string[] = []
): Promise<string> {
  const path = 'messages';
  try {
    const safeAttachments = attachmentNames.slice(0, 5).map((name) => sanitizeStringLength(name, 240));
    const safeContent = sanitizeStringLength(content, 64000) || '(empty)';
    const msgRef = await addDoc(collection(db, path), {
      userId,
      conversationId,
      role,
      content: safeContent,
      attachmentNames: safeAttachments,
      createdAt: serverTimestamp(),
    });
    const convSnap = await getDoc(doc(db, 'conversations', conversationId));
    if (convSnap.exists()) {
      await updateDoc(doc(db, 'conversations', conversationId), {
        updatedAt: serverTimestamp(),
      });
    }
    return msgRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listMessages(userId: string, conversationId: string): Promise<ChatMessage[]> {
  const path = 'messages';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      where('conversationId', '==', conversationId),
      orderBy('createdAt', 'asc'),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) }));
  } catch {
    try {
      const fallbackQ = query(
        collection(db, path),
        where('userId', '==', userId),
        where('conversationId', '==', conversationId),
        limit(150)
      );
      const snap = await getDocs(fallbackQ);
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) }));
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, path);
    }
  }
}

export async function createProject(
  userId: string,
  name: string,
  description: string,
  modelId: string,
  systemPrompt?: string
): Promise<string> {
  const path = 'projects';
  try {
    const payload: Record<string, unknown> = {
      userId,
      name: sanitizeStringLength(name, 120),
      description: sanitizeStringLength(description, 600),
      modelId: sanitizeStringLength(modelId || 'gemini-4-hydrogen', 80),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (systemPrompt?.trim()) {
      payload.systemPrompt = sanitizeStringLength(systemPrompt, 4000);
    }
    const ref = await addDoc(collection(db, path), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listProjects(userId: string): Promise<ProjectWorkspace[]> {
  const path = 'projects';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProjectWorkspace, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteProject(projectId: string): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listUploadedFiles(userId: string): Promise<UploadedFileRecord[]> {
  const path = 'uploaded_files';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UploadedFileRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getTodayUsageRecord(userId: string): Promise<UsageRecord | null> {
  const dateKey = getTodayDateKey();
  const docId = `${userId}_${dateKey}`;
  const path = `usage_records/${docId}`;
  try {
    const snap = await getDoc(doc(db, 'usage_records', docId));
    return snap.exists() ? (snap.data() as UsageRecord) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function incrementDailyUsage(userId: string, action: AIToolId): Promise<number> {
  const dateKey = getTodayDateKey();
  const docId = `${userId}_${dateKey}`;
  const path = `usage_records/${docId}`;
  try {
    const ref = doc(db, 'usage_records', docId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        userId,
        date: dateKey,
        count: 1,
        lastAction: action,
        updatedAt: serverTimestamp(),
      });
      return 1;
    }
    const nextCount = Number((snap.data() as UsageRecord).count || 0) + 1;
    await updateDoc(ref, {
      count: nextCount,
      lastAction: action,
      updatedAt: serverTimestamp(),
    });
    return nextCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createSupportTicket(userId: string, subject: string, message: string): Promise<string> {
  const path = 'support_tickets';
  try {
    const ref = await addDoc(collection(db, path), {
      userId,
      subject: sanitizeStringLength(subject, 160),
      message: sanitizeStringLength(message, 4000),
      status: 'open',
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAllUserData(userId: string): Promise<void> {
  const collectionsToClear = ['conversations', 'messages', 'projects', 'uploaded_files', 'support_tickets'];
  for (const colName of collectionsToClear) {
    try {
      const q = query(collection(db, colName), where('userId', '==', userId), limit(200));
      const snap = await getDocs(q);
      if (snap.empty) continue;
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    } catch {
      // Best-effort cleanup before auth deletion
    }
  }
  await deleteDoc(doc(db, 'preferences', userId)).catch(() => null);
  await deleteDoc(doc(db, 'users', userId)).catch(() => null);
}
