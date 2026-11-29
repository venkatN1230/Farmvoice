import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LANGUAGES,
  TRANSLATIONS,
  buildSystemInstruction,
  createConversation,
  deriveConversationTitle,
  formatConversationDate,
  loadStoredConversations,
  removeConversation,
  saveStoredConversations,
  stripMarkdownForSpeech,
  upsertConversation,
} from './farmvoice';

test('all 6 required Indian and English languages are configured with complete translations', () => {
  const codes = LANGUAGES.map((l) => l.code);
  assert.deepEqual(codes, ['ml', 'ta', 'te', 'kn', 'hi', 'en']);
  for (const code of codes) {
    const t = TRANSLATIONS[code];
    assert.ok(t.welcomeTitle.length > 0, `missing welcomeTitle for ${code}`);
    assert.ok(t.suggestedQuestions.length >= 4, `missing suggestedQuestions for ${code}`);
    assert.ok(t.micTapToSpeak.length > 0, `missing micTapToSpeak for ${code}`);
    assert.ok(t.priceDisclaimerDefault.length > 0, `missing priceDisclaimerDefault for ${code}`);
    assert.ok(t.quickTipsTitle.length > 0, `missing quickTipsTitle for ${code}`);
    assert.ok(t.quickTipsSubtitle.length > 0, `missing quickTipsSubtitle for ${code}`);
    assert.ok(t.quickTips.length >= 4, `missing quickTips for ${code}`);
  }
});

test('stripMarkdownForSpeech removes markdown syntax cleanly', () => {
  const input = '**Centrifugal Pump**\n* Good for open wells\n# Head: 25 feet';
  const result = stripMarkdownForSpeech(input);
  assert.equal(result, 'Centrifugal Pump Good for open wells Head: 25 feet');
});

test('buildSystemInstruction enforces Malayalam output and one-question-at-a-time rule in advisor mode', () => {
  const prompt = buildSystemInstruction('ml', 'advisor');
  assert.match(prompt, /Malayalam/);
  assert.match(prompt, /ONE relevant question at a time/i);
  assert.match(prompt, /Water source/);
  assert.match(prompt, /Approximate budget/i);
});

test('buildSystemInstruction includes strict safety guardrails in maintenance mode', () => {
  const prompt = buildSystemInstruction('ta', 'maintenance');
  assert.match(prompt, /Tamil/);
  assert.match(prompt, /Never invent model-specific/i);
  assert.match(prompt, /Never recommend dangerous DIY repairs/i);
});

test('conversation lifecycle helpers create, derive title, upsert, and remove properly', () => {
  const conv = createConversation('ml', 'advisor', 'Hello farmer');
  assert.equal(conv.language, 'ml');
  assert.equal(conv.mode, 'advisor');
  assert.equal(conv.messages.length, 1);

  const withUser = {
    ...conv,
    updatedAt: conv.updatedAt + 1000,
    messages: [
      ...conv.messages,
      {
        id: 'u1',
        role: 'user' as const,
        text: 'I need a water pump for my two-acre field.',
        timestamp: Date.now(),
      },
    ],
  };

  const title = deriveConversationTitle(withUser.messages, 'ml', 'advisor');
  assert.equal(title, 'I need a water pump for my two-acre field.');

  const list1 = upsertConversation([], conv);
  const list2 = upsertConversation(list1, withUser);
  assert.equal(list2.length, 1);
  assert.equal(list2[0].messages.length, 2);

  const afterDelete = removeConversation(list2, conv.id);
  assert.equal(afterDelete.length, 0);
});

test('localStorage persistence safely loads and saves valid conversations and ignores corrupt JSON', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  const conv = createConversation('en', 'understand', 'Ask anything');
  saveStoredConversations(mockStorage, [conv]);
  const loaded = loadStoredConversations(mockStorage);
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].id, conv.id);

  store.set('farmvoice_conversations_v1', '{broken-json');
  assert.deepEqual(loadStoredConversations(mockStorage), []);
});

test('formatConversationDate returns localized Today and Yesterday labels', () => {
  const now = new Date('2026-11-28T14:00:00Z').getTime();
  assert.equal(formatConversationDate(now - 3600_000, 'en', now), 'Today');
  assert.equal(formatConversationDate(now - 24 * 3600_000, 'en', now), 'Yesterday');
  assert.equal(formatConversationDate(now, 'ml', now), 'ഇന്ന്');
});
