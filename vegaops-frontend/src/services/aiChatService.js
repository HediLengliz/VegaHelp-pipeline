import api from './api';

const CHAT_HISTORY_KEY = 'vegaops_chat_history';
const MAX_HISTORY_LENGTH = 100;

// Module-level tracking to prevent multiple simultaneous history requests
let historyRequestPromise = null;
let lastHistoryRequest = 0;

// Track AI service availability to prevent spam
let aiServiceAvailable = true;
let lastAiServiceCheck = 0;
const AI_SERVICE_CHECK_INTERVAL = 30000; // 30 seconds

const aiChatService = {
    sendMessage: async (message, sessionId = null, history = []) => {
        // Check if AI service is known to be unavailable
        if (!aiServiceAvailable && Date.now() - lastAiServiceCheck < AI_SERVICE_CHECK_INTERVAL) {
            throw new Error('AI service is temporarily unavailable. Please try again later.');
        }
        
        try {
            const response = await api.post('/ai/chat', {
                message,
                sessionId,
                history: history.slice(-20) // Send last 20 messages for context
            });
            aiServiceAvailable = true;
            return response.data;
        } catch (error) {
            if (error.response?.status === 404 || error.response?.status === 503) {
                aiServiceAvailable = false;
                lastAiServiceCheck = Date.now();
                console.warn('AI service is not available (404/503). Will retry in 30 seconds.');
                throw new Error('AI service is temporarily unavailable. Please try again later.');
            }
            console.error('Error sending message to AI Agent:', error);
            throw error;
        }
    },

    // Send a message with file attachments to the AI Agent
    sendMessageWithAttachments: async (message, sessionId = null, attachments = []) => {
        try {
            if (!attachments || attachments.length === 0) {
                // No attachments, use regular message endpoint
                return aiChatService.sendMessage(message, sessionId, []);
            }

            // Create FormData for multipart upload
            const formData = new FormData();
            formData.append('message', message || '');
            formData.append('sessionId', sessionId || aiChatService.getSessionId());
            
            // For multiple attachments, upload each file
            // The backend currently supports single file per request on /chat/with-attachment
            // For multiple files, we'll upload them all and the first one goes with the message
            // Additional files are uploaded separately
            
            const primaryFile = attachments[0];
            formData.append('file', primaryFile);

            // Send the main message with the first attachment
            const response = await api.post('/ai/chat/with-attachment', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            // If there are more attachments, upload them separately
            if (attachments.length > 1) {
                const additionalUploads = attachments.slice(1).map(file => {
                    const additionalFormData = new FormData();
                    additionalFormData.append('file', file);
                    additionalFormData.append('sessionId', sessionId || aiChatService.getSessionId());
                    return api.post('/ai/chat/upload', additionalFormData, {
                        headers: {
                            'Content-Type': 'multipart/form-data'
                        }
                    });
                });
                
                // Wait for all additional uploads to complete (don't block on errors)
                await Promise.allSettled(additionalUploads);
            }

            return response.data;
        } catch (error) {
            console.log('AI attachment upload failed:', error.message);
            throw error;
        }
    },

    getSessionId: () => {
        let sessionId = sessionStorage.getItem('ai_session_id');
        if (!sessionId) {
            sessionId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36);
            sessionStorage.setItem('ai_session_id', sessionId);
        }
        return sessionId;
    },

    // Get all chat history from database
    getChatHistory: async () => {
        const now = Date.now();
        
        // Debounce: only allow one request per 5 seconds
        if (now - lastHistoryRequest < 5000) {
            return historyRequestPromise;
        }
        
        lastHistoryRequest = now;
        
        // Return existing promise if request is in flight
        if (historyRequestPromise) {
            return historyRequestPromise;
        }
        
        historyRequestPromise = (async () => {
            try {
                const response = await api.get('/ai/chat/history');
                // Clear auth error on success
                sessionStorage.removeItem('ai_chat_auth_error');
                sessionStorage.removeItem('ai_chat_401_cooldown');
                return response.data;
            } catch (error) {
                // Handle 401 - Authentication error
                if (error.response?.status === 401) {
                    const lastError = parseInt(sessionStorage.getItem('ai_chat_401_cooldown') || '0');
                    
                    // Only log warning once per 60 seconds to prevent console spam
                    if (now - lastError > 60000) {
                        console.warn('Chat history authentication failed (401) - user may need to re-authenticate');
                        sessionStorage.setItem('ai_chat_401_cooldown', now.toString());
                    }
                    sessionStorage.setItem('ai_chat_auth_error', '401');
                    // Return null instead of throwing to prevent UI crash
                    return null;
                }
                // Handle 404 - API endpoint not available yet (expected during development)
                if (error.response?.status === 404) {
                    console.log('Chat history API not available (404), using localStorage');
                    return null;
                }
                // Handle 503/502 - Service unavailable (AI service not running)
                if (error.response?.status === 503 || error.response?.status === 502) {
                    console.log('AI service temporarily unavailable, using localStorage');
                    return null;
                }
                // Handle network errors
                if (!error.response) {
                    console.log('Network error - AI service unreachable, using localStorage');
                    return null;
                }
                console.log('Chat history API error, using localStorage');
                // Fallback to localStorage if API fails
                return null;
            } finally {
                // Clear the promise after a delay to allow future requests
                setTimeout(() => {
                    historyRequestPromise = null;
                }, 5000);
            }
        })();
        
        return historyRequestPromise;
    },

    // Get specific session with messages
    getSession: async (sessionId) => {
        try {
            const response = await api.get(`/ai/chat/session/${sessionId}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching session:', error);
            return null;
        }
    },

    // Delete a chat session
    deleteSession: async (sessionId) => {
        try {
            await api.delete(`/ai/chat/session/${sessionId}`);
            return true;
        } catch (error) {
            console.error('Error deleting session:', error);
            throw error;
        }
    },

    // Permanently delete a session
    permanentlyDeleteSession: async (sessionId) => {
        try {
            await api.delete(`/ai/chat/session/${sessionId}/permanent`);
            return true;
        } catch (error) {
            console.error('Error permanently deleting session:', error);
            throw error;
        }
    },

    // Clear all chat history
    clearAllHistory: async () => {
        try {
            await api.delete('/ai/chat/history');
            return true;
        } catch (error) {
            console.error('Error clearing all history:', error);
            throw error;
        }
    },

    // Update session title
    updateSessionTitle: async (sessionId, title) => {
        try {
            await api.put(`/ai/chat/session/${sessionId}/title`, { title });
            return true;
        } catch (error) {
            console.error('Error updating session title:', error);
            throw error;
        }
    },

    // Sync local chats to database (for migration)
    syncLocalChats: async (localChats) => {
        if (!localChats || localChats.length === 0) return true;
        
        // Skip sync if AI service is known to be unavailable
        if (!aiServiceAvailable) {
            console.log('AI service unavailable, skipping local chat sync');
            return false;
        }
        
        try {
            // Check if API is available first
            try {
                await api.get('/ai/chat/history');
                aiServiceAvailable = true;
            } catch (checkError) {
                if (checkError.response?.status === 404 || checkError.response?.status === 503) {
                    aiServiceAvailable = false;
                    console.warn('Chat API not available, skipping sync');
                    return false;
                }
            }
            
            // Upload each local chat to database
            for (const chat of localChats) {
                if (chat.messages && chat.messages.length > 1) {
                    // Save messages one by one to database
                    for (const msg of chat.messages) {
                        if (msg.role !== 'system') {
                            try {
                                await api.post('/ai/chat', {
                                    message: msg.content,
                                    sessionId: chat.id,
                                    history: []
                                });
                            } catch (msgError) {
                                // Silently continue - API might not be available or endpoint changed
                                // This is expected during development or when service is down
                                if (msgError.response?.status === 404) {
                                    // Endpoint not found - stop trying to sync
                                    throw new Error('API endpoint not available');
                                }
                                // Continue with next message for other errors
                            }
                        }
                    }
                }
            }
            
            // Clear local storage after successful sync
            localStorage.removeItem(CHAT_HISTORY_KEY);
            return true;
        } catch (error) {
            // Don't log as error - API might not be available (expected during development)
            console.log('Chat sync skipped - API not available');
            return false;
        }
    },

    // Persist chat history to localStorage (fallback when offline)
    saveChatHistory: (history) => {
        try {
            const trimmed = history.slice(-MAX_HISTORY_LENGTH);
            localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(trimmed));
        } catch (e) {
            console.warn('Failed to save chat history:', e);
        }
    },

    // Load chat history from localStorage (fallback)
    loadChatHistory: () => {
        try {
            const saved = localStorage.getItem(CHAT_HISTORY_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    return parsed;
                }
            }
        } catch (e) {
            console.warn('Failed to load chat history:', e);
        }
        return null;
    },

    // Clear persisted chat history
    clearChatHistory: () => {
        localStorage.removeItem(CHAT_HISTORY_KEY);
        sessionStorage.removeItem('ai_session_id');
    },

    // Export chat session to various formats (PDF, DOC, TXT, CSV)
    exportChat: async (sessionId, format = 'pdf') => {
        try {
            const response = await api.get(`/ai/chat/session/${sessionId}/export`, {
                params: { format },
                responseType: 'blob'
            });

            // Check if response is valid
            if (!response.data || response.data.size === 0) {
                throw new Error('Empty response from server');
            }

            // Validate the server actually returned the expected content type
            const contentType = response.headers?.['content-type'] || '';
            if (format === 'pdf' && !contentType.includes('pdf')) {
                throw new Error('Server did not return a valid PDF. Using local fallback.');
            }

            // Create download link with proper MIME type
            const mimeTypes = {
                'pdf': 'application/pdf',
                'doc': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                'csv': 'text/csv',
                'txt': 'text/plain'
            };

            // response.data is already a Blob when responseType:'blob' — use it directly
            const blob = new Blob([response.data], { type: mimeTypes[format] || 'application/octet-stream' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `chat-export-${sessionId}.${format === 'doc' ? 'docx' : format}`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            return true;
        } catch (error) {
            // Handle specific error cases silently (expected during development)
            if (error.response?.status === 404) {
                console.log('Export API not available (404)');
                throw new Error('Export API not available. Using local fallback.');
            } else if (error.response?.status === 401) {
                console.log('Export authentication failed (401)');
                throw new Error('Please log in again to export chats.');
            }
            console.log('Export error:', error.message);
            throw error;
        }
    }
};

export default aiChatService;
