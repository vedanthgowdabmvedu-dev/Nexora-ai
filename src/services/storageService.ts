import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, storage } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errors';
import { sanitizeStringLength, validateUploadFiles } from '../utils/validators';

export async function uploadUserFile(userId: string, file: File): Promise<{ downloadURL: string; storagePath: string }> {
  const validationError = validateUploadFiles([{ name: file.name, type: file.type, size: file.size }]);
  if (validationError) {
    throw new Error(validationError);
  }

  const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 180)}`;
  const storagePath = `users/${userId}/uploads/${safeName}`;
  const storageRef = ref(storage, storagePath);

  await uploadBytes(storageRef, file, { contentType: file.type });
  const downloadURL = await getDownloadURL(storageRef);

  const path = 'uploaded_files';
  try {
    await addDoc(collection(db, path), {
      userId,
      fileName: sanitizeStringLength(file.name, 240),
      mimeType: sanitizeStringLength(file.type || 'application/octet-stream', 120),
      size: file.size,
      downloadURL: sanitizeStringLength(downloadURL, 2048),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return { downloadURL, storagePath };
}
