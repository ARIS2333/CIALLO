// options.js - Configuration page functionality

document.addEventListener('DOMContentLoaded', function() {
    const apiKeyInput = document.getElementById('api-key');
    const apiProviderSelect = document.getElementById('api-provider');
    const modelSelect = document.getElementById('model');
    const systemPromptTextarea = document.getElementById('system-prompt');
    const saveBtn = document.getElementById('save-btn');
    const resetBtn = document.getElementById('reset-btn');

    // Load saved settings when the page loads
    loadSettings();

    saveBtn.addEventListener('click', saveSettings);
    resetBtn.addEventListener('click', resetSettings);

    async function loadSettings() {
        try {
            // In a real implementation, you would load from chrome.storage
            // For now, we'll use localStorage for development
            if (typeof chrome !== 'undefined' && chrome.storage) {
                const result = await chrome.storage.sync.get([
                    'apiKey', 
                    'apiProvider', 
                    'model', 
                    'systemPrompt'
                ]);
                
                if (result.apiKey) apiKeyInput.value = result.apiKey;
                if (result.apiProvider) apiProviderSelect.value = result.apiProvider;
                if (result.model) modelSelect.value = result.model;
                if (result.systemPrompt) systemPromptTextarea.value = result.systemPrompt;
            } else {
                // Fallback to localStorage for development
                const savedApiKey = localStorage.getItem('apiKey');
                const savedApiProvider = localStorage.getItem('apiProvider');
                const savedModel = localStorage.getItem('model');
                const savedSystemPrompt = localStorage.getItem('systemPrompt');
                
                if (savedApiKey) apiKeyInput.value = savedApiKey;
                if (savedApiProvider) apiProviderSelect.value = savedApiProvider;
                if (savedModel) modelSelect.value = savedModel;
                if (savedSystemPrompt) systemPromptTextarea.value = savedSystemPrompt;
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    }

    async function saveSettings() {
        const settings = {
            apiKey: apiKeyInput.value,
            apiProvider: apiProviderSelect.value,
            model: modelSelect.value,
            systemPrompt: systemPromptTextarea.value
        };

        try {
            if (typeof chrome !== 'undefined' && chrome.storage) {
                await chrome.storage.sync.set(settings);
                showStatus('Settings saved successfully!', 'success');
            } else {
                // Fallback to localStorage for development
                Object.keys(settings).forEach(key => {
                    localStorage.setItem(key, settings[key]);
                });
                showStatus('Settings saved to localStorage!', 'success');
            }
        } catch (error) {
            console.error('Error saving settings:', error);
            showStatus('Error saving settings: ' + error.message, 'error');
        }
    }

    function resetSettings() {
        if (confirm('Are you sure you want to reset all settings to default?')) {
            apiKeyInput.value = '';
            apiProviderSelect.value = 'openai';
            modelSelect.value = 'gpt-4';
            systemPromptTextarea.value = '';
            
            saveSettings();
        }
    }

    function showStatus(message, type) {
        // Create status element if it doesn't exist
        let statusEl = document.getElementById('status');
        if (!statusEl) {
            statusEl = document.createElement('div');
            statusEl.id = 'status';
            statusEl.style.cssText = `
                margin-top: 10px;
                padding: 10px;
                border-radius: 4px;
                ${type === 'success' ? 
                    'background-color: #d4edda; color: #155724; border: 1px solid #c3e6cb;' :
                    'background-color: #f8d7da; color: #721c24; border: 1px solid #f5c6cb;'}
            `;
            document.querySelector('.button-container').insertAdjacentElement('beforebegin', statusEl);
        }
        
        statusEl.textContent = message;
        statusEl.style.display = 'block';
        
        // Auto-hide after 3 seconds
        setTimeout(() => {
            statusEl.style.display = 'none';
        }, 3000);
    }
});