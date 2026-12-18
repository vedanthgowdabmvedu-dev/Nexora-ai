import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildConversationTitle,
  computeQuotaState,
  formatFileSize,
  getTodayDateKey,
  mapAuthErrorMessage,
  validateEmailAddress,
  validateSignupForm,
  validateUploadFiles,
} from './validators';

test('buildConversationTitle trims whitespace and truncates cleanly', () => {
  assert.equal(buildConversationTitle('   '), 'New Conversation');
  assert.equal(buildConversationTitle('  Explain   quicksort  '), 'Explain quicksort');
  const long = 'Write a complete distributed consensus raft implementation in TypeScript with tests';
  const title = buildConversationTitle(long);
  assert.equal(title.endsWith('...'), true);
  assert.equal(title.length <= 56, true);
});

test('validateEmailAddress enforces format and required value', () => {
  assert.equal(validateEmailAddress(''), 'Please enter your email address.');
  assert.equal(validateEmailAddress('invalid'), 'Please enter a valid email address.');
  assert.equal(validateEmailAddress('engineer@nexora.ai'), null);
});

test('validateSignupForm enforces name, email, length, and match', () => {
  assert.ok(validateSignupForm({ name: 'A', email: 'a@b.com', password: 'password1', confirmPassword: 'password1' }));
  assert.ok(validateSignupForm({ name: 'Ada', email: 'a@b.com', password: 'short', confirmPassword: 'short' }));
  assert.ok(validateSignupForm({ name: 'Ada', email: 'a@b.com', password: 'password1', confirmPassword: 'password2' }));
  assert.equal(validateSignupForm({ name: 'Ada Lovelace', email: 'ada@nexora.ai', password: 'password1', confirmPassword: 'password1' }), null);
});

test('validateUploadFiles checks count, MIME type, empty files, and size', () => {
  assert.equal(validateUploadFiles([{ name: 'doc.pdf', type: 'application/pdf', size: 1024 }]), null);
  assert.ok(validateUploadFiles([{ name: 'run.exe', type: 'application/x-msdownload', size: 100 }]));
  assert.ok(validateUploadFiles([{ name: 'empty.txt', type: 'text/plain', size: 0 }]));
  assert.ok(validateUploadFiles([{ name: 'huge.pdf', type: 'application/pdf', size: 20 * 1024 * 1024 }]));
  assert.ok(
    validateUploadFiles([
      { name: '1.png', type: 'image/png', size: 10 },
      { name: '2.png', type: 'image/png', size: 10 },
      { name: '3.png', type: 'image/png', size: 10 },
      { name: '4.png', type: 'image/png', size: 10 },
    ])
  );
});

test('computeQuotaState tracks remaining counts and exceeded thresholds', () => {
  const free = computeQuotaState('free', 15);
  assert.equal(free.limit, 30);
  assert.equal(free.remaining, 15);
  assert.equal(free.percentUsed, 50);
  assert.equal(free.exceeded, false);

  const maxed = computeQuotaState('free', 45);
  assert.equal(maxed.remaining, 0);
  assert.equal(maxed.percentUsed, 100);
  assert.equal(maxed.exceeded, true);
});

test('formatFileSize and getTodayDateKey format cleanly', () => {
  assert.equal(formatFileSize(500), '500 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(2 * 1024 * 1024), '2.0 MB');
  assert.equal(getTodayDateKey(new Date('2026-12-18T12:00:00Z')), '2026-12-18');
});

test('mapAuthErrorMessage translates Firebase error codes into actionable text', () => {
  assert.ok(mapAuthErrorMessage('Firebase: Error (auth/operation-not-allowed).').includes('Google'));
  assert.ok(mapAuthErrorMessage('Firebase: Error (auth/invalid-credential).').includes('Invalid email or password'));
});
