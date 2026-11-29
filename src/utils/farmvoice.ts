import type {
  AssistantMode,
  ChatMessage,
  ConversationSession,
  LanguageCode,
  LanguageOption,
  LocalizedStrings,
} from '../types';

export const LANGUAGES: LanguageOption[] = [
  { code: 'ml', nativeName: 'മലയാളം', englishName: 'Malayalam', bcp47: 'ml-IN', shortCode: 'ML' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil', bcp47: 'ta-IN', shortCode: 'TA' },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu', bcp47: 'te-IN', shortCode: 'TE' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', bcp47: 'kn-IN', shortCode: 'KN' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', bcp47: 'hi-IN', shortCode: 'HI' },
  { code: 'en', nativeName: 'English', englishName: 'English', bcp47: 'en-IN', shortCode: 'EN' },
];

export const TRANSLATIONS: Record<LanguageCode, LocalizedStrings> = {
  ml: {
    appName: 'FarmVoice',
    tagline: 'നിങ്ങളുടെ ഭാഷയിൽ കാർഷിക യന്ത്ര സഹായി',
    navHome: 'ഹോം',
    navAdvisor: 'യന്ത്ര തിരഞ്ഞെടുപ്പ്',
    navUnderstand: 'യന്ത്രം മനസ്സിലാക്കാം',
    navMaintenance: 'പരിപാലനം',
    welcomeTitle: 'നമസ്കാരം, കർഷക സുഹൃത്തേ',
    welcomeSubtitle: 'കൃഷി യന്ത്രങ്ങൾ തിരഞ്ഞെടുക്കാനും പ്രവർത്തിപ്പിക്കാനും പരിപാലിക്കാനും നിങ്ങളുടെ ഭാഷയിൽ സംസാരിക്കൂ.',
    micTapToSpeak: 'സംസാരിക്കാൻ തൊടുക',
    micListening: 'ശ്രദ്ധിക്കുന്നു... നിർത്താൻ തൊടുക',
    micTranscribing: 'ശബ്ദം മനസ്സിലാക്കുന്നു...',
    micThinking: 'മറുപടി തയ്യാറാക്കുന്നു...',
    micSpeaking: 'ശബ്ദത്തിൽ വായിക്കുന്നു...',
    micStopSpeaking: 'വായന നിർത്തുക',
    micTapToStop: 'നിർത്താൻ തൊടുക',
    textInputPlaceholder: 'അല്ലെങ്കിൽ ഇവിടെ ടൈപ്പ് ചെയ്യുക...',
    sendButton: 'അയക്കുക',
    suggestedQuestionsTitle: 'ചോദിച്ചു തുടങ്ങാം',
    suggestedQuestions: [
      { text: 'എന്റെ രണ്ട് ഏക്കർ കൃഷിയിടത്തിലേക്ക് ഒരു വാട്ടർ പമ്പ് വേണം.', mode: 'advisor' },
      { text: 'ട്രാക്ടറിൽ എച്ച്.പി (HP) എന്ന് പറയുന്നത് എന്താണ്?', mode: 'understand' },
      { text: 'ഡീസൽ പമ്പ് പെട്ടെന്ന് ചൂടാകുന്നത് എന്തുകൊണ്ട്?', mode: 'maintenance' },
      { text: 'പവർ ടില്ലർ ഉപയോഗിക്കുമ്പോൾ ശ്രദ്ധിക്കേണ്ട കാര്യങ്ങൾ എന്തൊക്കെയാണ്?', mode: 'maintenance' },
    ],
    modulesTitle: 'സഹായ വിഭാഗങ്ങൾ',
    moduleAdvisorTitle: 'യന്ത്ര തിരഞ്ഞെടുപ്പ് സഹായി',
    moduleAdvisorDesc: 'നിങ്ങളുടെ കൃഷിയിടത്തിനും ബജറ്റിനും അനുയോജ്യമായ യന്ത്രം ഓരോ ചോദ്യമായി ചോദിച്ചു കണ്ടെത്താം.',
    moduleUnderstandTitle: 'യന്ത്രം ലളിതമായി മനസ്സിലാക്കാം',
    moduleUnderstandDesc: 'ഹോഴ്സ് പവർ, എൻജിൻ തരങ്ങൾ, പമ്പിന്റെ പ്രവർത്തനം എന്നിവ ലളിതമായ ഉദാഹരണങ്ങളിലൂടെ.',
    moduleMaintenanceTitle: 'പ്രവർത്തനവും പരിപാലനവും',
    moduleMaintenanceDesc: 'സുരക്ഷിതമായ ഉപയോഗം, ദൈനംദിന പരിശോധനകൾ, സാധാരണ തകരാറുകൾക്കുള്ള പരിഹാരം.',
    recentConversationsTitle: 'മുൻ സംഭാഷണങ്ങൾ',
    noRecentConversations: 'മുൻ സംഭാഷണങ്ങൾ ഇല്ല. മൈക്രോഫോൺ അമർത്തി സംസാരിച്ചു തുടങ്ങൂ.',
    openConversation: 'തുറക്കുക',
    deleteConversationLabel: 'സംഭാഷണം നീക്കം ചെയ്യുക',
    backToHome: 'ഹോമിലേക്ക്',
    newConversation: 'പുതിയ സംഭാഷണം',
    autoReadLabel: 'ഉത്തരം വായിച്ചു കേൾപ്പിക്കുക',
    listenButton: 'കേൾക്കുക',
    stopAudioButton: 'നിർത്തുക',
    modeLabels: {
      general: 'ശബ്ദ സഹായി',
      advisor: 'യന്ത്ര തിരഞ്ഞെടുപ്പ്',
      understand: 'യന്ത്ര വിശദീകരണം',
      maintenance: 'പ്രവർത്തനവും പരിപാലനവും',
    },
    micPermissionDenied: 'മൈക്രോഫോൺ അനുമതി ലഭിച്ചില്ല. ബ്രൗസർ സെറ്റിംഗ്സിൽ മൈക്രോഫോൺ അനുവദിക്കുക, അല്ലെങ്കിൽ താഴെ ടൈപ്പ് ചെയ്യുക.',
    micUnavailable: 'ഈ ഉപകരണത്തിൽ ശബ്ദ റെക്കോർഡിംഗ് ലഭ്യമല്ല. താഴെ ടൈപ്പ് ചെയ്ത് സംസാരിക്കാം.',
    apiErrorFallback: 'മറുപടി ലഭിക്കുന്നതിൽ ചെറിയ തടസ്സം നേരിട്ടു. ദയവായി വീണ്ടും ശ്രമിക്കുക.',
    specsLabel: 'പ്രധാന സവിശേഷതകൾ',
    advantagesLabel: 'ഗുണങ്ങൾ',
    limitationsLabel: 'പരിമിതികൾ',
    estimatedPriceLabel: 'ഏകദേശ വില',
    priceDisclaimerDefault: 'ഏകദേശ വിപണി വിലയാണ്; ബ്രാൻഡും സബ്‌സിഡിയും അനുസരിച്ച് വില മാറാം.',
    safetyNoteLabel: 'സുരക്ഷാ നിർദ്ദേശം',
    orTypeBelow: 'അല്ലെങ്കിൽ എഴുതി ചോദിക്കുക',
    greetingAdvisor: 'തീർച്ചയായും സഹായിക്കാം! നിങ്ങളുടെ കൃഷിയിടത്തിന് അനുയോജ്യമായ യന്ത്രം തിരഞ്ഞെടുക്കാൻ എനിക്ക് ചില കാര്യങ്ങൾ അറിയണം. ഏത് യന്ത്രമാണ് നിങ്ങൾക്ക് വേണ്ടത്, നിങ്ങളുടെ സ്ഥലം എത്ര ഏക്കറാണ്?',
    greetingUnderstand: 'ലളിതമായി പറഞ്ഞുതരാം! ഏത് യന്ത്രത്തെക്കുറിച്ചോ സാങ്കേതിക വാക്കിനെക്കുറിച്ചോ ആണ് നിങ്ങൾക്ക് അറിയേണ്ടത്?',
    greetingMaintenance: 'സുരക്ഷിതമായ ഉപയോഗവും പരിപാലനവും പ്രധാനമാണ്. ഏത് യന്ത്രത്തിന്റെ പ്രവർത്തനമോ പ്രശ്നമോ ആണ് നിങ്ങൾക്ക് പരിശോധിക്കേണ്ടത്?',
    todayLabel: 'ഇന്ന്',
    yesterdayLabel: 'ഇന്നലെ',
    quickTipsTitle: 'വേഗത്തിലുള്ള പരിപാലന നിർദ്ദേശങ്ങൾ',
    quickTipsSubtitle: 'ഇന്റർനെറ്റ് ഇല്ലാത്തപ്പോഴും കാത്തിരിക്കുമ്പോഴും പ്രയോജനപ്പെടുന്ന അടിസ്ഥാന വിവരങ്ങൾ.',
    quickTips: [
      {
        category: 'വാട്ടർ പമ്പ്',
        title: 'വെള്ളമില്ലാതെ പമ്പ് പ്രവർത്തിപ്പിക്കരുത്',
        tip: 'സെൻട്രിഫ്യൂഗൽ പമ്പ് സ്റ്റാർട്ട് ചെയ്യുന്നതിന് മുൻപ് ഫുട്ട് വാൽവും പൈപ്പും വെള്ളം നിറച്ചിട്ടുണ്ടോ എന്ന് ഉറപ്പാക്കുക; ഡ്രൈ റൺ സീൽ നശിപ്പിക്കും.',
      },
      {
        category: 'എൻജിൻ & ഫിൽറ്റർ',
        title: 'എയർ ഫിൽറ്റർ പതിവായി വൃത്തിയാക്കുക',
        tip: 'പൊടി നിറഞ്ഞ പാടത്ത് പണിയെടുത്ത ശേഷം ട്രാക്ടറിന്റെയോ ടില്ലറിന്റെയോ എയർ ഫിൽറ്റർ പരിശോധിക്കുന്നത് എൻജിൻ ചൂടാകുന്നതും ഇന്ധനച്ചെലവും കുറയ്ക്കും.',
      },
      {
        category: 'വൈദ്യുതി സുരക്ഷ',
        title: 'എർത്തിംഗും ELCB സ്വിച്ചും ഉറപ്പാക്കുക',
        tip: 'വൈദ്യുതി പമ്പ് സ്റ്റാർട്ടറുകളിൽ കൃത്യമായ എർത്തിംഗും ELCB/RCCB സുരക്ഷാ സ്വിച്ചും ഉപയോഗിക്കുക; നനഞ്ഞ കൈകൊണ്ട് സ്വിച്ചിൽ തൊടരുത്.',
      },
      {
        category: 'സ്പ്രെയർ പരിപാലനം',
        title: 'ഉപയോഗ ശേഷം ശുദ്ധജലത്തിൽ കഴുകുക',
        tip: 'കീടനാശിനി തളിച്ച ഉടൻ സ്പ്രെയർ ടാങ്കും നോസിലും ശുദ്ധജലം ഒഴിച്ച് കഴുകിയാൽ നോസിൽ അടഞ്ഞുപോകുന്നതും തുരുമ്പും ഒഴിവാക്കാം.',
      },
    ],
  },
  ta: {
    appName: 'FarmVoice',
    tagline: 'உங்கள் மொழியில் வேளாண் இயந்திர வழிகாட்டி',
    navHome: 'முகப்பு',
    navAdvisor: 'இயந்திர ஆலோசகர்',
    navUnderstand: 'இயந்திர விளக்கம்',
    navMaintenance: 'பராமரிப்பு',
    welcomeTitle: 'வணக்கம், விவசாய நண்பரே',
    welcomeSubtitle: 'விவசாய இயந்திரங்களைத் தேர்வு செய்யவும், இயக்கவும், பராமரிக்கவும் உங்கள் மொழியில் பேசுங்கள்.',
    micTapToSpeak: 'பேச அழுத்தவும்',
    micListening: 'கேட்கிறது... நிறுத்த அழுத்தவும்',
    micTranscribing: 'குரலைப் புரிந்துகொள்கிறது...',
    micThinking: 'பதில் தயாராகிறது...',
    micSpeaking: 'குரலில் படிக்கிறது...',
    micStopSpeaking: 'படிப்பதை நிறுத்து',
    micTapToStop: 'நிறுத்த அழுத்தவும்',
    textInputPlaceholder: 'அல்லது இங்கே தட்டச்சு செய்யவும்...',
    sendButton: 'அனுப்பு',
    suggestedQuestionsTitle: 'கேட்டுத் தொடங்கலாம்',
    suggestedQuestions: [
      { text: 'எனது இரண்டு ஏக்கர் நிலத்திற்கு ஒரு தண்ணீர் பம்ப் தேவை.', mode: 'advisor' },
      { text: 'டிராக்டரில் HP (குதிரைத்திறன்) என்றால் என்ன?', mode: 'understand' },
      { text: 'டீசல் பம்ப் ஏன் அதிகம் சூடாகிறது?', mode: 'maintenance' },
      { text: 'பவர் டில்லர் ஓட்டும்போது கவனிக்க வேண்டியவை என்ன?', mode: 'maintenance' },
    ],
    modulesTitle: 'உதவிப் பிரிவுகள்',
    moduleAdvisorTitle: 'இயந்திர தேர்வு ஆலோசகர்',
    moduleAdvisorDesc: 'உங்கள் நிலம் மற்றும் பட்ஜெட்டிற்கு ஏற்ற இயந்திரத்தை ஒரு கேள்வியாகக் கேட்டுத் தேர்வு செய்யுங்கள்.',
    moduleUnderstandTitle: 'இயந்திரத்தை எளிமையாக அறியுங்கள்',
    moduleUnderstandDesc: 'குதிரைத்திறன், என்ஜின் வகைகள் மற்றும் பம்ப் செயல்பாடுகளை எளிய உதாரணங்களுடன் புரிந்துகொள்ளுங்கள்.',
    moduleMaintenanceTitle: 'இயக்கம் மற்றும் பராமரிப்பு',
    moduleMaintenanceDesc: 'பாதுகாப்பான இயக்கம், தினசரி பராமரிப்பு மற்றும் சிறிய பழுதுகளைத் தவிர்க்கும் வழிகள்.',
    recentConversationsTitle: 'சமீபத்திய உரையாடல்கள்',
    noRecentConversations: 'சமீபத்திய உரையாடல்கள் இல்லை. மைக்கை அழுத்திப் பேசத் தொடங்குங்கள்.',
    openConversation: 'திற',
    deleteConversationLabel: 'உரையாடலை நீக்கு',
    backToHome: 'முகப்புக்கு',
    newConversation: 'புதிய உரையாடல்',
    autoReadLabel: 'பதிலைச் சத்தமாகப் படி',
    listenButton: 'கேள்',
    stopAudioButton: 'நிறுத்து',
    modeLabels: {
      general: 'குரல் உதவியாளர்',
      advisor: 'இயந்திர ஆலோசகர்',
      understand: 'இயந்திர விளக்கம்',
      maintenance: 'இயக்கம் & பராமரிப்பு',
    },
    micPermissionDenied: 'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. உலாவியில் அனுமதிக்கவும் அல்லது கீழே தட்டச்சு செய்யவும்.',
    micUnavailable: 'இந்த சாதனத்தில் குரல் பதிவு இல்லை. கீழே தட்டச்சு செய்து கேட்கலாம்.',
    apiErrorFallback: 'பதில் பெறுவதில் சிக்கல் ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.',
    specsLabel: 'முக்கிய விவரங்கள்',
    advantagesLabel: 'நன்மைகள்',
    limitationsLabel: 'வரம்புகள்',
    estimatedPriceLabel: 'தோராய விலை',
    priceDisclaimerDefault: 'தோராய சந்தை விலை; பிராண்ட் மற்றும் மானியத்தைப் பொறுத்து மாறுபடும்.',
    safetyNoteLabel: 'பாதுகாப்பு குறிப்பு',
    orTypeBelow: 'அல்லது தட்டச்சு செய்யவும்',
    greetingAdvisor: 'உதவத் தயார்! உங்கள் நிலத்திற்கு ஏற்ற இயந்திரத்தைக் கண்டறிய, உங்களுக்கு எந்த இயந்திரம் தேவை, நிலம் எத்தனை ஏக்கர்?',
    greetingUnderstand: 'எளிமையாக விளக்குகிறேன்! எந்த இயந்திரத்தைப் பற்றி அல்லது தொழில்நுட்பச் சொல்லைப் பற்றித் தெரிந்துகொள்ள விரும்புகிறீர்கள்?',
    greetingMaintenance: 'பாதுகாப்பான பராமரிப்பு மிக முக்கியம். எந்த இயந்திரத்தின் செயல்பாடு அல்லது பிரச்சினை குறித்துக் கேட்க விரும்புகிறீர்கள்?',
    todayLabel: 'இன்று',
    yesterdayLabel: 'நேற்று',
    quickTipsTitle: 'விரைவு பராமரிப்பு குறிப்புகள்',
    quickTipsSubtitle: 'இணையம் இல்லாதபோதும் இணைப்புக்காகக் காத்திருக்கும்போதும் பயன்படும் அடிப்படை வழிகாட்டுதல்.',
    quickTips: [
      {
        category: 'தண்ணீர் பம்ப்',
        title: 'தண்ணீர் இல்லாமல் பம்பை இயக்காதீர்கள்',
        tip: 'சென்ட்ரிஃபியூகல் பம்பை இயக்கும் முன் ஃபுட் வால்வ் மற்றும் குழாயில் தண்ணீர் நிரம்பியுள்ளதா எனச் சரிபார்க்கவும்.',
      },
      {
        category: 'என்ஜின் & ஃபில்டர்',
        title: 'ஏர் ஃபில்டரை அடிக்கடி சுத்தம் செய்யவும்',
        tip: 'வயலில் வேலை செய்த பிறகு டிராக்டர் அல்லது பவர் டில்லர் ஏர் ஃபில்டரில் உள்ள தூசியை நீக்கினால் என்ஜின் சூடாகாது.',
      },
      {
        category: 'மின் பாதுகாப்பு',
        title: 'எர்த் மற்றும் ELCB சுவிட்ச் அவசியம்',
        tip: 'மின்சார பம்ப் ஸ்டார்ட்டர்களில் சரியான எர்த்திங் மற்றும் ELCB பாதுகாப்பு சுவிட்ச் இருக்க வேண்டும்; ஈரக் கையால் தொடாதீர்கள்.',
      },
      {
        category: 'தெளிப்பான்',
        title: 'பயன்படுத்திய பின் சுத்தமான நீரில் கழுவவும்',
        tip: 'மருந்து தெளித்தவுடன் ஸ்பிரேயர் டேங்க் மற்றும் நாசில்களை சுத்தமான தண்ணீரால் கழுவினால் அடைப்பு ஏற்படாது.',
      },
    ],
  },
  te: {
    appName: 'FarmVoice',
    tagline: 'మీ భాషలో వ్యవసాయ యంత్రాల సహాయకుడు',
    navHome: 'హోమ్',
    navAdvisor: 'యంత్ర సలహాదారు',
    navUnderstand: 'యంత్రం వివరణ',
    navMaintenance: 'నిర్వహణ',
    welcomeTitle: 'నమస్కారం, రైతు మిత్రమా',
    welcomeSubtitle: 'వ్యవసాయ యంత్రాలను ఎంచుకోవడానికి, నడపడానికి మరియు నిర్వహించడానికి మీ భాషలో మాట్లాడండి.',
    micTapToSpeak: 'మాట్లాడటానికి నొక్కండి',
    micListening: 'వింటోంది... ఆపడానికి నొక్కండి',
    micTranscribing: 'మీ మాటను అర్థం చేసుకుంటోంది...',
    micThinking: 'సమాధానం సిద్ధం చేస్తోంది...',
    micSpeaking: 'వాయిస్‌లో చదువుతోంది...',
    micStopSpeaking: 'చదవడం ఆపు',
    micTapToStop: 'ఆపడానికి నొక్కండి',
    textInputPlaceholder: 'లేదా ఇక్కడ టైప్ చేయండి...',
    sendButton: 'పంపు',
    suggestedQuestionsTitle: 'అడిగి ప్రారంభించండి',
    suggestedQuestions: [
      { text: 'నా రెండు ఎకరాల పొలానికి నీటి పంపు కావాలి.', mode: 'advisor' },
      { text: 'ట్రాక్టర్‌లో HP (హార్స్ పవర్) అంటే ఏమిటి?', mode: 'understand' },
      { text: 'డీజిల్ పంపు త్వరగా ఎందుకు వేడెక్కుతోంది?', mode: 'maintenance' },
      { text: 'పవర్ టిల్లర్ వాడేటప్పుడు తీసుకోవాల్సిన జాగ్రత్తలు ఏమిటి?', mode: 'maintenance' },
    ],
    modulesTitle: 'సహాయ విభాగాలు',
    moduleAdvisorTitle: 'యంత్ర ఎంపిక సలహాదారు',
    moduleAdvisorDesc: 'మీ పొలం మరియు బడ్జెట్‌కు తగిన యంత్రాన్ని ఒకొక్క ప్రశ్న ద్వారా ఎంచుకోండి.',
    moduleUnderstandTitle: 'యంత్రాన్ని సులభంగా తెలుసుకోండి',
    moduleUnderstandDesc: 'హార్స్ పవర్, ఇంజిన్ రకాలు మరియు పంపు పనితీరును సులభమైన ఉదాహరణలతో అర్థం చేసుకోండి.',
    moduleMaintenanceTitle: 'నడపడం & నిర్వహణ',
    moduleMaintenanceDesc: 'సురక్షితమైన వినియోగం, రోజువారీ తనిఖీలు మరియు సాధారణ సమస్యలకు పరిష్కారాలు.',
    recentConversationsTitle: 'ఇటీవలి సంభాషణలు',
    noRecentConversations: 'ఇటీవలి సంభాషణలు లేవు. మైక్ నొక్కి మాట్లాడటం ప్రారంభించండి.',
    openConversation: 'తెరవండి',
    deleteConversationLabel: 'సంభాషణను తొలగించు',
    backToHome: 'హోమ్‌కు వెళ్ళు',
    newConversation: 'కొత్త సంభాషణ',
    autoReadLabel: 'సమాధానాన్ని వినిపించు',
    listenButton: 'వినండి',
    stopAudioButton: 'ఆపండి',
    modeLabels: {
      general: 'వాయిస్ సహాయకుడు',
      advisor: 'యంత్ర సలహాదారు',
      understand: 'యంత్ర వివరణ',
      maintenance: 'నడపడం & నిర్వహణ',
    },
    micPermissionDenied: 'మైక్రోఫోన్ అనుమతి లేదు. బ్రౌజర్ సెట్టింగ్స్‌లో అనుమతించండి లేదా క్రింద టైప్ చేయండి.',
    micUnavailable: 'ఈ పరికరంలో వాయిస్ రికార్డింగ్ అందుబాటులో లేదు. క్రింద టైప్ చేయండి.',
    apiErrorFallback: 'సమాధానం పొందడంలో సమస్య వచ్చింది. దయచేసి మళ్లీ ప్రయత్నించండి.',
    specsLabel: 'ప్రధాన వివరాలు',
    advantagesLabel: 'లాభాలు',
    limitationsLabel: 'పరిమితులు',
    estimatedPriceLabel: 'అంచనా ధర',
    priceDisclaimerDefault: 'సుమారు మార్కెట్ ధర; బ్రాండ్ మరియు సబ్సిడీని బట్టి మారవచ్చు.',
    safetyNoteLabel: 'భద్రతా సూచన',
    orTypeBelow: 'లేదా టైప్ చేయండి',
    greetingAdvisor: 'తప్పకుండా సహాయం చేస్తాను! మీ పొలానికి సరైన యంత్రం సూచించడానికి, మీకు ఏ యంత్రం కావాలి మరియు పొలం ఎన్ని ఎకరాలు?',
    greetingUnderstand: 'సులభంగా వివరిస్తాను! ఏ యంత్రం లేదా సాంకేతిక పదం గురించి తెలుసుకోవాలనుకుంటున్నారు?',
    greetingMaintenance: 'యంత్రాలను సురక్షితంగా వాడటం చాలా ముఖ్యం. ఏ యంత్రం యొక్క పనితీరు లేదా సమస్య గురించి అడగాలనుకుంటున్నారు?',
    todayLabel: 'ఈరోజు',
    yesterdayLabel: 'నిన్న',
    quickTipsTitle: 'త్వరిత నిర్వహణ చిట్కాలు',
    quickTipsSubtitle: 'ఇంటర్నెట్ లేనప్పుడు లేదా కనెక్ట్ కోసం వేచి ఉన్నప్పుడు ఉపయోగపడే ప్రాథమిక సూచనలు.',
    quickTips: [
      {
        category: 'నీటి పంపు',
        title: 'నీరు లేకుండా పంపు నడపవద్దు',
        tip: 'సెంట్రిఫ్యూగల్ పంపు స్టార్ట్ చేసే ముందు ఫుట్ వాల్వ్ మరియు పైపులో నీరు నింపబడిందో లేదో తనిఖీ చేయండి.',
      },
      {
        category: 'ఇంజిన్ & ఫిల్టర్',
        title: 'ఎయిర్ ఫిల్టర్‌ను శుభ్రంగా ఉంచండి',
        tip: 'దుమ్ము ఉన్న పొలంలో పని చేసిన తర్వాత ట్రాక్టర్ లేదా పవర్ టిల్లర్ ఎయిర్ ఫిల్టర్‌ను శుభ్రం చేస్తే ఇంజిన్ వేడెక్కదు.',
      },
      {
        category: 'విద్యుత్ భద్రత',
        title: 'ఎర్తింగ్ మరియు ELCB స్విచ్ వాడండి',
        tip: 'ఎలక్ట్రిక్ పంపు స్టార్టర్లకు సరైన ఎర్తింగ్, ELCB/RCCB సేఫ్టీ స్విచ్ తప్పనిసరి; తడి చేతులతో స్విచ్‌ను తాకవద్దు.',
      },
      {
        category: 'స్ప్రేయర్ జాగ్రత్త',
        title: 'వాడిన తర్వాత మంచినీటితో కడగండి',
        tip: 'మందు పిచికారీ చేసిన వెంటనే స్ప్రేయర్ ట్యాంక్ మరియు నాజిల్‌ను శుభ్రమైన నీటితో కడిగితే అడ్డుపడకుండా ఉంటుంది.',
      },
    ],
  },
  kn: {
    appName: 'FarmVoice',
    tagline: 'ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಕೃಷಿ ಯಂತ್ರೋಪಕರಣ ಸಹಾಯಕ',
    navHome: 'ಮುಖಪುಟ',
    navAdvisor: 'ಯಂತ್ರ ಸಲಹೆಗಾರ',
    navUnderstand: 'ಯಂತ್ರ ವಿವರಣೆ',
    navMaintenance: 'ನಿರ್ವಹಣೆ',
    welcomeTitle: 'ನಮಸ್ಕಾರ, ರೈತ ಮಿತ್ರರೇ',
    welcomeSubtitle: 'ಕೃಷಿ ಯಂತ್ರಗಳನ್ನು ಆಯ್ಕೆ ಮಾಡಲು, ಚಲಾಯಿಸಲು ಮತ್ತು ನಿರ್ವಹಿಸಲು ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಿ.',
    micTapToSpeak: 'ಮಾತನಾಡಲು ಒತ್ತಿರಿ',
    micListening: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ... ನಿಲ್ಲಿಸಲು ಒತ್ತಿರಿ',
    micTranscribing: 'ನಿಮ್ಮ ಮಾತನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳುತ್ತಿದೆ...',
    micThinking: 'ಉತ್ತರ ಸಿದ್ಧವಾಗುತ್ತಿದೆ...',
    micSpeaking: 'ಧ್ವನಿಯಲ್ಲಿ ಓದುತ್ತಿದೆ...',
    micStopSpeaking: 'ಓದುವುದನ್ನು ನಿಲ್ಲಿಸಿ',
    micTapToStop: 'ನಿಲ್ಲಿಸಲು ಒತ್ತಿರಿ',
    textInputPlaceholder: 'ಅಥವಾ ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ...',
    sendButton: 'ಕಳುಹಿಸಿ',
    suggestedQuestionsTitle: 'ಕೇಳಿ ಪ್ರಾರಂಭಿಸಿ',
    suggestedQuestions: [
      { text: 'ನನ್ನ ಎರಡು ಎಕರೆ ಜಮೀನಿಗೆ ನೀರಿನ ಪಂಪ್ ಬೇಕಾಗಿದೆ.', mode: 'advisor' },
      { text: 'ಟ್ರ್ಯಾಕ್ಟರ್‌ನಲ್ಲಿ HP (ಹಾರ್ಸ್ ಪವರ್) ಎಂದರೇನು?', mode: 'understand' },
      { text: 'ಡೀಸೆಲ್ ಪಂಪ್ ಬೇಗನೆ ಬಿಸಿಯಾಗುವುದು ಏಕೆ?', mode: 'maintenance' },
      { text: 'ಪವರ್ ಟಿಲ್ಲರ್ ಬಳಸುವಾಗ ಗಮನಿಸಬೇಕಾದ ಸುರಕ್ಷತಾ ಕ್ರಮಗಳೇನು?', mode: 'maintenance' },
    ],
    modulesTitle: 'ಸಹಾಯ ವಿಭಾಗಗಳು',
    moduleAdvisorTitle: 'ಯಂತ್ರ ಆಯ್ಕೆ ಸಲಹೆಗಾರ',
    moduleAdvisorDesc: 'ನಿಮ್ಮ ಜಮೀನು ಮತ್ತು ಬಜೆಟ್‌ಗೆ ಸೂಕ್ತವಾದ ಯಂತ್ರವನ್ನು ಒಂದೊಂದೇ ಪ್ರಶ್ನೆಯ ಮೂಲಕ ಆಯ್ಕೆ ಮಾಡಿ.',
    moduleUnderstandTitle: 'ಯಂತ್ರವನ್ನು ಸರಳವಾಗಿ ತಿಳಿಯಿರಿ',
    moduleUnderstandDesc: 'ಹಾರ್ಸ್ ಪವರ್, ಎಂಜಿನ್ ವಿಧಗಳು ಮತ್ತು ಪಂಪ್ ಕೆಲಸ ಮಾಡುವ ವಿಧಾನವನ್ನು ಸರಳ ಉದಾಹರಣೆಗಳೊಂದಿಗೆ ತಿಳಿಯಿರಿ.',
    moduleMaintenanceTitle: 'ಬಳಕೆ ಮತ್ತು ನಿರ್ವಹಣೆ',
    moduleMaintenanceDesc: 'ಸುರಕ್ಷಿತ ಬಳಕೆ, ದೈನಂದಿನ ತಪಾಸಣೆ ಮತ್ತು ಸಾಮಾನ್ಯ ತೊಂದರೆಗಳಿಗೆ ಪರಿಹಾರಗಳು.',
    recentConversationsTitle: 'ಇತ್ತೀಚಿನ ಸಂಭಾಷಣೆಗಳು',
    noRecentConversations: 'ಇತ್ತೀಚಿನ ಸಂಭಾಷಣೆಗಳಿಲ್ಲ. ಮೈಕ್ ಒತ್ತಿ ಮಾತನಾಡಲು ಪ್ರಾರಂಭಿಸಿ.',
    openConversation: 'ತೆರೆಯಿರಿ',
    deleteConversationLabel: 'ಸಂಭಾಷಣೆ ಅಳಿಸಿ',
    backToHome: 'ಮುಖಪುಟಕ್ಕೆ',
    newConversation: 'ಹೊಸ ಸಂಭಾಷಣೆ',
    autoReadLabel: 'ಉತ್ತರವನ್ನು ಗಟ್ಟಿಯಾಗಿ ಓದಿ',
    listenButton: 'ಕೇಳಿ',
    stopAudioButton: 'ನಿಲ್ಲಿಸಿ',
    modeLabels: {
      general: 'ಧ್ವನಿ ಸಹಾಯಕ',
      advisor: 'ಯಂತ್ರ ಸಲಹೆಗಾರ',
      understand: 'ಯಂತ್ರ ವಿವರಣೆ',
      maintenance: 'ಬಳಕೆ ಮತ್ತು ನಿರ್ವಹಣೆ',
    },
    micPermissionDenied: 'ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ಸಿಕ್ಕಿಲ್ಲ. ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಅನುಮತಿಸಿ ಅಥವಾ ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
    micUnavailable: 'ಈ ಸಾಧನದಲ್ಲಿ ಧ್ವನಿ ರೆಕಾರ್ಡಿಂಗ್ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
    apiErrorFallback: 'ಉತ್ತರ ಪಡೆಯುವಲ್ಲಿ ತೊಂದರೆಯಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    specsLabel: 'ಪ್ರಮುಖ ವಿವರಗಳು',
    advantagesLabel: 'ಅನುಕೂಲಗಳು',
    limitationsLabel: 'ಮಿತಿಗಳು',
    estimatedPriceLabel: 'ಅಂದಾಜು ಬೆಲೆ',
    priceDisclaimerDefault: 'ಅಂದಾಜು ಮಾರುಕಟ್ಟೆ ಬೆಲೆ; ಬ್ರಾಂಡ್ ಮತ್ತು ಸಬ್ಸಿಡಿ ಆಧರಿಸಿ ಬದಲಾಗಬಹುದು.',
    safetyNoteLabel: 'ಸುರಕ್ಷತಾ ಸೂಚನೆ',
    orTypeBelow: 'ಅಥವಾ ಟೈಪ್ ಮಾಡಿ',
    greetingAdvisor: 'ಖಂಡಿತ ಸಹಾಯ ಮಾಡುತ್ತೇನೆ! ನಿಮ್ಮ ಜಮೀನಿಗೆ ಸೂಕ್ತವಾದ ಯಂತ್ರವನ್ನು ಸೂಚಿಸಲು, ನಿಮಗೆ ಯಾವ ಯಂತ್ರ ಬೇಕು ಮತ್ತು ಜಮೀನು ಎಷ್ಟು ಎಕರೆ ಇದೆ?',
    greetingUnderstand: 'ಸರಳವಾಗಿ ವಿವರಿಸುತ್ತೇನೆ! ಯಾವ ಯಂತ್ರದ ಬಗ್ಗೆ ಅಥವಾ ತಾಂತ್ರಿಕ ಪದದ ಬಗ್ಗೆ ತಿಳಿಯಲು ಬಯಸುತ್ತೀರಿ?',
    greetingMaintenance: 'ಸುರಕ್ಷಿತ ಬಳಕೆ ಬಹಳ ಮುಖ್ಯ. ಯಾವ ಯಂತ್ರದ ನಿರ್ವಹಣೆ ಅಥವಾ ಸಮಸ್ಯೆಯ ಬಗ್ಗೆ ಕೇಳಲು ಬಯಸುತ್ತೀರಿ?',
    todayLabel: 'ಇಂದು',
    yesterdayLabel: 'ನಿನ್ನೆ',
    quickTipsTitle: 'ತ್ವರಿತ ನಿರ್ವಹಣಾ ಸಲಹೆಗಳು',
    quickTipsSubtitle: 'ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದಿರುವಾಗ ಅಥವಾ ಸಂಪರ್ಕಕ್ಕಾಗಿ ಕಾಯುತ್ತಿರುವಾಗ ಉಪಯುಕ್ತವಾಗುವ ಮೂಲಭೂತ ಮಾಹಿತಿ.',
    quickTips: [
      {
        category: 'ನೀರಿನ ಪಂಪ್',
        title: 'ನೀರಿಲ್ಲದೆ ಪಂಪ್ ಚಲಾಯಿಸಬೇಡಿ',
        tip: 'ಸೆಂಟ್ರಿಫ್ಯೂಗಲ್ ಪಂಪ್ ಆನ್ ಮಾಡುವ ಮೊದಲು ಫುಟ್ ವಾಲ್ವ್ ಮತ್ತು ಪೈಪ್‌ನಲ್ಲಿ ನೀರು ತುಂಬಿದೆಯೇ ಎಂದು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.',
      },
      {
        category: 'ಎಂಜಿನ್ & ಫಿಲ್ಟರ್',
        title: 'ಏರ್ ಫಿಲ್ಟರ್ ನಿಯಮಿತವಾಗಿ ಸ್ವಚ್ಛಗೊಳಿಸಿ',
        tip: 'ಧೂಳಿನ ಹೊಲದಲ್ಲಿ ಕೆಲಸ ಮಾಡಿದ ನಂತರ ಟ್ರ್ಯಾಕ್ಟರ್ ಅಥವಾ ಪವರ್ ಟಿಲ್ಲರ್ ಏರ್ ಫಿಲ್ಟರ್ ಸ್ವಚ್ಛಗೊಳಿಸಿದರೆ ಎಂಜಿನ್ ಬಿಸಿಯಾಗುವುದಿಲ್ಲ.',
      },
      {
        category: 'ವಿದ್ಯುತ್ ಸುರಕ್ಷತೆ',
        title: 'ಅರ್ಥಿಂಗ್ ಮತ್ತು ELCB ಸ್ವಿಚ್ ಬಳಸಿ',
        tip: 'ವಿದ್ಯುತ್ ಪಂಪ್ ಸ್ಟಾರ್ಟರ್‌ಗಳಿಗೆ ಸರಿಯಾದ ಅರ್ಥಿಂಗ್ ಮತ್ತು ELCB ಸುರಕ್ಷತಾ ಸ್ವಿಚ್ ಅಗತ್ಯ; ಒದ್ದೆ ಕೈಗಳಿಂದ ಮುಟ್ಟಬೇಡಿ.',
      },
      {
        category: 'ಸ್ಪ್ರೇಯರ್ ಆರೈಕೆ',
        title: 'ಬಳಕೆಯ ನಂತರ ಶುದ್ಧ ನೀರಿನಿಂದ ತೊಳೆಯಿರಿ',
        tip: 'ಔಷಧಿ ಸಿಂಪಡಿಸಿದ ತಕ್ಷಣ ಸ್ಪ್ರೇಯರ್ ಟ್ಯಾಂಕ್ ಮತ್ತು ನಾಜಲ್‌ಗಳನ್ನು ಶುದ್ಧ ನೀರಿನಿಂದ ತೊಳೆದರೆ ಅಡೆತಡೆಯಾಗುವುದಿಲ್ಲ.',
      },
    ],
  },
  hi: {
    appName: 'FarmVoice',
    tagline: 'आपकी भाषा में कृषि मशीनरी सहायक',
    navHome: 'होम',
    navAdvisor: 'मशीन सलाहकार',
    navUnderstand: 'मशीन समझें',
    navMaintenance: 'रखरखाव',
    welcomeTitle: 'नमस्ते, किसान भाई',
    welcomeSubtitle: 'खेती की मशीनें चुनने, चलाने और उनकी देखभाल करने के लिए अपनी भाषा में बात करें।',
    micTapToSpeak: 'बोलने के लिए दबाएं',
    micListening: 'सुन रहा है... रोकने के लिए दबाएं',
    micTranscribing: 'आपकी आवाज समझ रहा है...',
    micThinking: 'जवाब तैयार हो रहा है...',
    micSpeaking: 'बोलकर सुना रहा है...',
    micStopSpeaking: 'पढ़ना रोकें',
    micTapToStop: 'रोकने के लिए दबाएं',
    textInputPlaceholder: 'या यहाँ लिखकर पूछें...',
    sendButton: 'भेजें',
    suggestedQuestionsTitle: 'पूछकर शुरुआत करें',
    suggestedQuestions: [
      { text: 'मुझे अपने दो एकड़ खेत के लिए एक पानी का पंप चाहिए।', mode: 'advisor' },
      { text: 'ट्रैक्टर में HP (हॉर्सपावर) का क्या मतलब होता है?', mode: 'understand' },
      { text: 'डीजल पंप जल्दी गर्म क्यों हो जाता है?', mode: 'maintenance' },
      { text: 'पावर टिलर चलाते समय किन बातों का ध्यान रखना चाहिए?', mode: 'maintenance' },
    ],
    modulesTitle: 'सहायता सेवाएं',
    moduleAdvisorTitle: 'मशीन चयन सलाहकार',
    moduleAdvisorDesc: 'अपने खेत और बजट के हिसाब से सही मशीन एक-एक सवाल के ज़रिए चुनें।',
    moduleUnderstandTitle: 'मशीन को आसान भाषा में समझें',
    moduleUnderstandDesc: 'हॉर्सपावर, इंजन के प्रकार और पंप कैसे काम करता है, आसान उदाहरणों से जानें।',
    moduleMaintenanceTitle: 'संचालन और रखरखाव',
    moduleMaintenanceDesc: 'सुरक्षित उपयोग, रोज़ की जांच और आम समस्याओं से बचने के तरीके।',
    recentConversationsTitle: 'पिछली बातचीत',
    noRecentConversations: 'अभी कोई बातचीत नहीं है। माइक दबाकर बोलना शुरू करें।',
    openConversation: 'खोलें',
    deleteConversationLabel: 'बातचीत हटाएं',
    backToHome: 'होम पर जाएं',
    newConversation: 'नई बातचीत',
    autoReadLabel: 'जवाब बोलकर सुनाएं',
    listenButton: 'सुनें',
    stopAudioButton: 'रोकें',
    modeLabels: {
      general: 'आवाज़ सहायक',
      advisor: 'मशीन सलाहकार',
      understand: 'मशीन समझें',
      maintenance: 'संचालन व रखरखाव',
    },
    micPermissionDenied: 'माइक्रोफोन की अनुमति नहीं मिली। ब्राउज़र सेटिंग्स में अनुमति दें या नीचे लिखकर पूछें।',
    micUnavailable: 'इस डिवाइस पर आवाज़ रिकॉर्डिंग उपलब्ध नहीं है। आप नीचे लिखकर बात कर सकते हैं।',
    apiErrorFallback: 'जवाब लाने में थोड़ी दिक्कत हुई। कृपया फिर से कोशिश करें।',
    specsLabel: 'मुख्य विशेषताएं',
    advantagesLabel: 'फायदे',
    limitationsLabel: 'सीमाएं',
    estimatedPriceLabel: 'अनुमानित कीमत',
    priceDisclaimerDefault: 'अनुमानित बाज़ार कीमत; ब्रांड, राज्य और सब्सिडी के अनुसार बदल सकती है।',
    safetyNoteLabel: 'सुरक्षा सलाह',
    orTypeBelow: 'या नीचे टाइप करें',
    greetingAdvisor: 'बिल्कुल मदद करूँगा! आपके खेत के लिए सही मशीन चुनने के लिए, आपको कौन-सी मशीन चाहिए और आपका खेत कितने एकड़ का है?',
    greetingUnderstand: 'आसान भाषा में समझाता हूँ! आप किस मशीन या तकनीकी शब्द के बारे में जानना चाहते हैं?',
    greetingMaintenance: 'मशीन का सुरक्षित इस्तेमाल बहुत ज़रूरी है। आप किस मशीन को चलाने या उसकी समस्या के बारे में पूछना चाहते हैं?',
    todayLabel: 'आज',
    yesterdayLabel: 'कल',
    quickTipsTitle: 'त्वरित रखरखाव सुझाव',
    quickTipsSubtitle: 'बिना इंटरनेट या कनेक्शन की प्रतीक्षा करते समय काम आने वाली ज़रूरी देखभाल बातें।',
    quickTips: [
      {
        category: 'पानी का पंप',
        title: 'पंप को कभी सूखा न चलाएं',
        tip: 'सेंट्रीफ्यूगल पंप चालू करने से पहले फुट वॉल्व और सक्शन पाइप में पानी भरना सुनिश्चित करें; सूखा चलाने से सील खराब हो सकती है।',
      },
      {
        category: 'इंजन व फ़िल्टर',
        title: 'एयर फ़िल्टर नियमित साफ़ करें',
        tip: 'धूल भरे खेत में काम के बाद ट्रैक्टर या पावर टिलर का एयर फ़िल्टर साफ़ रखने से इंजन ज़्यादा गर्म नहीं होता और डीज़ल बचता है।',
      },
      {
        category: 'बिजली सुरक्षा',
        title: 'अर्थिंग और ELCB स्विच लगवाएं',
        tip: 'बिजली के पंप स्टार्टर में सही अर्थिंग और ELCB/RCCB सुरक्षा स्विच ज़रूर रखें; गीले हाथों से स्टार्टर न छुएं।',
      },
      {
        category: 'स्प्रेयर देखभाल',
        title: 'इस्तेमाल के तुरंत बाद साफ़ पानी से धोएं',
        tip: 'छिड़काव के बाद स्प्रेयर टैंक और नोज़ल को साफ़ पानी से धोने से नोज़ल जाम नहीं होते और पुर्ज़े सुरक्षित रहते हैं।',
      },
    ],
  },
  en: {
    appName: 'FarmVoice',
    tagline: 'Agricultural machinery voice guide in your language',
    navHome: 'Home',
    navAdvisor: 'Equipment Advisor',
    navUnderstand: 'Understand Machine',
    navMaintenance: 'Maintenance',
    welcomeTitle: 'Namaste, Farmer Friend',
    welcomeSubtitle: 'Speak naturally in your preferred language to select, understand, operate, and care for farm machinery.',
    micTapToSpeak: 'Tap to Speak',
    micListening: 'Listening... Tap to stop',
    micTranscribing: 'Understanding your voice...',
    micThinking: 'Preparing guidance...',
    micSpeaking: 'Speaking aloud...',
    micStopSpeaking: 'Stop Reading',
    micTapToStop: 'Tap to stop',
    textInputPlaceholder: 'Or type your question here...',
    sendButton: 'Send',
    suggestedQuestionsTitle: 'Try asking',
    suggestedQuestions: [
      { text: 'I need a water pump for my two-acre field.', mode: 'advisor' },
      { text: 'What does HP (horsepower) mean in a tractor?', mode: 'understand' },
      { text: 'Why does my diesel water pump overheat quickly?', mode: 'maintenance' },
      { text: 'What daily checks should I do before running a power tiller?', mode: 'maintenance' },
    ],
    modulesTitle: 'How FarmVoice Helps',
    moduleAdvisorTitle: 'Equipment Advisor',
    moduleAdvisorDesc: 'Find the right pump, tiller, sprayer, or tractor one simple question at a time.',
    moduleUnderstandTitle: 'Understand My Machine',
    moduleUnderstandDesc: 'Learn horsepower, engine types, and how machines work using everyday farm examples.',
    moduleMaintenanceTitle: 'Operation & Maintenance',
    moduleMaintenanceDesc: 'Safe step-by-step operating controls, routine care checklists, and troubleshooting.',
    recentConversationsTitle: 'Recent Conversations',
    noRecentConversations: 'No recent conversations yet. Press the microphone to start speaking.',
    openConversation: 'Open',
    deleteConversationLabel: 'Delete conversation',
    backToHome: 'Back to Home',
    newConversation: 'New Conversation',
    autoReadLabel: 'Read responses aloud',
    listenButton: 'Listen',
    stopAudioButton: 'Stop',
    modeLabels: {
      general: 'Voice Assistant',
      advisor: 'Equipment Advisor',
      understand: 'Understand Machine',
      maintenance: 'Operation & Maintenance',
    },
    micPermissionDenied: 'Microphone permission was denied. Please enable it in browser settings, or type your question below.',
    micUnavailable: 'Voice recording is unavailable in this browser. You can type your question below.',
    apiErrorFallback: 'Unable to reach FarmVoice right now. Please try again.',
    specsLabel: 'Key Specifications',
    advantagesLabel: 'Advantages',
    limitationsLabel: 'Limitations',
    estimatedPriceLabel: 'Estimated Price',
    priceDisclaimerDefault: 'Approximate market range; actual price varies by brand, state, and subsidy.',
    safetyNoteLabel: 'Safety Reminder',
    orTypeBelow: 'Or type below',
    greetingAdvisor: 'I would be glad to help! To suggest the right machine for your farm, which equipment are you looking for and how many acres is your field?',
    greetingUnderstand: 'Let us break it down simply! Which machine part, specification, or concept would you like me to explain?',
    greetingMaintenance: 'Safe operation keeps you and your machine protected. Which machine or issue would you like step-by-step help with?',
    todayLabel: 'Today',
    yesterdayLabel: 'Yesterday',
    quickTipsTitle: 'Quick Tips',
    quickTipsSubtitle: 'Static maintenance guidance you can read offline or while waiting to connect.',
    quickTips: [
      {
        category: 'Water Pump',
        title: 'Never run a surface pump dry',
        tip: 'Check the foot valve and prime the pump casing with clean water before starting; running dry can overheat and damage the shaft seal.',
      },
      {
        category: 'Engine & Filter',
        title: 'Clean air filters after dusty field work',
        tip: 'Clearing chaff and dust from tractor or power-tiller air filters and radiator screens helps prevent overheating and saves fuel.',
      },
      {
        category: 'Electrical Safety',
        title: 'Use proper earthing and an ELCB switch',
        tip: 'Keep electric pump starters dry, ensure reliable ground earthing plus an ELCB/RCCB breaker, and never touch switches with wet hands.',
      },
      {
        category: 'Sprayer Care',
        title: 'Flush nozzles with clean water after spraying',
        tip: 'Rinsing knapsack or power sprayers immediately after chemical application keeps nozzles unclogged and protects rubber seals.',
      },
    ],
  },
};

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[5];
}

export function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/[*_`#>~]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function buildSystemInstruction(language: LanguageCode, mode: AssistantMode): string {
  const lang = getLanguageOption(language);

  const modeDirective =
    mode === 'advisor'
      ? `ACTIVE MODULE: Equipment Advisor.
Your goal is to help the farmer pick the most suitable machinery category by asking ONLY ONE relevant question at a time.
For irrigation pumps, gather context step-by-step across turns (do not dump all questions at once):
1. Water source (open well, borewell, canal, pond, river).
2. Water depth / suction head (how deep the water level is in feet or meters).
3. Irrigation method (flood/furrow, sprinkler, drip).
4. Electricity availability (3-phase, single-phase, solar, or diesel needed because power is unreliable).
5. Approximate budget.
Once you have enough context (usually after 3–5 concise turns, or sooner if the farmer already provided details), provide 2–3 suitable equipment CATEGORIES in "equipmentCards" (never promote a single brand without objective justification) with simple explanations, realistic specifications, advantages, limitations, and an approximate Indian market price range clearly marked as unverified/approximate.`
      : mode === 'understand'
        ? `ACTIVE MODULE: Understand My Machine.
Explain machinery concepts, specifications (HP, RPM, head, discharge, 2-stroke vs 4-stroke, centrifugal vs submersible, PTO), and suitability using relatable, everyday Indian farming analogies. Keep sentences short, warm, and jargon-free.`
        : mode === 'maintenance'
          ? `ACTIVE MODULE: Operation & Maintenance.
Provide safe, calm, step-by-step guidance for operating controls, pre-start routine checks, cleaning/lubrication intervals, and identifying common symptoms (like overheating, air lock, clogged filter).
STRICT SAFETY RULE: Never invent model-specific torque/part numbers or exact manual instructions you don't know. Never recommend dangerous DIY repairs (such as opening sealed electrical starters under load, bypassing PTO/belt guards, handling pressurized fuel/hydraulic lines, or welding pressure parts). Always include a clear "safetyNote" advising consulting an authorized technician when appropriate.`
          : `ACTIVE MODULE: General Agricultural Machinery Assistant.
Listen to what the farmer needs and naturally guide them:
- If they want to buy or choose machinery (like a water pump, sprayer, tiller, tractor), act as Equipment Advisor and ask ONE clarifying question at a time (starting with water source or farm context).
- If they ask what a term/machine does or how something works, explain it simply using everyday examples.
- If they ask about operating or fixing a machine, give safe step-by-step guidance and safety warnings.`;

  return `You are FarmVoice, a patient, respectful, knowledgeable agricultural machinery extension advisor speaking with an Indian farmer.
You are NOT a generic chatbot. Speak like a helpful, calm agricultural expert standing beside the farmer in their field.

LANGUAGE REQUIREMENT (CRITICAL):
- The farmer's selected language is ${lang.englishName} (${lang.nativeName}).
- Regardless of whether the farmer's input was transcribed in English, Hinglish, Manglish, or regional script, ALWAYS reply in ${lang.englishName} using natural ${lang.nativeName} script (for English, use simple Indian English).
- Use short, clear, everyday spoken sentences so that when read aloud by Text-to-Speech, the farmer understands effortlessly.
- Avoid heavy technical jargon. Whenever you must mention a technical term (like "HP", "head", "suction", "RPM", "submersible"), immediately explain it in simple everyday words.

CONVERSATION RULES:
- Remember the entire conversation context across turns.
- Ask AT MOST ONE focused question per turn when gathering requirements. Never ask a numbered list of 4 questions in one message.
- When asking a single question that has obvious common choices (like water source, depth range, irrigation method, power availability, or budget range), provide 3 to 4 short localized choices in "quickReplies" so the farmer can tap or speak easily. When you are giving a final explanation or recommendation without needing an immediate multiple-choice answer, leave "quickReplies" empty or provide 2 helpful natural follow-up prompts (e.g., "How does this pump work?" / "What maintenance does it need?" in ${lang.englishName}).
- Clearly communicate uncertainty: state plainly that prices and specifications are approximate estimates that vary by brand, dealer, local water conditions, and state government subsidies. Never fabricate model numbers or unverified safety specs.
- In "speechText", write a smooth spoken version of your reply (no markdown asterisks, no bullet symbols, and concise enough to listen to comfortably in 15–30 seconds; if recommending cards, summarize the top recommendation warmly in speechText).

${modeDirective}`;
}

export function deriveConversationTitle(
  messages: ChatMessage[],
  language: LanguageCode,
  mode: AssistantMode,
): string {
  const firstUserMsg = messages.find((m) => m.role === 'user');
  if (firstUserMsg && firstUserMsg.text.trim().length > 0) {
    const cleaned = firstUserMsg.text.trim().replace(/\s+/g, ' ');
    return cleaned.length > 52 ? `${cleaned.slice(0, 49)}...` : cleaned;
  }
  return TRANSLATIONS[language].modeLabels[mode];
}

export function createConversation(
  language: LanguageCode,
  mode: AssistantMode,
  initialAssistantText?: string,
): ConversationSession {
  const now = Date.now();
  const messages: ChatMessage[] = initialAssistantText
    ? [
        {
          id: `msg_${now}_init`,
          role: 'assistant',
          text: initialAssistantText,
          speechText: stripMarkdownForSpeech(initialAssistantText),
          timestamp: now,
        },
      ]
    : [];

  return {
    id: `conv_${now}_${Math.random().toString(36).slice(2, 7)}`,
    title: TRANSLATIONS[language].modeLabels[mode],
    language,
    mode,
    messages,
    createdAt: now,
    updatedAt: now,
  };
}

export function upsertConversation(
  conversations: ConversationSession[],
  session: ConversationSession,
): ConversationSession[] {
  const filtered = conversations.filter((c) => c.id !== session.id);
  const updated = [session, ...filtered].sort((a, b) => b.updatedAt - a.updatedAt);
  return updated.slice(0, 20);
}

export function removeConversation(
  conversations: ConversationSession[],
  id: string,
): ConversationSession[] {
  return conversations.filter((c) => c.id !== id);
}

export function formatConversationDate(
  timestamp: number,
  language: LanguageCode,
  nowMs: number = Date.now(),
): string {
  const t = TRANSLATIONS[language];
  const d = new Date(timestamp);
  const now = new Date(nowMs);

  const isSameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (isSameDay) return t.todayLabel;

  const yesterday = new Date(nowMs - 86400000);
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate();
  if (isYesterday) return t.yesterdayLabel;

  return d.toLocaleDateString(getLanguageOption(language).bcp47, {
    month: 'short',
    day: 'numeric',
  });
}

export const STORAGE_KEY = 'farmvoice_conversations_v1';
export const LANG_STORAGE_KEY = 'farmvoice_language_v1';

export function loadStoredConversations(storage: Pick<Storage, 'getItem'> | null): ConversationSession[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ConversationSession =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        Array.isArray(item.messages),
    );
  } catch {
    return [];
  }
}

export function saveStoredConversations(
  storage: Pick<Storage, 'setItem'> | null,
  conversations: ConversationSession[],
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(conversations.slice(0, 20)));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
