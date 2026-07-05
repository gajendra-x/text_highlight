console.log("Highlight Saver: Content script loaded.");

let bubble = null;
let currentSelection = "";
let selectionTimeout = null;

function createBubble() {
  if (bubble) return;
  bubble = document.createElement("div");
  bubble.className = "highlight-saver-bubble hs-animate-in";
  bubble.style.display = "none";
  bubble.innerHTML = `
    <svg viewBox="0 0 24 24"><path d="M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z"/></svg>
    <span>Save Highlight?</span>
  `;
  document.body.appendChild(bubble);

  bubble.addEventListener("mousedown", (e) => {
    e.preventDefault(); 
    e.stopPropagation();
  });

  bubble.addEventListener("click", (e) => {
    e.stopPropagation();
    saveHighlight();
  });
}

function generateId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

function saveHighlight() {
  if (!currentSelection) return;

  const savedText = currentSelection;
  currentSelection = ""; // Clear immediately to prevent double clicks

  // Capture surrounding context
  let context = "";
  try {
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const parent = range.commonAncestorContainer.parentElement;
      if (parent && parent.innerText) {
        // Grab text from parent, but truncate to keep it reasonable
        context = parent.innerText.substring(0, 1000);
      }
    }
  } catch (e) {
    console.warn("Could not capture context", e);
  }

  const highlightData = {
    text: savedText,
    context: context, 
    url: window.location.href,
    title: document.title,
    hostname: window.location.hostname,
    timestamp: Date.now(),
    id: generateId()
  };

  chrome.storage.local.get({ highlights: [] }, (data) => {
    if (chrome.runtime.lastError) {
      console.error("Error reading highlights:", chrome.runtime.lastError);
      return;
    }
    
    // Simplifed array update to prevent silent async callback failures
    const updatedHighlights = [highlightData, ...data.highlights];

    chrome.storage.local.set({ highlights: updatedHighlights }, () => {
      // Clear visual states
      hideBubble();
      window.getSelection().removeAllRanges();

      if (chrome.runtime.lastError) {
        console.error("Save failed:", chrome.runtime.lastError.message);
        return;
      }
      
      console.log("Highlight saved!");
      showToast();
      highlightTextOnPage(savedText);
    });
  });
}

function showToast() {
  let toast = document.getElementById("hs-toast-notification");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "hs-toast-notification";
    toast.className = "hs-toast";
    toast.innerHTML = `
      <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
      <span>Highlight Saved!</span>
    `;
    document.body.appendChild(toast);
  }
  
  // Force reflow
  void toast.offsetWidth;
  toast.classList.add("hs-toast-show");
  
  setTimeout(() => {
    toast.classList.remove("hs-toast-show");
  }, 3000);
}

function showBubble(rect) {
  if (!bubble) createBubble();
  
  // Position bubble above the selection
  const scrollY = window.pageYOffset;
  const scrollX = window.pageXOffset;
  
  bubble.style.display = "flex";
  
  // Force layout readback to get accurate width before positioning
  const bubbleRect = bubble.getBoundingClientRect();
  
  bubble.style.top = `${rect.top + scrollY - 45}px`;
  bubble.style.left = `${rect.left + scrollX + rect.width / 2 - bubbleRect.width / 2}px`;
  
  // Ensure it doesn't go off screen
  if (parseFloat(bubble.style.top) < scrollY) {
     bubble.style.top = `${rect.bottom + scrollY + 10}px`;
  }
}

function hideBubble() {
  if (bubble) {
    bubble.style.display = "none";
  }
}

document.addEventListener("mouseup", (e) => {
  if (selectionTimeout) clearTimeout(selectionTimeout);
  
  // Debounce the selection check slightly
  selectionTimeout = setTimeout(() => {
    const selection = window.getSelection();
    
    if (selection && selection.rangeCount > 0) {
      const text = selection.toString().trim();
      if (text && text.length > 0) {
        currentSelection = text;
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        showBubble(rect);
        return;
      }
    }
    
    // If not clicking the bubble, hide it
    if (bubble && !bubble.contains(e.target)) {
      hideBubble();
    }
  }, 150); // 150ms debounce
});

window.addEventListener("resize", hideBubble);
document.addEventListener("selectionchange", () => {
  if (window.getSelection().toString().trim() === "") {
    hideBubble();
  }
});

// Listen for keyboard shortcut from background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "save-highlight-shortcut") {
    // Re-verify selection on shortcut
    const selection = window.getSelection();
    if (selection.toString().trim()) {
      currentSelection = selection.toString().trim();
      saveHighlight();
    }
  }
});

// ==========================================
// Render previously saved highlights on page load
// ==========================================
function highlightTextOnPage(textToHighlight) {
  if (!textToHighlight || textToHighlight.length < 5) return; // Ignore very short texts

  // A very basic text highlighter that finds exact text in text nodes
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
  let node;
  const nodesToWrap = [];

  while (node = walker.nextNode()) {
    if (node.parentElement && node.parentElement.tagName !== 'SCRIPT' && node.parentElement.tagName !== 'STYLE' && node.parentElement.tagName !== 'NOSCRIPT') {
      if (node.nodeValue.includes(textToHighlight)) {
         nodesToWrap.push(node);
      }
    }
  }

  nodesToWrap.forEach(textNode => {
    // Replace the text node with a wrapped element safely
    const span = document.createElement("span");
    const escapedTextNodeValue = textNode.nodeValue.replace(/[&<>'"]/g, 
        tag => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'}[tag] || tag)
    );
    const escapedHighlight = textToHighlight.replace(/[&<>'"]/g, 
        tag => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'}[tag] || tag)
    );

    span.innerHTML = escapedTextNodeValue.replace(
      new RegExp(escapedHighlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), 
      `<span class="hs-saved-highlight" title="Saved by Highlight Saver">$&</span>`
    );
    
    // Only replace if we actually made a change
    if (span.innerHTML !== escapedTextNodeValue) {
        textNode.parentNode.replaceChild(span, textNode);
    }
  });
}

// Load existing highlights for this URL on page load
chrome.storage.local.get({ highlights: [] }, (data) => {
  const currentUrl = window.location.href;
  const pageHighlights = data.highlights.filter(h => h.url === currentUrl);
  
  if (pageHighlights.length > 0) {
    console.log(`Highlight Saver: Found ${pageHighlights.length} highlights for this page.`);
    // Give the page a moment to fully render DOM before highlighting
    setTimeout(() => {
        pageHighlights.forEach(h => {
            highlightTextOnPage(h.text);
        });
    }, 1000);
  }
});
