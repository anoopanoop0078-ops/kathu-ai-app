import type { StarterPrompt, UILanguage } from "../types/chat";

export interface TranslationCopy {
  appName: string;
  newChat: string;
  chatHistory: string;
  noHistory: string;
  today: string;
  yesterday: string;
  previousDays: string;
  older: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  inputPlaceholder: string;
  sendAria: string;
  stopAria: string;
  openMenuAria: string;
  closeMenuAria: string;
  copy: string;
  copied: string;
  retry: string;
  deleteChat: string;
  clearAll: string;
  confirmClear: string;
  appLanguage: string;
  replyLanguage: string;
  replyAuto: string;
  replyEn: string;
  replyMl: string;
  disclaimer: string;
  untitledChat: string;
  networkError: string;
  emptyResponse: string;
  serviceUnavailable: string;
  rateLimitError: string;
  micStartAria: string;
  micStopAria: string;
  listeningLabel: string;
  voiceLangEn: string;
  voiceLangMl: string;
  switchVoiceToEn: string;
  switchVoiceToMl: string;
  micUnsupported: string;
  micPermissionDenied: string;
  micNoHardware: string;
  micNoSpeech: string;
  micNetworkError: string;
  micGenericError: string;
  dismissErrorAria: string;
  speakMessageAria: string;
  stopSpeakingAria: string;
  muteVoiceAria: string;
  unmuteVoiceAria: string;
  voiceMutedLabel: string;
  voiceOnLabel: string;
  ttsUnsupportedBrowser: string;
  ttsUnsupportedMalayalam: string;
  ttsPlaybackFailed: string;
  installApp: string;
  installIOSTitle: string;
  installIOSStep1: string;
  installIOSStep2: string;
  closeLabel: string;
  offlineNotice: string;
  starterPrompts: StarterPrompt[];
}

export const TRANSLATIONS: Record<UILanguage, TranslationCopy> = {
  en: {
    appName: "KATHU AI",
    newChat: "New chat",
    chatHistory: "Chat history",
    noHistory: "Your conversations will appear here.",
    today: "Today",
    yesterday: "Yesterday",
    previousDays: "Previous 7 days",
    older: "Older",
    welcomeTitle: "How can I help you today?",
    welcomeSubtitle: "Ask anything in English or Malayalam. Simple, fast, and easy to use.",
    inputPlaceholder: "Ask KATHU AI in English or മലയാളം...",
    sendAria: "Send message",
    stopAria: "Stop generating",
    openMenuAria: "Open chat history",
    closeMenuAria: "Close chat history",
    copy: "Copy",
    copied: "Copied",
    retry: "Try again",
    deleteChat: "Delete chat",
    clearAll: "Clear all chats",
    confirmClear: "Tap again to clear all",
    appLanguage: "App language",
    replyLanguage: "AI reply",
    replyAuto: "Auto",
    replyEn: "English",
    replyMl: "മലയാളം",
    disclaimer: "KATHU AI can make mistakes. Please double-check important details.",
    untitledChat: "New conversation",
    networkError: "Unable to reach KATHU AI right now. Please check your connection and try again.",
    emptyResponse: "No response was received. Please try rephrasing or tap Try again.",
    serviceUnavailable: "KATHU AI is experiencing high demand right now. Please try again in a moment.",
    rateLimitError: "Too many requests right now. Please wait a few seconds and try again.",
    micStartAria: "Start voice input",
    micStopAria: "Stop voice input",
    listeningLabel: "Listening",
    voiceLangEn: "English",
    voiceLangMl: "മലയാളം",
    switchVoiceToEn: "Switch to English",
    switchVoiceToMl: "മലയാളത്തിലേക്ക് മാറ്റുക",
    micUnsupported: "Voice input isn't supported in this browser. Try Chrome or Safari, or type your message.",
    micPermissionDenied: "Microphone access is unavailable or blocked. Please allow microphone permission in your browser settings.",
    micNoHardware: "No microphone was detected on this device. Please check your microphone and try again.",
    micNoSpeech: "Didn't catch any speech. Tap the microphone and speak clearly to try again.",
    micNetworkError: "Voice recognition needs an active connection. Please check your network and try again.",
    micGenericError: "Couldn't access the microphone right now. You can type your message instead.",
    dismissErrorAria: "Dismiss message",
    speakMessageAria: "Read message aloud",
    stopSpeakingAria: "Stop reading aloud",
    muteVoiceAria: "Mute voice replies",
    unmuteVoiceAria: "Unmute voice replies",
    voiceMutedLabel: "Muted",
    voiceOnLabel: "Voice on",
    ttsUnsupportedBrowser: "Voice playback isn't supported in this browser. Text responses remain visible above.",
    ttsUnsupportedMalayalam: "A Malayalam voice isn't installed on this browser. You can still read the Malayalam text response.",
    ttsPlaybackFailed: "Unable to play voice audio right now. You can read the text response above.",
    installApp: "Install app",
    installIOSTitle: "Install KATHU AI",
    installIOSStep1: "Tap the Share button in your browser toolbar.",
    installIOSStep2: "Scroll down and tap Add to Home Screen.",
    closeLabel: "Close",
    offlineNotice: "You are offline. Saved chat history is still available.",
    starterPrompts: [
      {
        id: "en-1",
        title: "Translate to Malayalam",
        prompt: "Translate 'Good morning, how are you doing today?' into natural Malayalam and explain the pronunciation.",
      },
      {
        id: "en-2",
        title: "Write a polite email",
        prompt: "Help me write a short, polite email to my manager asking for a day of leave tomorrow.",
      },
      {
        id: "en-3",
        title: "Explain simply",
        prompt: "Explain how artificial intelligence works in simple everyday words for a complete beginner.",
      },
      {
        id: "en-4",
        title: "Kerala travel ideas",
        prompt: "Suggest a relaxing 3-day travel itinerary in Kerala covering nature, food, and backwaters.",
      },
    ],
  },
  ml: {
    appName: "KATHU AI",
    newChat: "പുതിയ ചാറ്റ്",
    chatHistory: "ചാറ്റ് ചരിത്രം",
    noHistory: "നിങ്ങളുടെ സംഭാഷണങ്ങൾ ഇവിടെ കാണാം.",
    today: "ഇന്ന്",
    yesterday: "ഇന്നലെ",
    previousDays: "കഴിഞ്ഞ 7 ദിവസം",
    older: "പഴയവ",
    welcomeTitle: "ഇന്ന് ഞാൻ നിങ്ങളെ എങ്ങനെ സഹായിക്കണം?",
    welcomeSubtitle: "മലയാളത്തിലോ ഇംഗ്ലീഷിലോ എന്തും ചോദിക്കാം. ലളിതവും വേഗത്തിലുള്ളതുമായ സഹായി.",
    inputPlaceholder: "മലയാളത്തിലോ ഇംഗ്ലീഷിലോ സന്ദേശം ടൈപ്പ് ചെയ്യൂ...",
    sendAria: "സന്ദേശം അയയ്ക്കുക",
    stopAria: "നിർത്തുക",
    openMenuAria: "ചാറ്റ് ചരിത്രം തുറക്കുക",
    closeMenuAria: "ചാറ്റ് ചരിത്രം അടയ്ക്കുക",
    copy: "കോപ്പി",
    copied: "കോപ്പി ചെയ്തു",
    retry: "വീണ്ടും ശ്രമിക്കുക",
    deleteChat: "ചാറ്റ് നീക്കം ചെയ്യുക",
    clearAll: "എല്ലാ ചാറ്റുകളും മായ്ക്കുക",
    confirmClear: "ഉറപ്പാക്കാൻ വീണ്ടും ടാപ്പ് ചെയ്യൂ",
    appLanguage: "ആപ്പ് ഭാഷ",
    replyLanguage: "മറുപടി ഭാഷ",
    replyAuto: "സ്വയം",
    replyEn: "English",
    replyMl: "മലയാളം",
    disclaimer: "KATHU AI-ക്ക് തെറ്റുകൾ പറ്റാം. പ്രധാന വിവരങ്ങൾ പരിശോധിക്കുക.",
    untitledChat: "പുതിയ സംഭാഷണം",
    networkError: "ഇപ്പോൾ KATHU AI-യുമായി ബന്ധപ്പെടാൻ കഴിയുന്നില്ല. ദയവായി വീണ്ടും ശ്രമിക്കുക.",
    emptyResponse: "മറുപടി ലഭിച്ചില്ല. ദയവായി ചോദ്യം ഒന്ന് മാറ്റി ചോദിക്കുകയോ വീണ്ടും ശ്രമിക്കുകയോ ചെയ്യൂ.",
    serviceUnavailable: "ഇപ്പോൾ തിരക്ക് കൂടുതലാണ്. ദയവായി അല്പസമയത്തിന് ശേഷം വീണ്ടും ശ്രമിക്കുക.",
    rateLimitError: "ഒരുപാട് സന്ദേശങ്ങൾ ഒരുമിച്ച് അയച്ചു. ദയവായി കുറച്ച് നിമിഷം കാത്തിരുന്ന് വീണ്ടും ശ്രമിക്കുക.",
    micStartAria: "ശബ്ദം വഴി ടൈപ്പ് ചെയ്യുക",
    micStopAria: "റെക്കോർഡിംഗ് നിർത്തുക",
    listeningLabel: "കേൾക്കുന്നു",
    voiceLangEn: "English",
    voiceLangMl: "മലയാളം",
    switchVoiceToEn: "Switch to English",
    switchVoiceToMl: "മലയാളത്തിലേക്ക് മാറ്റുക",
    micUnsupported: "ഈ ബ്രൗസറിൽ വോയിസ് ടൈപ്പിംഗ് ലഭ്യമല്ല. Chrome അല്ലെങ്കിൽ Safari ഉപയോഗിക്കുകയോ ടൈപ്പ് ചെയ്യുകയോ ചെയ്യൂ.",
    micPermissionDenied: "മൈക്രോഫോൺ അനുമതി ലഭ്യമല്ല. ദയവായി ബ്രൗസർ സെറ്റിംഗ്സിൽ മൈക്രോഫോൺ അനുമതി നൽകുക.",
    micNoHardware: "ഈ ഉപകരണത്തിൽ മൈക്രോഫോൺ കണ്ടെത്താനായില്ല. ദയവായി പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.",
    micNoSpeech: "ശബ്ദം വ്യക്തമായില്ല. മൈക്രോഫോൺ ടാപ്പ് ചെയ്ത് വീണ്ടും സംസാരിക്കൂ.",
    micNetworkError: "വോയിസ് ടൈപ്പിംഗിന് ഇന്റർനെറ്റ് ആവശ്യമാണ്. കണക്ഷൻ പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.",
    micGenericError: "ഇപ്പോൾ മൈക്രോഫോൺ ഉപയോഗിക്കാൻ കഴിയുന്നില്ല. പകരം സന്ദേശം ടൈപ്പ് ചെയ്യാം.",
    dismissErrorAria: "സന്ദേശം അടയ്ക്കുക",
    speakMessageAria: "ശബ്ദമായി കേൾക്കുക",
    stopSpeakingAria: "വായന നിർത്തുക",
    muteVoiceAria: "ശബ്ദ മറുപടി മ്യൂട്ട് ചെയ്യുക",
    unmuteVoiceAria: "ശബ്ദ മറുപടി ഓൺ ചെയ്യുക",
    voiceMutedLabel: "മ്യൂട്ട്",
    voiceOnLabel: "ശബ്ദം",
    ttsUnsupportedBrowser: "ഈ ബ്രൗസറിൽ വോയിസ് പ്ലേബാക്ക് ലഭ്യമല്ല. മറുപടി ടെക്സ്റ്റായി വായിക്കാവുന്നതാണ്.",
    ttsUnsupportedMalayalam: "ഈ ബ്രൗസറിൽ മലയാളം ശബ്ദം ലഭ്യമല്ല. മറുപടി ടെക്സ്റ്റായി വായിക്കാവുന്നതാണ്.",
    ttsPlaybackFailed: "ഇപ്പോൾ ശബ്ദം കേൾപ്പിക്കാൻ കഴിയുന്നില്ല. മറുപടി മുകളിൽ ടെക്സ്റ്റായി കാണാം.",
    installApp: "ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക",
    installIOSTitle: "KATHU AI ഇൻസ്റ്റാൾ ചെയ്യൂ",
    installIOSStep1: "ബ്രൗസറിലെ Share ബട്ടൺ ടാപ്പ് ചെയ്യുക.",
    installIOSStep2: "താഴേക്ക് സ്ക്രോൾ ചെയ്ത് Add to Home Screen തിരഞ്ഞെടുക്കുക.",
    closeLabel: "അടയ്ക്കുക",
    offlineNotice: "ഇന്റർനെറ്റ് കണക്ഷൻ ഇല്ല. പഴയ ചാറ്റുകൾ ഇവിടെ കാണാം.",
    starterPrompts: [
      {
        id: "ml-1",
        title: "ലളിതമായി പഠിക്കാം",
        prompt: "ആർട്ടിഫിഷ്യൽ ഇന്റലിജൻസ് (AI) എന്നാൽ എന്താണെന്ന് തുടക്കക്കാർക്ക് മനസ്സിലാകുന്ന രീതിയിൽ ലളിതമായി വിശദീകരിക്കാമോ?",
      },
      {
        id: "ml-2",
        title: "ഇംഗ്ലീഷ് പരിഭാഷ",
        prompt: "'I am very happy to meet you today' എന്ന വാചകത്തിന്റെ മലയാളം അർത്ഥവും ഉപയോഗവും പറഞ്ഞു തരാമോ?",
      },
      {
        id: "ml-3",
        title: "അവധി കത്ത് എഴുതാം",
        prompt: "ഓഫീസിൽ ഒരു ദിവസത്തെ അവധി ചോദിച്ചുകൊണ്ട് ഇംഗ്ലീഷിൽ ഒരു ചെറിയ ഇമെയിൽ തയ്യാറാക്കി തരാമോ?",
      },
      {
        id: "ml-4",
        title: "ആരോഗ്യകരമായ ഭക്ഷണം",
        prompt: "രാവിലെ പ്രഭാതഭക്ഷണത്തിന് തയ്യാറാക്കാവുന്ന ആരോഗ്യകരവും രുചികരവുമായ 4 വിഭവങ്ങൾ നിർദ്ദേശിക്കൂ.",
      },
    ],
  },
};
