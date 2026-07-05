let allHighlights = [];

document.addEventListener("DOMContentLoaded", () => {
    loadHighlights();
    setupEventListeners();
});

// Helper for preventing XSS
function escapeHtml(str) {
    if (!str) return "";
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

function setupEventListeners() {
    const searchInput = document.getElementById("searchInput");
    searchInput.addEventListener("input", () => {
        renderHighlights(searchInput.value);
    });

    document.getElementById("exportBtn").addEventListener("click", () => {
        exportHighlights();
    });
}

function loadHighlights(query = "") {
    chrome.storage.local.get({ highlights: [] }, (data) => {
        allHighlights = data.highlights;
        renderHighlights(query || document.getElementById("searchInput").value);
    });
}

function renderHighlights(query = "") {
    const list = document.getElementById("highlights-list");
    const countEl = document.getElementById("count");
    const emptyState = document.getElementById("empty-state");
    
    let highlights = [...allHighlights];
    
    if (query) {
        const lowerQuery = query.toLowerCase();
        highlights = highlights.filter(h => {
            if (!h) return false;
            return (h.text || '').toLowerCase().includes(lowerQuery) || 
                   (h.hostname || '').toLowerCase().includes(lowerQuery);
        });
    }

    countEl.textContent = `${highlights.length} highlight${highlights.length === 1 ? '' : 's'}`;
    
    // Always clear the list before rendering
    list.innerHTML = "";
    
    if (highlights.length === 0) {
        if (emptyState) emptyState.style.display = "block";
        list.innerHTML = "";
        return;
    }

    if (emptyState) emptyState.style.display = "none";
    list.innerHTML = "";
    highlights.forEach((h) => {
        const card = createHighlightCard(h);
        list.appendChild(card);
    });
}

function createHighlightCard(h) {
    if (!h) return document.createElement("div"); // Fault tolerance for nulls

    const card = document.createElement("div");
    card.className = "card";
    card.dataset.id = h.id || "unknown";

    let dateStr = "Unknown Date";
    try {
        if (h.timestamp) {
            dateStr = new Date(h.timestamp).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        }
    } catch (e) {
        console.warn("Invalid date format", h.timestamp);
    }

    // Default fallbacks for all properties
    const text = h.text || "";
    const hostname = h.hostname || "Unknown Source";
    const url = h.url || "";

    // Create a Text Fragment link safely
    const snippetForUrl = encodeURIComponent(text.substring(0, 100));
    let targetUrl = url.includes('#') ? url : `${url}#:~:text=${snippetForUrl}`;
    
    // Validate protocol (prevent javascript: links)
    if (!targetUrl.startsWith('http')) {
        targetUrl = 'about:blank';
    }

    card.innerHTML = `
        <div class="card-meta">
            <a href="${escapeHtml(targetUrl)}" target="_blank" class="card-site" title="Go to source">
                ${escapeHtml(hostname)}
                <svg viewBox="0 0 24 24" width="12" height="12"><path fill="currentColor" d="M14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7zm-2 16H5V5h7V3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7z"/></svg>
            </a>
            <span class="card-date">${escapeHtml(dateStr)}</span>
        </div>
        <div class="card-text">"${escapeHtml(text)}"</div>
        <div class="card-actions">
            <div class="ai-group">
                <button class="btn-summarize" data-action="ai-summarize" title="Summarize">
                    <svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M14 17H4v2h10v-2zm6-8H4v2h16V9zM4 15h16v-2H4v2zM4 5v2h16V5H4z"/></svg>
                </button>
                <button class="btn-summarize" data-action="ai-simplify" title="Simplify">
                    <svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z"/></svg>
                </button>
                <button class="btn-summarize" data-action="ai-takeaways" title="Key Takeaways">
                    <svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M7 15h7v2H7zm0-4h10v2H7zm0-4h10v2H7zm11-4H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 18H6V5h12v16z"/></svg>
                </button>
            </div>
            <button class="btn-delete" data-action="delete" title="Delete">
                <svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
            </button>
        </div>
        <div class="summary-container"></div>
    `;

    card.querySelector('[data-action="delete"]').addEventListener("click", () => {
        deleteHighlight(h.id);
    });

    const aiButtons = card.querySelectorAll('[data-action^="ai-"]');
    aiButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const type = btn.dataset.action.replace("ai-", "");
            summarizeHighlight(h.text, h.context, h.hostname, h.title, card.querySelector(".summary-container"), btn, type);
        });
    });

    return card;
}

function deleteHighlight(id) {
    const list = document.getElementById("highlights-list");
    const card = list.querySelector(`.card[data-id="${id}"]`);
    
    // Immediate UI removal
    if (card) {
        card.classList.add("hs-fade-out"); // Optional animation if we had the CSS
        setTimeout(() => card.remove(), 200);
    }

    chrome.storage.local.get({ highlights: [] }, (data) => {
        const updated = data.highlights.filter(h => h.id !== id);
        chrome.storage.local.set({ highlights: updated }, () => {
            allHighlights = updated;
            renderHighlights(document.getElementById("searchInput").value);
        });
    });
}

async function summarizeHighlight(text, context, hostname, title, container, button, actionType) {
    const existing = container.querySelector(".summary-box");
    if (existing) existing.remove();

    const originalHtml = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<svg class="hs-spin" viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M12 4V2C6.48 2 2 6.48 2 12h2c0-4.41 3.59-8 8-8z"/></svg>`;

    try {
        const response = await chrome.runtime.sendMessage({ 
            action: "summarize-api", 
            text: text, 
            context: context,
            hostname: hostname,
            title: title,
            aiAction: actionType 
        });
        
        const summaryBox = document.createElement("div");
        summaryBox.className = "summary-box hs-animate-in";
        
        if (response && response.success) {
            const resultTitle = actionType === "simplify" ? "AI Explanation" : (actionType === "takeaways" ? "Key Takeaways" : "AI Summary");
            const formattedSummary = formatMarkdown(response.summary);
            summaryBox.innerHTML = `<strong>${resultTitle}:</strong> ${formattedSummary}`;
        } else {
            summaryBox.innerHTML = `<strong>Error:</strong> ${escapeHtml(response?.error || 'Failed to process')}`;
            summaryBox.style.borderLeftColor = "#ff5252";
        }
        
        container.appendChild(summaryBox);
    } catch (error) {
        console.error("AI action failed", error);
    } finally {
        button.disabled = false;
        button.innerHTML = originalHtml;
    }
}

function exportHighlights() {
    chrome.storage.local.get({ highlights: [] }, (data) => {
        if (data.highlights.length === 0) return;
        const blob = new Blob([JSON.stringify(data.highlights, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `highlights_export_${new Date().toISOString().slice(0,10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });
}

function formatMarkdown(text) {
    if (!text) return "";
    const safeText = escapeHtml(text);
    return safeText
        .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')
        .replace(/^\s*[\*\-]\s+/gm, '• ')
        .replace(/\n/g, '<br>');
}
