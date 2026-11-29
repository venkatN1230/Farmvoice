import type { ChatbotRoleId, GeminiChatModelId, LanguageCode } from '../types';
import { getLanguageOption } from './farmvoice';

export interface SpecialistRoleConfig {
  id: ChatbotRoleId;
  label: string;
  subtitle: string;
  defaultModel: GeminiChatModelId;
  systemPrompt: string;
  starterPrompts: string[];
}

export interface GeminiModelOption {
  id: GeminiChatModelId;
  label: string;
  tierLabel: string;
  description: string;
  requiresPaidKey: boolean;
}

export const GEMINI_CHAT_MODELS: GeminiModelOption[] = [
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    tierLabel: 'Balanced Default',
    description: 'Fast, clear general agricultural advice and multi-turn conversation.',
    requiresPaidKey: false,
  },
  {
    id: 'gemini-3.1-flash-lite',
    label: 'Gemini 3.1 Flash-Lite',
    tierLabel: 'Ultra Fast',
    description: 'Rapid answers for quick equipment specs, conversions, and checks.',
    requiresPaidKey: false,
  },
  {
    id: 'gemini-4-neon',
    label: 'Gemini 4 Neon',
    tierLabel: 'Complex Interactive',
    description: 'High-precision math, pump head/HP calculations, and technical diagnostics.',
    requiresPaidKey: true,
  },
  {
    id: 'gemini-4-carbon',
    label: 'Gemini 4 Carbon',
    tierLabel: 'Deep Reasoning',
    description: 'Maximum reasoning depth for multi-acre farm planning and root-cause analysis.',
    requiresPaidKey: true,
  },
];

export const SPECIALIST_ROLES: SpecialistRoleConfig[] = [
  {
    id: 'agronomist',
    label: 'Crop & Soil Agronomist',
    subtitle: 'Seasonal planning, tillage depth, seed spacing, and soil moisture advice.',
    defaultModel: 'gemini-4-hydrogen',
    systemPrompt:
      'You are a patient Indian agricultural agronomist. Give practical, clear, field-tested advice on tillage depth, soil moisture, crop spacing, and matching implements cleanly without jargon.',
    starterPrompts: [
      'Compare rotavator vs cultivator depth for heavy black cotton soil.',
      'How should I prepare a 3-acre paddy field before monsoon transplanting?',
    ],
  },
  {
    id: 'engineer',
    label: 'Machinery Diagnostics Engineer',
    subtitle: 'Engine troubleshooting, PTO sizing, hydraulics, and gearbox diagnostics.',
    defaultModel: 'gemini-4-neon',
    systemPrompt:
      'You are an agricultural mechanical engineer specializing in Indian farm tractors, power tillers, diesel engines, and pumps. Explain mechanical causes step-by-step and highlight safety checks before touching moving parts.',
    starterPrompts: [
      'Calculate PTO power needed for a 6-foot rotavator in clay loam.',
      'My 35 HP tractor emits white smoke on cold start — list safe checks.',
    ],
  },
  {
    id: 'irrigation',
    label: 'Irrigation & Pump Planner',
    subtitle: 'Head-loss math, solar vs grid pumps, drip manifolds, and pipe sizing.',
    defaultModel: 'gemini-4-carbon',
    systemPrompt:
      'You are an irrigation systems designer for small and medium Indian farms. Help calculate total dynamic head, suction lift limits, pipe friction losses, and pump HP sizing clearly.',
    starterPrompts: [
      'Size a pump for a 120 ft borewell feeding 2 acres of drip banana.',
      'Compare 5 HP solar DC submersible vs AC grid pump economics.',
    ],
  },
  {
    id: 'companion',
    label: 'Quick Farm Companion',
    subtitle: 'Everyday farming questions, unit conversions, and brief reminders.',
    defaultModel: 'gemini-3.1-flash-lite',
    systemPrompt:
      'You are a warm, concise everyday farm assistant. Keep replies brief, practical, and easy to skim.',
    starterPrompts: [
      'Convert 2.5 acres into hectares and bigha roughly.',
      'Checklist before storing a sprayer for 3 months.',
    ],
  },
];

export function isValidChatbotRole(role: unknown): role is ChatbotRoleId {
  return (
    typeof role === 'string' &&
    ['agronomist', 'engineer', 'irrigation', 'companion'].includes(role)
  );
}

export function isValidGeminiChatModel(model: unknown): model is GeminiChatModelId {
  return (
    typeof model === 'string' &&
    ['gemini-4-hydrogen', 'gemini-3.1-flash-lite', 'gemini-4-neon', 'gemini-4-carbon'].includes(
      model,
    )
  );
}

export function getSpecialistRole(roleId: ChatbotRoleId): SpecialistRoleConfig {
  return SPECIALIST_ROLES.find((r) => r.id === roleId) ?? SPECIALIST_ROLES[0];
}

export function buildSpecialistSystemInstruction(
  roleId: ChatbotRoleId,
  language: LanguageCode,
): string {
  const role = getSpecialistRole(roleId);
  const lang = getLanguageOption(language);
  return `${role.systemPrompt}
Always respond in ${lang.englishName} (${lang.nativeName}) using clean, everyday language unless the user writes in another language. If technical terms are needed, explain them simply. Never invent model-specific torque or repair specs when uncertain.`;
}

export function isPaidTierGeminiModel(modelId: GeminiChatModelId): boolean {
  const found = GEMINI_CHAT_MODELS.find((m) => m.id === modelId);
  return Boolean(found?.requiresPaidKey);
}
