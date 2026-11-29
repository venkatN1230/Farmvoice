import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSpecialistSystemInstruction,
  getSpecialistRole,
  isPaidTierGeminiModel,
  isValidChatbotRole,
  isValidGeminiChatModel,
} from './chatbotModels.ts';

test('validates specialist chatbot roles and Gemini 4 / 3.1 models', () => {
  assert.equal(isValidChatbotRole('agronomist'), true);
  assert.equal(isValidChatbotRole('irrigation'), true);
  assert.equal(isValidChatbotRole('unknown'), false);

  assert.equal(isValidGeminiChatModel('gemini-4-hydrogen'), true);
  assert.equal(isValidGeminiChatModel('gemini-3.1-flash-lite'), true);
  assert.equal(isValidGeminiChatModel('gemini-4-neon'), true);
  assert.equal(isValidGeminiChatModel('gemini-4-carbon'), true);
  assert.equal(isValidGeminiChatModel('gemini-1.5-pro'), false);
});

test('marks paid-tier Gemini models accurately and builds localized system instruction', () => {
  assert.equal(isPaidTierGeminiModel('gemini-4-hydrogen'), false);
  assert.equal(isPaidTierGeminiModel('gemini-3.1-flash-lite'), false);
  assert.equal(isPaidTierGeminiModel('gemini-4-neon'), true);
  assert.equal(isPaidTierGeminiModel('gemini-4-carbon'), true);

  const role = getSpecialistRole('irrigation');
  assert.equal(role.id, 'irrigation');
  const prompt = buildSpecialistSystemInstruction('engineer', 'ml');
  assert.match(prompt, /Malayalam/);
  assert.match(prompt, /tractors/i);
});
