import { Alert } from 'react-native';
import { router } from 'expo-router';

import { deleteAccount, purgeImportedData } from '@/services/recovery';

export async function confirmPurgeImportedData(onSuccess?: () => Promise<void>) {
  const result = await purgeImportedData();
  if (!result?.purged) {
    throw new Error('The server did not confirm deletion.');
  }
  if (onSuccess) {
    await onSuccess();
  }
}

export async function confirmDeleteAccount(signOut: () => Promise<void>) {
  const result = await deleteAccount();
  if (!result?.deleted) {
    throw new Error('The server did not confirm account deletion.');
  }
  await signOut();
  router.replace('/auth');
}

export function showPurgeSuccessAlert() {
  Alert.alert('Imported data deleted', 'OWEVIA removed your stored messages, recoveries, scans, activity, and chat history.');
}

export function showDeleteAccountSuccessAlert() {
  Alert.alert('Account deleted', 'Your OWEVIA account and associated data have been permanently removed.');
}
