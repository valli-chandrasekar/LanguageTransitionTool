document.addEventListener("DOMContentLoaded", () => {
    // Select essential DOM elements
    const sourceText = document.getElementById("sourceText");
    const translatedText = document.getElementById("translatedText");
    const sourceLang = document.getElementById("sourceLang");
    const targetLang = document.getElementById("targetLang");
    const swapBtn = document.getElementById("swapLanguagesBtn");
    const clearBtn = document.getElementById("clearInputBtn");
    const copyBtn = document.getElementById("copyTextBtn");
    const charCounter = document.getElementById("charCounter");
    const toast = document.getElementById("toastNotification");
    const toastMessage = document.getElementById("toastMessage");
    const translatorForm = document.getElementById("translatorForm");
    const translateBtn = document.getElementById("translateBtn");

    // New Feature elements
    const speakSourceBtn = document.getElementById("speakSourceBtn");
    const speakTargetBtn = document.getElementById("speakTargetBtn");
    const downloadTextBtn = document.getElementById("downloadTextBtn");
    const historySection = document.getElementById("historySection");
    const historyList = document.getElementById("historyList");
    const clearHistoryBtn = document.getElementById("clearHistoryBtn");
    const noHistoryText = document.getElementById("noHistoryText");

    // Trigger voice loading early for SpeechSynthesis
    if (window.speechSynthesis) {
        window.speechSynthesis.getVoices();
        if (window.speechSynthesis.onvoiceschanged !== undefined) {
            window.speechSynthesis.onvoiceschanged = () => {
                window.speechSynthesis.getVoices();
            };
        }
    }

    // Locale mapping for Text-to-Speech voices
    const langLocales = {
        'en': 'en-US',
        'ta': 'ta-IN',
        'hi': 'hi-IN',
        'fr': 'fr-FR',
        'de': 'de-DE'
    };

    // 1. Initialize character count and button visibility states on load
    updateCharCount();
    toggleClearButtonVisibility();
    toggleSpeechButtons();

    // 2. Language Persistence - Restore preferences
    restoreLanguagePreferences();

    // 3. Translation History - Load and save history on startup
    handleHistoryOnStartup();

    // --- EVENT LISTENERS ---

    // Listen to changes in source text to update indicators
    sourceText.addEventListener("input", () => {
        updateCharCount();
        toggleClearButtonVisibility();
        toggleSpeechButtons();
    });

    // Clear input button click handler
    clearBtn.addEventListener("click", () => {
        sourceText.value = "";
        sourceText.focus();
        updateCharCount();
        toggleClearButtonVisibility();
        toggleSpeechButtons();
    });

    // Save language preferences on change
    sourceLang.addEventListener("change", () => {
        localStorage.setItem("translator_sourceLang", sourceLang.value);
    });
    targetLang.addEventListener("change", () => {
        localStorage.setItem("translator_targetLang", targetLang.value);
    });

    // Swap Languages button click handler
    swapBtn.addEventListener("click", () => {
        const tempLang = sourceLang.value;
        sourceLang.value = targetLang.value;
        targetLang.value = tempLang;

        // Persist the swapped selections
        localStorage.setItem("translator_sourceLang", sourceLang.value);
        localStorage.setItem("translator_targetLang", targetLang.value);

        // If translation output exists, swap values for user convenience
        const hasTranslation = translatedText &&
            !translatedText.classList.contains("translated-text-placeholder") &&
            translatedText.innerText.trim() !== "";

        if (hasTranslation) {
            const currentTranslation = translatedText.innerText;
            const currentSource = sourceText.value;

            sourceText.value = currentTranslation;
            translatedText.innerText = currentSource || "Translation will appear here...";

            if (!currentSource) {
                translatedText.className = "translated-text-placeholder";
                if (copyBtn) copyBtn.style.display = "none";
                if (speakTargetBtn) speakTargetBtn.style.display = "none";
                if (downloadTextBtn) downloadTextBtn.style.display = "none";
            } else {
                translatedText.className = "translated-text-content";
                if (copyBtn) copyBtn.style.display = "flex";
                if (speakTargetBtn) speakTargetBtn.style.display = "flex";
                if (downloadTextBtn) downloadTextBtn.style.display = "flex";
            }
        }

        // Trigger swap rotate animation
        swapBtn.style.transform = "rotate(180deg)";
        setTimeout(() => {
            swapBtn.style.transform = "";
        }, 300);

        updateCharCount();
        toggleClearButtonVisibility();
        toggleSpeechButtons();
    });

    // Copy Translation Button handler
    if (copyBtn && translatedText) {
        copyBtn.addEventListener("click", () => {
            const textToCopy = translatedText.innerText;
            if (textToCopy && !translatedText.classList.contains("translated-text-placeholder")) {
                navigator.clipboard.writeText(textToCopy)
                    .then(() => {
                        showToast("Translation copied to clipboard!");
                    })
                    .catch(err => {
                        console.error("Copy failed: ", err);
                    });
            }
        });
    }

    // Text-to-Speech handlers
    if (speakSourceBtn) {
        speakSourceBtn.addEventListener("click", () => {
            speakText(sourceText.value, sourceLang.value);
        });
    }

    if (speakTargetBtn) {
        speakTargetBtn.addEventListener("click", () => {
            const text = translatedText.innerText;
            if (text && !translatedText.classList.contains("translated-text-placeholder")) {
                speakText(text, targetLang.value);
            }
        });
    }

    // Download translation as text file handler
    if (downloadTextBtn) {
        downloadTextBtn.addEventListener("click", () => {
            const text = translatedText.innerText;
            if (text && !translatedText.classList.contains("translated-text-placeholder")) {
                downloadTextFile(text, sourceLang.value, targetLang.value);
            }
        });
    }

    // Clear History Button handler
    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener("click", () => {
            localStorage.setItem("translation_history", JSON.stringify([]));
            renderHistory();
            showToast("History cleared successfully!");
        });
    }

    // Submit state handler (Translating loader)
    translatorForm.addEventListener("submit", () => {
        translateBtn.disabled = true;
        const btnText = translateBtn.querySelector("span");
        const btnArrow = translateBtn.querySelector(".btn-arrow");

        if (btnText) btnText.innerText = "Translating...";
        if (btnArrow) {
            btnArrow.style.animation = "spin 1s linear infinite";
        }
    });

    // --- HELPER FUNCTIONS ---

    // Update char counter label
    function updateCharCount() {
        const length = sourceText.value.length;
        charCounter.innerText = `${length} / 5000`;
        if (length > 4900) {
            charCounter.style.color = "var(--accent-pink)";
        } else {
            charCounter.style.color = "var(--text-muted)";
        }
    }

    // Show/hide source clear button
    function toggleClearButtonVisibility() {
        if (sourceText.value.length > 0) {
            clearBtn.style.display = "flex";
        } else {
            clearBtn.style.display = "none";
        }
    }

    // Show/hide speech buttons depending on contents
    function toggleSpeechButtons() {
        if (speakSourceBtn) {
            speakSourceBtn.style.display = sourceText.value.trim().length > 0 ? "flex" : "none";
        }
    }

    // Speech synthesis helper with active voice querying and matching
    let currentSpeechUtterance = null;
    function speakText(text, langCode) {
        if (!text.trim()) return;

        const audio = new Audio(
            `/tts?text=${encodeURIComponent(text)}&lang=${langCode}`
        );

        audio.play().catch(err => {
            console.error("Audio playback failed:", err);
        });
    }

    // Download text as a file helper
    function downloadTextFile(text, fromLang, toLang) {
        const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const dateStr = new Date().toISOString().slice(0, 10);

        a.href = url;
        a.download = `translation_${fromLang}_to_${toLang}_${dateStr}.txt`;
        document.body.appendChild(a);
        a.click();

        // Cleanup
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast("File downloaded successfully!");
    }

    // Restore language dropdown states from localStorage
    function restoreLanguagePreferences() {
        // Only restore defaults if we are not displaying output from a translation submit
        const hasTextInTextarea = sourceText.value.trim().length > 0;

        if (!hasTextInTextarea) {
            const savedSource = localStorage.getItem("translator_sourceLang");
            const savedTarget = localStorage.getItem("translator_targetLang");

            if (savedSource) {
                sourceLang.value = savedSource;
            }
            if (savedTarget) {
                targetLang.value = savedTarget;
            }
        }
    }

    // Handle saving translations and loading history list on load
    function handleHistoryOnStartup() {
        const hasTranslation = translatedText &&
            !translatedText.classList.contains("translated-text-placeholder") &&
            translatedText.innerText.trim() !== "";
        const sourceVal = sourceText.value.trim();
        const translatedVal = translatedText ? translatedText.innerText.trim() : "";

        let history = JSON.parse(localStorage.getItem("translation_history")) || [];

        // Save current translation if it exists and is new
        if (hasTranslation && sourceVal) {
            const isDuplicate = history.length > 0 &&
                history[0].inputText === sourceVal &&
                history[0].source === sourceLang.value &&
                history[0].target === targetLang.value;

            if (!isDuplicate) {
                const historyItem = {
                    id: Date.now(),
                    source: sourceLang.value,
                    target: targetLang.value,
                    inputText: sourceVal,
                    translatedText: translatedVal,
                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                };

                // Add to start and limit to 5 items
                history.unshift(historyItem);
                if (history.length > 5) {
                    history = history.slice(0, 5);
                }
                localStorage.setItem("translation_history", JSON.stringify(history));
            }
        }

        // Render history in UI
        renderHistory();
    }

    // Render history records in DOM
    function renderHistory() {
        const history = JSON.parse(localStorage.getItem("translation_history")) || [];

        // Remove existing history elements (excluding the placeholder text)
        const items = historyList.querySelectorAll(".history-card");
        items.forEach(item => item.remove());

        if (history.length === 0) {
            noHistoryText.style.display = "block";
            return;
        }

        noHistoryText.style.display = "none";

        // Create cards for each translation record
        history.forEach(item => {
            const card = document.createElement("div");
            card.className = "history-card";
            card.dataset.id = item.id;

            card.innerHTML = `
                <div class="history-card-content">
                    <div class="history-card-meta">
                        <span class="history-lang-badge">${item.source} ➔ ${item.target}</span>
                        <span class="history-time">${item.timestamp}</span>
                    </div>
                    <div class="history-texts">
                        <span class="history-text-in">${escapeHtml(item.inputText)}</span>
                        <span class="history-text-out">${escapeHtml(item.translatedText)}</span>
                    </div>
                </div>
                <button type="button" class="delete-history-item-btn" title="Delete record">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" x2="6" y1="6" y2="18"/>
                        <line x1="6" x2="18" y1="6" y2="18"/>
                    </svg>
                </button>
            `;

            // Card click behavior (Restore Translation State)
            card.addEventListener("click", (e) => {
                // Ignore click if user is deleting the item
                if (e.target.closest(".delete-history-item-btn")) {
                    return;
                }

                sourceText.value = item.inputText;
                sourceLang.value = item.source;
                targetLang.value = item.target;

                // Save selected states
                localStorage.setItem("translator_sourceLang", item.source);
                localStorage.setItem("translator_targetLang", item.target);

                translatedText.innerText = item.translatedText;
                translatedText.className = "translated-text-content";

                // Update UI button visibility
                if (copyBtn) copyBtn.style.display = "flex";
                if (speakTargetBtn) speakTargetBtn.style.display = "flex";
                if (downloadTextBtn) downloadTextBtn.style.display = "flex";

                updateCharCount();
                toggleClearButtonVisibility();
                toggleSpeechButtons();
                sourceText.focus();

                showToast("History record loaded!");
            });

            // Individual Delete handler
            const deleteBtn = card.querySelector(".delete-history-item-btn");
            deleteBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                deleteHistoryItem(item.id);
            });

            historyList.appendChild(card);
        });
    }

    // Delete a single item from the history list
    function deleteHistoryItem(id) {
        let history = JSON.parse(localStorage.getItem("translation_history")) || [];
        history = history.filter(item => item.id !== id);
        localStorage.setItem("translation_history", JSON.stringify(history));
        renderHistory();
        showToast("Record deleted.");
    }

    // Helper: Show custom toast message
    let toastTimeout;
    function showToast(message) {
        if (toastTimeout) {
            clearTimeout(toastTimeout);
            toast.classList.remove("show");
        }

        toastMessage.innerText = message;
        toast.classList.add("show");

        toastTimeout = setTimeout(() => {
            toast.classList.remove("show");
        }, 2500);
    }

    // Helper: Escape HTML string to prevent XSS in rendering client-side content
    function escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
});

// CSS Injection for dynamic submit spinning arrow keyframes
const style = document.createElement('style');
style.textContent = `
@keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}
`;
document.head.appendChild(style);
