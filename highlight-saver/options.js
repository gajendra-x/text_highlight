const PROVIDER_CONFIG = {
  groq: {
    keyStorage: "groqApiKey",
    label: "Groq API Key",
    placeholder: "gsk_...",
    hint: "Recommended: llama-3.3-70b-versatile for balanced quality and speed.",
    models: [
      { value: "llama-3.3-70b-versatile", label: "Llama 3.3 70B Versatile" },
      { value: "llama-3.1-8b-instant", label: "Llama 3.1 8B Instant" }
    ]
  },
  mistral: {
    keyStorage: "mistralApiKey",
    label: "Mistral API Key",
    placeholder: "Enter Mistral API key",
    hint: "Recommended: mistral-large-latest for best quality.",
    models: [
      { value: "mistral-large-latest", label: "Mistral Large Latest" },
      { value: "mistral-medium-latest", label: "Mistral Medium Latest" }
    ]
  }
};

function populateModelOptions(provider, selectedModel) {
  const config = PROVIDER_CONFIG[provider];
  const modelSelect = document.getElementById("modelSelect");
  modelSelect.innerHTML = "";

  config.models.forEach((model) => {
    const option = document.createElement("option");
    option.value = model.value;
    option.textContent = model.label;
    if (model.value === selectedModel) {
      option.selected = true;
    }
    modelSelect.appendChild(option);
  });

  if (!modelSelect.value && config.models.length > 0) {
    modelSelect.value = config.models[0].value;
  }
}

function syncProviderFields(provider, items) {
  const config = PROVIDER_CONFIG[provider];
  const apiKeyInput = document.getElementById("apiKey");
  const apiKeyLabel = document.getElementById("apiKeyLabel");
  const modelHint = document.getElementById("modelHint");
  const selectedModel = items.selectedModel;
  const storedKey = items[config.keyStorage] || "";

  apiKeyLabel.textContent = config.label;
  apiKeyInput.placeholder = config.placeholder;
  apiKeyInput.value = storedKey;
  modelHint.textContent = config.hint;
  populateModelOptions(provider, selectedModel);
}

const restoreOptions = () => {
  chrome.storage.local.get(
    {
      aiProvider: "groq",
      selectedModel: "llama-3.3-70b-versatile",
      groqApiKey: "",
      mistralApiKey: ""
    },
    (items) => {
      const provider = PROVIDER_CONFIG[items.aiProvider] ? items.aiProvider : "groq";
      document.getElementById("providerSelect").value = provider;
      syncProviderFields(provider, items);
    }
  );
};

// Saves options to chrome.storage
const saveOptions = () => {
  const provider = document.getElementById("providerSelect").value;
  const selectedModel = document.getElementById("modelSelect").value;
  const apiKey = document.getElementById("apiKey").value.trim();
  const keyStorage = PROVIDER_CONFIG[provider].keyStorage;

  chrome.storage.local.set(
    {
      aiProvider: provider,
      selectedModel: selectedModel,
      [keyStorage]: apiKey
    },
    () => {
      const status = document.getElementById("status");
      if (chrome.runtime.lastError) {
        status.textContent = "Error: " + chrome.runtime.lastError.message;
        status.style.color = "#ff5252";
      } else {
        status.textContent = "Settings saved successfully.";
        status.style.color = "#4CAF50";
      }
      setTimeout(() => {
        status.textContent = "";
      }, 3000);
    }
  );
};

document.addEventListener("DOMContentLoaded", () => {
  restoreOptions();
  const providerSelect = document.getElementById("providerSelect");
  providerSelect.addEventListener("change", () => {
    chrome.storage.local.get(
      {
        selectedModel: PROVIDER_CONFIG[providerSelect.value].models[0].value,
        groqApiKey: "",
        mistralApiKey: ""
      },
      (items) => syncProviderFields(providerSelect.value, items)
    );
  });

  const saveBtn = document.getElementById("saveBtn");
  if (saveBtn) {
    saveBtn.addEventListener("click", saveOptions);
  }
});
