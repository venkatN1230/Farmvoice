export type LanguageCode = 'ml' | 'ta' | 'te' | 'kn' | 'hi' | 'en';

export type AssistantMode = 'general' | 'advisor' | 'understand' | 'maintenance';

export type WorkspaceView =
  | 'home'
  | 'chat'
  | 'chatbot'
  | 'live'
  | 'studio'
  | 'scene3d'
  | 'game3d';

export type ChatbotRoleId = 'agronomist' | 'engineer' | 'irrigation' | 'companion';

export type GeminiChatModelId =
  | 'gemini-4-hydrogen'
  | 'gemini-3.1-flash-lite'
  | 'gemini-4-neon'
  | 'gemini-4-carbon';

export type VoiceStatus = 'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking' | 'error';

export interface EquipmentRecommendation {
  categoryName: string;
  simpleExplanation: string;
  keySpecs: string[];
  advantages: string[];
  limitations: string[];
  estimatedPriceRange: string;
  priceNote: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  speechText?: string;
  quickReplies?: string[];
  equipmentCards?: EquipmentRecommendation[];
  safetyNote?: string;
  timestamp: number;
}

export interface ConversationSession {
  id: string;
  title: string;
  language: LanguageCode;
  mode: AssistantMode;
  messages: ChatMessage[];
  updatedAt: number;
  createdAt: number;
}

export interface SpecialistMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  modelUsed?: GeminiChatModelId;
  timestamp: number;
}

export interface SpecialistSession {
  id: string;
  title: string;
  roleId: ChatbotRoleId;
  modelId: GeminiChatModelId;
  messages: SpecialistMessage[];
  updatedAt: number;
  createdAt: number;
}

export interface StudioAssetRecord {
  id: string;
  kind: 'image' | 'video';
  prompt: string;
  model: string;
  aspectRatio: '1:1' | '16:9' | '9:16' | '4:3';
  createdAt: number;
}

export interface LeaderboardRecord {
  id: string;
  ownerId: string;
  playerName: string;
  score: number;
  level: number;
  cropsIrrigated: number;
  createdAt: number;
}

export interface LanguageOption {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  bcp47: string;
  shortCode: string;
}

export interface QuickTip {
  category: string;
  title: string;
  tip: string;
}

export interface LocalizedStrings {
  appName: string;
  tagline: string;
  navHome: string;
  navAdvisor: string;
  navUnderstand: string;
  navMaintenance: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  micTapToSpeak: string;
  micListening: string;
  micTranscribing: string;
  micThinking: string;
  micSpeaking: string;
  micStopSpeaking: string;
  micTapToStop: string;
  textInputPlaceholder: string;
  sendButton: string;
  suggestedQuestionsTitle: string;
  suggestedQuestions: { text: string; mode: AssistantMode }[];
  quickTipsTitle: string;
  quickTipsSubtitle: string;
  quickTips: QuickTip[];
  modulesTitle: string;
  moduleAdvisorTitle: string;
  moduleAdvisorDesc: string;
  moduleUnderstandTitle: string;
  moduleUnderstandDesc: string;
  moduleMaintenanceTitle: string;
  moduleMaintenanceDesc: string;
  recentConversationsTitle: string;
  noRecentConversations: string;
  openConversation: string;
  deleteConversationLabel: string;
  backToHome: string;
  newConversation: string;
  autoReadLabel: string;
  listenButton: string;
  stopAudioButton: string;
  modeLabels: Record<AssistantMode, string>;
  micPermissionDenied: string;
  micUnavailable: string;
  apiErrorFallback: string;
  specsLabel: string;
  advantagesLabel: string;
  limitationsLabel: string;
  estimatedPriceLabel: string;
  priceDisclaimerDefault: string;
  safetyNoteLabel: string;
  orTypeBelow: string;
  greetingAdvisor: string;
  greetingUnderstand: string;
  greetingMaintenance: string;
  todayLabel: string;
  yesterdayLabel: string;
}
