class AIEngine {
  constructor() {
    this.promptSession = null;
    this.promptQueue = Promise.resolve();
    this.promptOptions = {
      expectedInputs: [{ type: "text", languages: ["en"] }],
      expectedOutputs: [{ type: "text", languages: ["en"] }],
    };
    this.isDownloading = false;
    this.downloadAttempted = false;
    this.offlineMode = false;
    this.offlineChecker = null;
    this.currentWritingStyle = "professional";

    this.writingStyleConfig = {
      professional: {
        name: "Professional",
        prompt:
          "Improve this text for professional communication, making it clear, concise, and business-appropriate while maintaining the original meaning. Use formal language and avoid slang.",
        description:
          "Suitable for business emails, reports, and formal communication",
      },
      casual: {
        name: "Casual",
        prompt:
          "Make this text sound more casual, conversational, and friendly while keeping the original meaning. Use everyday language and contractions.",
        description: "Great for social media, chats, and informal messages",
      },
      academic: {
        name: "Academic",
        prompt:
          "Make this text more formal, academic, and suitable for scholarly writing while preserving the original content. Use precise terminology and formal structure.",
        description: "Ideal for research papers, essays, and scholarly work",
      },
      creative: {
        name: "Creative",
        prompt:
          "Make this text more creative, engaging, and expressive while maintaining the core message. Use vivid language and literary devices.",
        description: "Perfect for stories, marketing, and creative writing",
      },
      concise: {
        name: "Concise",
        prompt:
          "Make this text more concise and to the point, removing unnecessary words while keeping the essential meaning. Be direct and eliminate redundancy.",
        description: "Cuts to the chase with clear, brief communication",
      },
      persuasive: {
        name: "Persuasive",
        prompt:
          "Make this text more persuasive and compelling while maintaining the original message. Use rhetorical devices and convincing arguments.",
        description: "Effective for proposals, sales, and convincing arguments",
      },
      empathetic: {
        name: "Empathetic",
        prompt:
          "Make this text more understanding, compassionate, and emotionally intelligent while keeping the original meaning. Show care and consideration.",
        description: "Suitable for sensitive topics and emotional support",
      },
    };
    this.expanderEnabled = false;
    this.customExpansions = new Map();
    this.defaultExpansions = new Map([
      ["thanks", "thanks a lot"],
      ["thx", "thanks"],
      ["ty", "thank you"],
      ["np", "no problem"],
      ["brb", "be right back"],
      ["omw", "on my way"],
      ["tbh", "to be honest"],
      ["imo", "in my opinion"],
      ["imho", "in my humble opinion"],
      ["fyi", "for your information"],
      ["asap", "as soon as possible"],
      ["btw", "by the way"],
      ["lol", "laughing out loud"],
      ["idk", "I don't know"],
      ["afaik", "as far as I know"],
      ["irl", "in real life"],
      ["pls", "please"],
      ["u", "you"],
      ["r", "are"],
      ["yr", "your"],
      ["msg", "message"],
      ["info", "information"],
      ["doc", "document"],
      ["approx", "approximately"],
      ["appt", "appointment"],
    ]);

    this.initializeOfflineChecker();
    this.initializeExpander();
  }

  initializeExpander() {
    this.loadExpanderPreferences();
  }

  async loadExpanderPreferences() {
    try {
      const result = await new Promise((resolve) => {
        chrome.storage.sync.get(
          ["enableExpander", "customExpansions"],
          resolve
        );
      });

      this.expanderEnabled = result.enableExpander || false;
      this.loadCustomExpansions(result.customExpansions);
    } catch (error) {
      console.log("Could not load expander preferences:", error);
      this.expanderEnabled = false;
    }
  }

  loadCustomExpansions(customExpansionsText) {
    this.customExpansions.clear();

    if (!customExpansionsText) return;

    const lines = customExpansionsText.split("\n");
    lines.forEach((line) => {
      const trimmedLine = line.trim();
      if (trimmedLine && trimmedLine.includes("=")) {
        const parts = trimmedLine.split("=");
        if (parts.length >= 2) {
          const shortcut = parts[0].trim().toLowerCase();
          const expansion = parts.slice(1).join("=").trim(); // Handle = in expansion text
          if (shortcut && expansion) {
            this.customExpansions.set(shortcut, expansion);
          }
        }
      }
    });

    console.log(
      "Loaded custom expansions:",
      Array.from(this.customExpansions.entries())
    );
  }
  expandText(text) {
    if (!text || !this.expanderEnabled) {
      console.log('Expander disabled or no text');
      return null;
    }
    const words = text.split(/\s+/);
    if (words.length === 0) return null;
    let lastWord = words[words.length - 1].toLowerCase().trim();
    const cleanWord = lastWord.replace(/[.,!?;:]$/, '');
    
    console.log('Checking expansion for:', cleanWord);
    console.log('Custom expansions:', Array.from(this.customExpansions.keys()));
    console.log('Default expansions:', Array.from(this.defaultExpansions.keys()));
    
    let expansion = this.customExpansions.get(cleanWord) || 
                   this.defaultExpansions.get(cleanWord);
    
    if (expansion) {
      words[words.length - 1] = expansion;
      const expandedText = words.join(' ');
      
      console.log('✓ Expansion found:', cleanWord, '→', expansion);
      
      return {
        original: text,
        expanded: expandedText,
        shortcut: cleanWord,
        expansion: expansion,
        source: "expander"
      };
    }
    
    console.log('✗ No expansion found for:', cleanWord);
    return null;
  }
  getAllExpansions() {
    const allExpansions = new Map([
      ...this.defaultExpansions,
      ...this.customExpansions,
    ]);
    return Array.from(allExpansions.entries()).map(([shortcut, expansion]) => ({
      shortcut,
      expansion,
    }));
  }
  async setExpanderSettings(enabled, customExpansionsText) {
    this.expanderEnabled = enabled;
    this.loadCustomExpansions(customExpansionsText);

    try {
      await chrome.storage.sync.set({
        enableExpander: enabled,
        customExpansions: customExpansionsText,
      });
    } catch (error) {
      console.log("Could not save expander settings:", error);
    }
  }

  isExpanderEnabled() {
    return this.expanderEnabled;
  }

  getAvailableTones() {
    return Object.keys(this.writingStyleConfig);
  }

  getToneDisplayName(toneKey) {
    return this.writingStyleConfig[toneKey]?.name || toneKey;
  }

  getToneDescription(toneKey) {
    return this.writingStyleConfig[toneKey]?.description || "";
  }

  getToneConfigurations() {
    return this.writingStyleConfig;
  }

  isValidTone(tone) {
    return tone in this.writingStyleConfig;
  }

  setCurrentTone(tone) {
    if (this.writingStyleConfig[tone]) {
      this.currentWritingStyle = tone;
      try {
        chrome.storage.sync.set({ preferredTone: tone });
      } catch (error) {
        console.log("Could not save tone preference:", error);
      }
      return true;
    }
    return false;
  }

  getCurrentTone() {
    return this.currentWritingStyle;
  }

  async loadTonePreference() {
    try {
      const result = await new Promise((resolve) => {
        chrome.storage.sync.get(["preferredTone"], resolve);
      });
      if (
        result.preferredTone &&
        this.writingStyleConfig[result.preferredTone]
      ) {
        this.currentWritingStyle = result.preferredTone;
      }
    } catch (error) {
      console.log("Could not load tone preference:", error);
    }
  }

  initializeOfflineChecker() {
    this.offlineChecker = {
      rules: [
        {
          name: "subject_verb_agreement",
          pattern: /\b(He|She|It)\s+(have|do|are|were)\b/gi,
          replacement: (match, p1, p2) => {
            const corrections = {
              have: "has",
              do: "does",
              are: "is",
              were: "was",
            };
            return `${p1} ${corrections[p2.toLowerCase()] || p2}`;
          },
        },
        {
          name: "its_possessive",
          pattern: /\b(its)\s+(a|very|really|so)\b/gi,
          replacement: "it's $2",
        },
      ],

      dictionary: {
        recieve: "receive",
        seperate: "separate",
        definately: "definitely",
        occured: "occurred",
        alot: "a lot",
        untill: "until",
        wich: "which",
        teh: "the",
        adn: "and",
        thier: "their",
        tounge: "tongue",
        truely: "truly",
        wierd: "weird",
        neccessary: "necessary",
        pronounciation: "pronunciation",
      },

      checkText(text) {
        if (!text || text.trim().length < 3) return null;

        let corrected = text;
        let corrections = [];
        let hasCorrections = false;

        Object.keys(this.dictionary).forEach((misspelling) => {
          const regex = new RegExp(`\\b${misspelling}\\b`, "gi");
          if (regex.test(corrected)) {
            const fixed = this.dictionary[misspelling];
            corrected = corrected.replace(regex, fixed);
            corrections.push({
              original: misspelling,
              corrected: fixed,
              type: "spelling",
            });
            hasCorrections = true;
          }
        });

        this.rules.forEach((rule) => {
          let hasMatch = true;
          while (hasMatch) {
            hasMatch = false;
            const regex = new RegExp(rule.pattern.source, "gi");
            const match = regex.exec(corrected);

            if (match) {
              const original = match[0];
              const fixed =
                typeof rule.replacement === "function"
                  ? rule.replacement(...match, match.index, corrected)
                  : original.replace(
                      new RegExp(rule.pattern.source, "gi"),
                      rule.replacement
                    );

              if (fixed !== original) {
                corrected =
                  corrected.slice(0, match.index) +
                  fixed +
                  corrected.slice(match.index + original.length);
                corrections.push({
                  original: original,
                  corrected: fixed,
                  type: "grammar",
                  rule: rule.name,
                });
                hasCorrections = true;
                hasMatch = true;
              }
            }
          }
        });

        if (
          corrected.length > 0 &&
          corrected[0] !== corrected[0].toUpperCase()
        ) {
          corrected = corrected.charAt(0).toUpperCase() + corrected.slice(1);
          hasCorrections = true;
        }

        if (!hasCorrections) return null;

        return {
          original: text,
          corrected: corrected,
          corrections: corrections,
          reason: "Offline grammar and spelling check",
          source: "offline",
        };
      },
    };
  }

isChromeAIAvailable() {
    return typeof window !== "undefined" &&
           typeof window.LanguageModel === "function";
}
  async runPrompt(prompt) {
    if (!this.promptSession) return null;

    const task = this.promptQueue.then(() => this.promptSession.prompt(prompt));
    this.promptQueue = task.catch(() => null);
    return task;
  }

  async speakSuggestion(text) {
    try {
      const settings = await new Promise((resolve) => {
        chrome.storage.sync.get(["enableTTS"], resolve);
      });

      if (settings.enableTTS === false) return;

      if ("speechSynthesis" in window) {
        speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9;
        utterance.pitch = 1.0;
        utterance.volume = 0.8;

        utterance.onerror = (event) => {
          console.error("Speech synthesis error:", event);
        };

        speechSynthesis.speak(utterance);
      }
    } catch (error) {
      console.error("TTS error:", error);
    }
  }

  stopSpeaking() {
    if ("speechSynthesis" in window) {
      speechSynthesis.cancel();
    }
  }

  async initialize() {
    await this.loadTonePreference();
    await this.loadExpanderPreferences();

    if (!this.isChromeAIAvailable()) {
      console.log("Chrome Prompt API is not available in this context");
      this.offlineMode = true;
      return false;
    }

    try {
      const availability = await window.LanguageModel.availability(this.promptOptions);
      console.log("Prompt API availability:", availability);

      if (availability === "unavailable") {
        this.offlineMode = true;
        return false;
      }

      this.isDownloading = availability === "downloading" ||
        availability === "downloadable";

      console.log("Creating Chrome Prompt API session...");
      this.promptSession = await window.LanguageModel.create({
        ...this.promptOptions,
        outputLanguage: "en",
        monitor: (monitor) => {
          monitor.addEventListener("downloadprogress", (event) => {
            console.log("AI model download:", Math.round(event.loaded * 100) + "%");
          });
        },
      });

      this.isDownloading = false;
      this.offlineMode = false;
      console.log("Chrome Prompt API initialized successfully");
      return true;
    } catch (error) {
      console.error("Failed to initialize Chrome Prompt API:", error);
      this.promptSession = null;
      this.isDownloading = false;
      this.offlineMode = true;
      return false;
    }
  }

  async getAISuggestions(text, tone = null) {
    if (!this.promptSession || this.isDownloading) return null;

    const selectedTone = tone || this.currentWritingStyle;
    const toneConfig = this.writingStyleConfig[selectedTone];
    if (!toneConfig) return null;

    try {
      const prompt = [
        "You are Refyne, a careful writing assistant.",
        toneConfig.prompt,
        "Preserve the original meaning, facts, names, and intent. Do not add claims or explanations.",
        "Return only the rewritten text, without quotation marks or commentary.",
        "",
        "Text to rewrite:",
        text,
      ].join("\n");

      const result = await this.runPrompt(prompt);
      if (!result || result.trim() === text.trim()) return null;

      return {
        original: text,
        corrected: result.trim(),
        reason: `${toneConfig.name} version`,
        source: "ai",
        tone: selectedTone,
        toneName: toneConfig.name,
      };
    } catch (error) {
      console.error("Chrome Prompt API writing error:", error);
      return null;
    }
  }

  async summarizeText(text) {
    if (!text || text.length < 100 || !this.promptSession) return null;

    try {
      const prompt = [
        "Summarize the following webpage content into clear, useful key points.",
        "Keep the summary concise, preserve important facts and numbers, and do not invent information.",
        "Use plain text with short bullet points.",
        "",
        "Webpage content:",
        text,
      ].join("\n");

      const summary = await this.runPrompt(prompt);
      return summary && summary.trim() ? summary.trim() : null;
    } catch (error) {
      console.error("Chrome Prompt API summarization error:", error);
      return null;
    }
  }

  applyBasicToneAdjustments(text, tone) {
    let adjustedText = text;

    if (tone === "casual") {
      adjustedText = adjustedText
        .replace(/\bI am\b/g, "I'm")
        .replace(/\bdo not\b/g, "don't")
        .replace(/\bcannot\b/g, "can't")
        .replace(/\bwill not\b/g, "won't")
        .replace(/\bit is\b/g, "it's")
        .replace(/\bthat is\b/g, "that's")
        .replace(/\bwe are\b/g, "we're")
        .replace(/\bthey are\b/g, "they're");
    } else if (tone === "concise") {
      adjustedText = adjustedText
        .replace(/\bdue to the fact that\b/g, "because")
        .replace(/\bin order to\b/g, "to")
        .replace(/\bat this point in time\b/g, "now")
        .replace(/\bwith regard to\b/g, "about")
        .replace(/\bfor the purpose of\b/g, "for")
        .replace(/\bin the event that\b/g, "if")
        .replace(/\bprior to\b/g, "before");
    } else if (tone === "professional") {
      adjustedText = adjustedText
        .replace(/\bget\b/g, "obtain")
        .replace(/\bhelp\b/g, "assist")
        .replace(/\bbuy\b/g, "purchase")
        .replace(/\bshow\b/g, "demonstrate")
        .replace(/\btell\b/g, "inform");
    } else if (tone === "formal") {
      adjustedText = adjustedText
        .replace(/\bcan't\b/g, "cannot")
        .replace(/\bwon't\b/g, "will not")
        .replace(/\bdon't\b/g, "do not")
        .replace(/\bit's\b/g, "it is")
        .replace(/\bthat's\b/g, "that is");
    }

    return adjustedText;
  }

  getOfflineSuggestions(text, tone = null) {
    if (!this.offlineChecker) return null;

    try {
      const suggestion = this.offlineChecker.checkText(text);
      if (suggestion) {
        if (tone) {
          suggestion.corrected = this.applyBasicToneAdjustments(
            suggestion.corrected,
            tone
          );
        }
        suggestion.tone = tone || this.currentWritingStyle;
        suggestion.toneName = this.getToneDisplayName(
          tone || this.currentWritingStyle
        );
      }
      return suggestion;
    } catch (error) {
      console.error("Offline checker error:", error);
      return null;
    }
  }

  async getSuggestions(text, tone = null) {
    if (!text || text.trim().length < 3) return null;
    const selectedTone = tone || this.currentWritingStyle;
    if (this.expanderEnabled) {
      const expansion = this.expandText(text);
      if (expansion) {
        return expansion;
      }
    }
    if (!this.offlineMode && !this.isDownloading) {
      const aiSuggestion = await this.getAISuggestions(text, selectedTone);
      if (aiSuggestion) return aiSuggestion;
    }

    const offlineSuggestion = this.getOfflineSuggestions(text, selectedTone);
    return offlineSuggestion;
  }

  async getStatus() {
    if (!this.isChromeAIAvailable()) {
      return {
        status: "unavailable",
        message: "Chrome AI API Not Available",
        offline: true,
        mode: "offline",
      };
    }

    try {
      const availability = await window.LanguageModel.availability(this.promptOptions);
      if (this.promptSession && !this.isDownloading) {
        return {
          status: "available",
          message: "AI Model Ready",
          offline: false,
          mode: "ai",
        };
      }

      const messages = {
        available: "AI Model Ready - Initializing",
        downloadable: "AI Model Needs Download",
        downloading: "Downloading AI Model",
        unavailable: "AI Model Unavailable",
      };
      const ready = availability === "available" && !!this.promptSession;

      return {
        status: availability,
        message: ready ? "AI Model Ready" : (messages[availability] || "AI Model Unavailable"),
        offline: !ready,
        mode: ready ? "ai" : "offline",
      };
    } catch (error) {
      console.error("Prompt API status check failed:", error);
      return {
        status: "unavailable",
        message: "Error Checking AI Status",
        offline: true,
        mode: "offline",
      };
    }
  }

  isOfflineMode() {
    return this.offlineMode;
  }

  isAIAvailable() {
    return !this.offlineMode && !this.isDownloading && this.promptSession !== null;
  }
}

window.AIEngine = AIEngine;
