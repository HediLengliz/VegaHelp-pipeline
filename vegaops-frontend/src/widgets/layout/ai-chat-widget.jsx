import React, { useState, useEffect, useRef, useCallback } from "react";
import {
    XMarkIcon, 
    PaperAirplaneIcon, 
    ArrowsPointingOutIcon, 
    ArrowsPointingInIcon, 
    TrashIcon,
    ClipboardIcon,
    CheckIcon,
    PlusIcon,
    DocumentArrowDownIcon,
    FolderIcon,
    ClockIcon,
    XCircleIcon,
    DocumentIcon,
    PhotoIcon,
    DocumentTextIcon,
    CodeBracketIcon,
    TableCellsIcon,
    ChatBubbleLeftRightIcon,
    DocumentArrowUpIcon as DocumentArrowUpIconSolid,
    ExclamationTriangleIcon
} from "@heroicons/react/24/solid";
import { 
    TrashIcon as TrashIconOutline,
    ArrowDownTrayIcon,
    DocumentArrowUpIcon,
    DocumentTextIcon as DocumentTextIconOutline,
    TableCellsIcon as TableCellsIconOutline,
    DocumentIcon as DocumentIconOutline
} from "@heroicons/react/24/outline";
import aiChatService from "@/services/aiChatService";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "react-hot-toast";
import jsPDF from "jspdf";

// VegaNext Logo Component with adaptive background - ENHANCED for clarity
const VegaLogo = ({ className = "h-8 w-8", isAnimated = false, showBackground = false, size = "normal" }) => {
    // Size presets for better clarity at different sizes
    const sizeClasses = {
        small: "h-6 w-6",
        normal: "h-8 w-8", 
        medium: "h-10 w-10",
        large: "h-14 w-14",
        xl: "h-20 w-20"
    };
    
    const actualClass = sizeClasses[size] || className;
    
    return (
        <div className={`relative ${showBackground ? 'p-3 rounded-2xl bg-white/95 dark:bg-gray-800/95 shadow-xl border-2 border-[#1a6386]/20 dark:border-[#207ba7]/30' : ''}`}>
            {showBackground && isAnimated && (
                <div className="absolute inset-0 rounded-2xl overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-[#1a6386]/20 to-[#207ba7]/20 dark:from-[#1a6386]/30 dark:to-[#207ba7]/30" />
                    <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-transparent via-white/10 to-transparent" />
                </div>
            )}
            <img 
                src="/veganext.png" 
                alt="VegaBot" 
                className={`${actualClass} object-contain relative z-10 ${isAnimated ? 'animate-pulse-soft' : ''}`}
                style={{ 
                    filter: 'drop-shadow(0 2px 4px rgba(26, 99, 134, 0.3)) contrast(1.1) saturate(1.1)',
                    imageRendering: '-webkit-optimize-contrast',
                    transform: 'translateZ(0)',
                    backfaceVisibility: 'hidden'
                }}
            />
        </div>
    );
};

// Animated Background Component - auto adapts to light/dark mode
const AnimatedBackground = () => (
    <div className="absolute inset-0 overflow-hidden rounded-2xl">
        {/* Base gradient - adapts via dark: classes */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/80 via-white/90 to-cyan-50/80 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 transition-colors duration-300" />
        
        {/* Floating particles */}
        <div className="absolute inset-0">
            {[...Array(12)].map((_, i) => (
                <div
                    key={i}
                    className="absolute w-1 h-1 rounded-full bg-[#1a6386]/30 dark:bg-[#207ba7]/50 animate-float"
                    style={{
                        left: `${15 + (i * 7) % 70}%`,
                        top: `${15 + (i * 11) % 70}%`,
                        animationDelay: `${i * 0.4}s`,
                        animationDuration: `${4 + (i % 3)}s`,
                    }}
                />
            ))}
        </div>
        
        {/* Subtle grid pattern */}
        <div 
            className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]"
            style={{
                backgroundImage: `
                    linear-gradient(to right, #1a6386 1px, transparent 1px),
                    linear-gradient(to bottom, #1a6386 1px, transparent 1px)
                `,
                backgroundSize: '14px 14px'
            }}
        />
    </div>
);

const DEFAULT_GREETING = { role: "assistant", content: "Hello! I'm VegaBot, your IT operations assistant. How can I help you today?" };

const USER_GREETING = {
    role: "assistant",
    content: "Hi! I'm VegaBot, your personal IT helper 👋\n\nI can help you with:\n• **Tickets** — submit, check status, or follow up on a support request\n• **My Device** — questions about your assigned computer\n• **VPN** — connection issues, setup help\n• **Passwords** — how to reset or change your password\n• **MFA** — setting up or troubleshooting multi-factor authentication\n• **General IT questions** — anything else work-related\n\nWhat can I help you with today?"
};

// Quick suggestions shown in the USER role empty state
const USER_SUGGESTIONS = [
    "How do I connect to VPN?",
    "I can't log in to my account",
    "My computer is running slow",
    "How do I reset my password?",
    "Set up MFA on my phone",
    "Create a new support ticket",
];

// Allowed file types for upload
const ALLOWED_FILE_TYPES = {
    'image/png': { icon: PhotoIcon, label: 'PNG Image' },
    'image/jpeg': { icon: PhotoIcon, label: 'JPEG Image' },
    'image/jpg': { icon: PhotoIcon, label: 'JPG Image' },
    'image/svg+xml': { icon: PhotoIcon, label: 'SVG Image' },
    'application/pdf': { icon: DocumentIcon, label: 'PDF Document' },
    'application/msword': { icon: DocumentTextIcon, label: 'Word Document' },
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { icon: DocumentTextIcon, label: 'Word Document' },
    'text/plain': { icon: DocumentTextIcon, label: 'Text File' },
    'text/csv': { icon: TableCellsIcon, label: 'CSV File' },
    'application/json': { icon: CodeBracketIcon, label: 'JSON File' },
    'text/xml': { icon: CodeBracketIcon, label: 'XML File' },
    'application/xml': { icon: CodeBracketIcon, label: 'XML File' },
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

// Copy button component for code blocks
function CopyButton({ text }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    };

    return (
        <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium
                       text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200
                       hover:bg-gray-100 dark:hover:bg-gray-700 transition-all"
            title="Copy to clipboard"
        >
            {copied ? (
                <>
                    <CheckIcon className="h-3 w-3 text-green-500" />
                    <span className="text-green-500">Copied!</span>
                </>
            ) : (
                <>
                    <ClipboardIcon className="h-3 w-3" />
                    <span>Copy</span>
                </>
            )}
        </button>
    );
}

// File attachment preview component
function FileAttachment({ file, onRemove }) {
    const fileType = ALLOWED_FILE_TYPES[file.type] || { icon: DocumentIcon, label: 'File' };
    const Icon = fileType.icon;
    
    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    return (
        <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 dark:bg-blue-900/20 
                        border border-blue-200 dark:border-blue-800 rounded-lg">
            <Icon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">
                    {file.name}
                </p>
                <p className="text-[10px] text-gray-500 dark:text-gray-400">
                    {formatFileSize(file.size)}
                </p>
            </div>
            <button 
                onClick={onRemove}
                className="p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded transition-colors"
            >
                <XCircleIcon className="h-4 w-4 text-red-500" />
            </button>
        </div>
    );
}

// Modern confirm dialog component (replaces native confirm())
function ConfirmDialog({ isOpen, title, message, confirmLabel = "Delete", cancelLabel = "Cancel", onConfirm, onCancel, variant = "danger" }) {
    if (!isOpen) return null;
    const colors = variant === "danger"
        ? { icon: "bg-red-100 dark:bg-red-900/30", iconText: "text-red-600 dark:text-red-400", btn: "bg-red-600 hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-700" }
        : { icon: "bg-amber-100 dark:bg-amber-900/30", iconText: "text-amber-600 dark:text-amber-400", btn: "bg-amber-600 hover:bg-amber-700 dark:bg-amber-600 dark:hover:bg-amber-700" };

    return (
        <div className="absolute inset-0 bg-black/50 dark:bg-black/70 z-50 flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 max-w-xs w-full overflow-hidden animate-scale-in">
                <div className="p-5 text-center">
                    <div className={`mx-auto w-12 h-12 rounded-full ${colors.icon} flex items-center justify-center mb-3`}>
                        <ExclamationTriangleIcon className={`h-6 w-6 ${colors.iconText}`} />
                    </div>
                    <h4 className="text-base font-semibold text-gray-900 dark:text-white mb-1">{title}</h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{message}</p>
                </div>
                <div className="flex border-t border-gray-100 dark:border-gray-700">
                    <button
                        onClick={onCancel}
                        className="flex-1 py-3 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors border-r border-gray-100 dark:border-gray-700"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        onClick={onConfirm}
                        className={`flex-1 py-3 text-sm font-medium text-white ${colors.btn} transition-colors`}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

// Chat history sidebar component
function ChatHistorySidebar({ 
    isOpen, 
    onClose, 
    chats, 
    currentChatId, 
    onSelectChat, 
    onDeleteChat, 
    onNewChat,
    onExportChat,
    isLoading
}) {
    if (!isOpen) return null;

    return (
        <div className="absolute inset-y-0 left-0 w-64 bg-gray-50 dark:bg-gray-900 
                        border-r border-gray-200 dark:border-gray-700 z-10 flex flex-col">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <h3 className="font-semibold text-gray-800 dark:text-white flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1a6386] to-[#207ba7] flex items-center justify-center p-1 shadow-lg">
                        <VegaLogo size="normal" showBackground={false} />
                    </div>
                    <span className="text-lg">Chat History</span>
                </h3>
                <button 
                    onClick={onClose}
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                >
                    <XMarkIcon className="h-4 w-4 text-gray-500" />
                </button>
            </div>
            
            <div className="p-3">
                <button
                    onClick={onNewChat}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 
                             bg-[#1a6386] hover:bg-[#165370] text-white rounded-lg 
                             transition-colors text-sm font-medium"
                >
                    <PlusIcon className="h-4 w-4" />
                    New Chat
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                        <div className="w-6 h-6 border-2 border-gray-300 border-t-[#1a6386] rounded-full animate-spin mb-2"></div>
                        <p className="text-sm">Loading history...</p>
                    </div>
                ) : chats.length === 0 ? (
                    <p className="text-center text-gray-400 text-sm py-8">
                        No chat history yet
                    </p>
                ) : (
                    chats.map((chat) => (
                        <div
                            key={chat.id}
                            onClick={() => onSelectChat(chat.id)}
                            className={`group flex items-center gap-2 p-3 rounded-lg cursor-pointer
                                      transition-all ${currentChatId === chat.id 
                                        ? 'bg-blue-100 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800' 
                                        : 'hover:bg-gray-100 dark:hover:bg-gray-800 border border-transparent'}`}
                        >
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#1a6386]/20 to-[#207ba7]/20 dark:from-[#1a6386]/30 dark:to-[#207ba7]/30 flex items-center justify-center p-1 shrink-0">
                                <VegaLogo size="small" showBackground={false} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">
                                    {chat.title || 'New Chat'}
                                </p>
                                <p className="text-[10px] text-gray-400">
                                    {new Date(chat.timestamp).toLocaleDateString()}
                                </p>
                            </div>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                    onClick={(e) => { e.stopPropagation(); onExportChat(chat.id); }}
                                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                                    title="Export chat"
                                >
                                    <ArrowDownTrayIcon className="h-3 w-3 text-gray-500" />
                                </button>
                                <button
                                    onClick={(e) => { e.stopPropagation(); onDeleteChat(chat.id); }}
                                    className="p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"
                                    title="Delete chat"
                                >
                                    <TrashIconOutline className="h-3 w-3 text-red-500" />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

export function AiChatWidget() {
    const { user } = useAuth();
    const userId = user?.id || user?.sub || 'anonymous';
    const isEndUser = user?.role === 'USER';
    const activeGreeting = isEndUser ? USER_GREETING : DEFAULT_GREETING;
    const [isOpen, setIsOpen] = useState(false);
    const [isMaximized, setIsMaximized] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [message, setMessage] = useState("");
    const [attachments, setAttachments] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isHistoryLoading, setIsHistoryLoading] = useState(true);
    const fileInputRef = useRef(null);
    const chatContainerRef = useRef(null);

    // Chat history management
    const [chats, setChats] = useState([]);
    const [currentChatId, setCurrentChatId] = useState(null);
    const [chatHistory, setChatHistory] = useState([activeGreeting]);

    // Confirm dialog state
    const [confirmDialog, setConfirmDialog] = useState({ open: false, type: null, chatId: null });

    // Track auth errors
    const [authError, setAuthError] = useState(false);

    // Track if we've already attempted loading
    const hasLoadedRef = useRef(false);

    // Load chat history from API on mount
    useEffect(() => {
        // Prevent multiple calls on re-mounts
        if (hasLoadedRef.current) return;
        hasLoadedRef.current = true;
        
        const loadChatHistory = async () => {
            setIsHistoryLoading(true);
            setAuthError(false);
            try {
                // First try to fetch from API
                const apiHistory = await aiChatService.getChatHistory();
                
                // Check for 401 error
                if (apiHistory === null && typeof window !== 'undefined') {
                    // API returned null due to error - check if it's auth error
                    const lastError = sessionStorage.getItem('ai_chat_auth_error');
                    if (lastError === '401') {
                        setAuthError(true);
                    }
                }
                
                if (apiHistory && Array.isArray(apiHistory) && apiHistory.length > 0) {
                    // Transform API data to match local format
                    const transformedChats = apiHistory.map(session => ({
                        id: session.sessionId || session.id,
                        title: session.title || 'New Chat',
                        timestamp: session.updatedAt || session.createdAt || new Date().toISOString(),
                        messages: session.messages || [activeGreeting]
                    }));
                    setChats(transformedChats);
                    
                    // Set the most recent chat as current
                    const mostRecent = transformedChats[0];
                    setCurrentChatId(mostRecent.id);
                    setChatHistory(mostRecent.messages || [activeGreeting]);
                } else {
                    // API returned empty - check localStorage for existing chats
                    const saved = localStorage.getItem(`vegaops_chat_sessions_${userId}`);
                    const localChats = saved ? JSON.parse(saved) : [];
                    
                    if (localChats.length > 0) {
                        // Try to sync local chats to database
                        try {
                            await aiChatService.syncLocalChats(localChats);
                            // After sync, fetch again from API
                            const syncedHistory = await aiChatService.getChatHistory();
                            if (syncedHistory && Array.isArray(syncedHistory) && syncedHistory.length > 0) {
                                const transformedChats = syncedHistory.map(session => ({
                                    id: session.sessionId || session.id,
                                    title: session.title || 'New Chat',
                                    timestamp: session.updatedAt || session.createdAt || new Date().toISOString(),
                                    messages: session.messages || [activeGreeting]
                                }));
                                setChats(transformedChats);
                                const mostRecent = transformedChats[0];
                                setCurrentChatId(mostRecent.id);
                                setChatHistory(mostRecent.messages || [activeGreeting]);
                            } else {
                                // Sync didn't work, use local chats
                                setChats(localChats);
                                const savedChatId = localStorage.getItem(`vegaops_current_chat_id_${userId}`);
                                if (savedChatId) {
                                    const chat = localChats.find(c => c.id === savedChatId);
                                    if (chat) {
                                        setCurrentChatId(savedChatId);
                                        setChatHistory(chat.messages || [activeGreeting]);
                                    } else {
                                        setCurrentChatId(localChats[0].id);
                                        setChatHistory(localChats[0].messages || [activeGreeting]);
                                    }
                                } else {
                                    setCurrentChatId(localChats[0].id);
                                    setChatHistory(localChats[0].messages || [activeGreeting]);
                                }
                            }
                        } catch (syncError) {
                            console.warn('Failed to sync local chats:', syncError);
                            // Fall back to localStorage
                            setChats(localChats);
                            const savedChatId = localStorage.getItem(`vegaops_current_chat_id_${userId}`);
                            if (savedChatId) {
                                const chat = localChats.find(c => c.id === savedChatId);
                                if (chat) {
                                    setCurrentChatId(savedChatId);
                                    setChatHistory(chat.messages || [activeGreeting]);
                                } else {
                                    setCurrentChatId(localChats[0].id);
                                    setChatHistory(localChats[0].messages || [activeGreeting]);
                                }
                            } else {
                                setCurrentChatId(localChats[0].id);
                                setChatHistory(localChats[0].messages || [activeGreeting]);
                            }
                        }
                    } else {
                        // No chats anywhere - start fresh
                        setChats([]);
                        setCurrentChatId(null);
                        setChatHistory([activeGreeting]);
                    }
                }
            } catch (error) {
                console.error('Error loading chat history:', error);
                // Check if it's an auth error
                if (error.response?.status === 401) {
                    setAuthError(true);
                    sessionStorage.setItem('ai_chat_auth_error', '401');
                }
                // Fall back to localStorage on API error
                const saved = localStorage.getItem(`vegaops_chat_sessions_${userId}`);
                const localChats = saved ? JSON.parse(saved) : [];
                if (localChats.length > 0) {
                    setChats(localChats);
                    const savedChatId = localStorage.getItem(`vegaops_current_chat_id_${userId}`);
                    if (savedChatId) {
                        const chat = localChats.find(c => c.id === savedChatId);
                        if (chat) {
                            setCurrentChatId(savedChatId);
                            setChatHistory(chat.messages || [activeGreeting]);
                        } else {
                            setCurrentChatId(localChats[0].id);
                            setChatHistory(localChats[0].messages || [activeGreeting]);
                        }
                    } else {
                        setCurrentChatId(localChats[0].id);
                        setChatHistory(localChats[0].messages || [activeGreeting]);
                    }
                } else {
                    setChats([]);
                    setCurrentChatId(null);
                    setChatHistory([activeGreeting]);
                }
            } finally {
                setIsHistoryLoading(false);
            }
        };

        loadChatHistory();
    }, []);

    // Save chats to localStorage (as backup/fallback)
    useEffect(() => {
        if (!isHistoryLoading) {
            localStorage.setItem(`vegaops_chat_sessions_${userId}`, JSON.stringify(chats));
        }
    }, [chats, isHistoryLoading]);

    useEffect(() => {
        if (currentChatId) {
            localStorage.setItem(`vegaops_current_chat_id_${userId}`, currentChatId);
        }
    }, [currentChatId]);

    // Auto-scroll to bottom
    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [chatHistory]);

    // Create new chat
    const handleNewChat = useCallback(() => {
        const newChat = {
            id: Date.now().toString(),
            title: 'New Chat',
            timestamp: new Date().toISOString(),
            messages: [activeGreeting]
        };
        setChats(prev => [newChat, ...prev]);
        setCurrentChatId(newChat.id);
        setChatHistory([activeGreeting]);
        setShowHistory(false);
    }, []);

    // Select existing chat
    const handleSelectChat = useCallback((chatId) => {
        const chat = chats.find(c => c.id === chatId);
        if (chat) {
            setCurrentChatId(chatId);
            setChatHistory(chat.messages);
        }
    }, [chats]);

    // Delete chat (opens confirm dialog)
    const handleDeleteChat = useCallback((chatId) => {
        setConfirmDialog({ open: true, type: 'delete', chatId });
    }, []);

    const confirmDeleteChat = useCallback(() => {
        const chatId = confirmDialog.chatId;
        setChats(prev => prev.filter(c => c.id !== chatId));
        if (currentChatId === chatId) {
            setCurrentChatId(null);
            setChatHistory([activeGreeting]);
        }
        setConfirmDialog({ open: false, type: null, chatId: null });
    }, [confirmDialog.chatId, currentChatId]);

    // Update chat messages
    const updateCurrentChat = useCallback((messages) => {
        if (!currentChatId) return;
        
        setChats(prev => prev.map(chat => {
            if (chat.id === currentChatId) {
                // Update title based on first user message
                const firstUserMsg = messages.find(m => m.role === 'user');
                const title = firstUserMsg 
                    ? firstUserMsg.content.slice(0, 30) + (firstUserMsg.content.length > 30 ? '...' : '')
                    : chat.title;
                
                return {
                    ...chat,
                    title,
                    messages,
                    timestamp: new Date().toISOString()
                };
            }
            return chat;
        }));
    }, [currentChatId]);

    // Export format selection modal state
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportChatId, setExportChatId] = useState(null);
    const [isExporting, setIsExporting] = useState(false);

    // Export chat to various formats (PDF, DOC, TXT, CSV)
    const handleExportChat = useCallback((chatId) => {
        setExportChatId(chatId);
        setShowExportModal(true);
    }, []);

    // Perform the actual export
    const performExport = useCallback(async (format) => {
        if (!exportChatId) return;
        
        setIsExporting(true);
        setShowExportModal(false);
        
        try {
            await aiChatService.exportChat(exportChatId, format);
            toast.success(`Chat exported as ${format.toUpperCase()} successfully`);
        } catch (error) {
            console.log('Export using fallback:', error.message);
            
            // Show error message to user
            if (error.message?.includes('not found')) {
                toast.error('Chat session not found. It may have been deleted or expired.');
            } else if (error.message?.includes('log in')) {
                toast.error('Your session has expired. Please refresh the page and try again.');
            } else {
                // Fallback to local export if API fails
                const baseChat = chats.find(c => c.id === exportChatId);
                // For the current chat, always use live chatHistory — chats[] may have
                // stale/empty messages if the API returned only session metadata (no messages[])
                const liveMessages = exportChatId === currentChatId ? chatHistory : null;
                const chat = baseChat
                    ? { ...baseChat, messages: liveMessages || (baseChat.messages?.length > 1 ? baseChat.messages : chatHistory) }
                    : (exportChatId === currentChatId ? { id: currentChatId, title: 'Chat Export', timestamp: new Date().toISOString(), messages: chatHistory } : null);
                if (chat) {
                    let content = '';
                    const timestamp = new Date().toLocaleString();
                    
                    // ── Shared helpers ──────────────────────────────────────
                    const visibleMsgs = chat.messages.filter(m => m.role !== 'system');
                    const chatTitle   = chat.title || 'Untitled Chat';

                    if (format === 'pdf') {
                        // ── VehaHelp Messenger-Style PDF Report ──────────────
                        const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
                        const pageW = doc.internal.pageSize.getWidth();
                        const pageH = doc.internal.pageSize.getHeight();
                        const mg    = 14;
                        const cW    = pageW - mg * 2;  // 182mm

                        // ── Color palette (VegaNext dark grey-blue theme) ────
                        const C = {
                            primary:     [26,  99,  134],   // #1a6386
                            primaryDark: [18,  68,   92],   // #12445c
                            accent:      [61,  90,  128],   // #3D5A80 — dark grey-blue (replaces gold)
                            userBubble:  [59,  130, 246],   // #3B82F6 blue
                            botBubble:   [26,  99,  134],   // #1a6386 teal-blue
                            userDark:    [37,  99,  235],   // darker blue for user header
                            botDark:     [18,  68,   92],   // darker for bot header
                            white:       [255, 255, 255],
                            offWhite:    [245, 248, 252],
                            textDark:    [17,   24,  39],
                            textMid:     [107, 114, 128],
                            textFaint:   [180, 190, 210],
                            border:      [220, 230, 240],
                            bg:          [236, 242, 248],   // page background tint
                        };

                        const sf  = (c) => doc.setFillColor(...c);
                        const sd  = (c) => doc.setDrawColor(...c);
                        const st  = (c) => doc.setTextColor(...c);
                        const fr  = (x, y, w, h, c)    => { sf(c); doc.rect(x, y, w, h, 'F'); };
                        const rr  = (x, y, w, h, r, c) => { sf(c); doc.roundedRect(x, y, w, h, r, r, 'F'); };
                        const txt = (s, x, y, o = {})  => doc.text(String(s), x, y, o);

                        // Avatar sizing & bubble sizing
                        const AVR  = 4.5;                   // avatar radius mm
                        const AVD  = AVR * 2;
                        const GAP  = 2.5;                   // gap between avatar and bubble
                        const BW   = cW - AVD - GAP - 2;   // bubble width

                        let y = 0;

                        const checkBreak = (needed) => {
                            if (y + needed > pageH - 14) {
                                doc.addPage();
                                // subtle background tint for new pages
                                fr(0, 0, pageW, pageH, C.offWhite);
                                // thin top border
                                fr(0, 0, pageW, 6, C.primaryDark);
                                fr(0, 0, 4, 6, C.accent);
                                st(C.white);
                                doc.setFontSize(6.5); doc.setFont('helvetica', 'bold');
                                txt('VehaHelp AI Chat Report (continued)', mg, 4.5);
                                y = 12;
                            }
                        };

                        // ── Background tint ───────────────────────────────────
                        fr(0, 0, pageW, pageH, C.offWhite);

                        // ── Header banner ─────────────────────────────────────
                        fr(0, 0, pageW, 46, C.primaryDark);
                        fr(0, 0, 5, 46, C.accent);         // dark grey-blue left stripe
                        fr(0, 34, pageW, 12, C.primary);   // lighter strip at bottom of header

                        // "HELP DESK REPORT" badge
                        rr(mg + 1, 7, 38, 6.5, 1.5, C.accent);
                        st(C.white);
                        doc.setFontSize(6.5); doc.setFont('helvetica', 'bold');
                        txt('HELP DESK REPORT', mg + 3.5, 12);

                        // Title
                        st(C.white);
                        doc.setFontSize(21); doc.setFont('helvetica', 'bold');
                        txt('VehaHelp AI Chat', mg, 27);

                        // Subtitle
                        st([185, 215, 235]);
                        doc.setFontSize(10); doc.setFont('helvetica', 'normal');
                        txt('Conversation Export  \u2022  AI-Assisted Help Desk', mg, 34.5);

                        // Date top-right
                        st(C.white);
                        doc.setFontSize(8); doc.setFont('helvetica', 'bold');
                        txt(timestamp, pageW - mg, 15, { align: 'right' });
                        st([185, 215, 235]);
                        doc.setFontSize(7); doc.setFont('helvetica', 'normal');
                        txt('Generated by VehaHelp AI', pageW - mg, 22, { align: 'right' });

                        y = 54;

                        // ── Session summary card ──────────────────────────────
                        rr(mg, y, cW, 30, 3, C.white);
                        sd(C.border); doc.setLineWidth(0.3);
                        doc.roundedRect(mg, y, cW, 30, 3, 3, 'S');
                        // Left accent strip on card
                        rr(mg, y, 3, 30, 1.5, C.accent);

                        st(C.accent);
                        doc.setFontSize(7); doc.setFont('helvetica', 'bold');
                        txt('SESSION SUMMARY', mg + 8, y + 7);

                        const summaryItems = [
                            { label: 'CHAT TITLE',   value: chatTitle.substring(0, 26) },
                            { label: 'MESSAGES',     value: `${visibleMsgs.length} messages` },
                            { label: 'EXPORTED',     value: timestamp },
                            { label: 'SESSION ID',   value: chat.id.substring(0, 13) + '\u2026' },
                        ];
                        const colW = cW / 4;
                        summaryItems.forEach((item, i) => {
                            const cx = mg + i * colW + 7;
                            if (i > 0) {
                                sd(C.border); doc.setLineWidth(0.2);
                                doc.line(mg + i * colW, y + 11, mg + i * colW, y + 27);
                            }
                            st(C.textMid);
                            doc.setFontSize(6); doc.setFont('helvetica', 'bold');
                            txt(item.label, cx, y + 17);
                            st(C.textDark);
                            doc.setFontSize(8); doc.setFont('helvetica', 'bold');
                            txt(item.value, cx, y + 24);
                        });
                        y += 38;

                        // ── Section header ────────────────────────────────────
                        rr(mg, y, cW, 8, 1.5, C.primary);
                        st(C.white);
                        doc.setFontSize(7.5); doc.setFont('helvetica', 'bold');
                        txt('CONVERSATION TRANSCRIPT', mg + 5, y + 5.5);
                        st([185, 215, 235]);
                        doc.setFontSize(6.5);
                        txt(`${visibleMsgs.length} messages`, mg + cW - 5, y + 5.5, { align: 'right' });
                        y += 13;

                        // ── Markdown parser helpers (PDF) ────────────────────
                        // Strip inline markers to plain text (jsPDF Helvetica
                        // can't switch bold mid-line without manual x tracking)
                        const stripInline = (s) => s
                            .replace(/\*\*\*(.+?)\*\*\*/g, '$1')
                            .replace(/\*\*(.+?)\*\*/g, '$1')
                            .replace(/\*(.+?)\*/g, '$1')
                            .replace(/`([^`]*)`/g, '[$1]')
                            .replace(/~~(.+?)~~/g, '$1');

                        // Parse raw markdown string → array of typed block objects
                        const parseMd = (raw) => {
                            const blocks = [];
                            (raw || '').split('\n').forEach(line => {
                                const t = line.trim();
                                if (!t) { blocks.push({ k: 'gap' }); return; }
                                if (/^-{3,}$/.test(t) || /^\*{3,}$/.test(t)) { blocks.push({ k: 'hr' }); return; }
                                const hm = t.match(/^(#{1,3})\s+(.+)/);
                                if (hm) { blocks.push({ k: 'h', lv: hm[1].length, text: stripInline(hm[2]) }); return; }
                                const bm = t.match(/^[-*]\s+(.+)/);
                                if (bm) { blocks.push({ k: 'li', text: stripInline(bm[1]) }); return; }
                                const om = t.match(/^(\d+)\.\s+(.+)/);
                                if (om) { blocks.push({ k: 'ol', n: om[1], text: stripInline(om[2]) }); return; }
                                blocks.push({ k: 'p', text: stripInline(t) });
                            });
                            return blocks;
                        };

                        // Pre-compute total rendered height of parsed blocks (needed before drawing bubble rect)
                        const mdH = (blocks, maxW) => {
                            let h = 0;
                            blocks.forEach(b => {
                                if (b.k === 'gap') { h += 1.5; return; }
                                if (b.k === 'hr')  { h += 5;   return; }
                                if (b.k === 'h')  { const fs = [11,10,9.5][b.lv-1]||9.5; doc.setFontSize(fs); h += doc.splitTextToSize(b.text, maxW).length * (fs * 0.42) + 3; return; }
                                if (b.k === 'li') { doc.setFontSize(8.5); h += doc.splitTextToSize(b.text, maxW - 6).length * 4.7 + 1; return; }
                                if (b.k === 'ol') { doc.setFontSize(8.5); h += doc.splitTextToSize(b.text, maxW - 8).length * 4.7 + 1; return; }
                                doc.setFontSize(8.5); h += doc.splitTextToSize(b.text || ' ', maxW).length * 4.7 + 0.5;
                            });
                            return h;
                        };

                        // Render parsed blocks at position (bx, startY); returns final y
                        const renderMd = (blocks, bx, startY, maxW) => {
                            let ry = startY;
                            blocks.forEach(b => {
                                if (b.k === 'gap') { ry += 1.5; return; }
                                if (b.k === 'hr') {
                                    doc.setDrawColor(255,255,255); doc.setLineWidth(0.15);
                                    doc.line(bx, ry, bx + maxW, ry);
                                    ry += 5; return;
                                }
                                if (b.k === 'h') {
                                    const fs = [11,10,9.5][b.lv-1]||9.5;
                                    doc.setFontSize(fs); doc.setFont('helvetica','bold'); st(C.white);
                                    // Small underline for h3
                                    doc.splitTextToSize(b.text, maxW).forEach(l => { txt(l, bx, ry); ry += fs * 0.42; });
                                    if (b.lv === 3) { doc.setDrawColor(255,255,255); doc.setLineWidth(0.1); doc.line(bx, ry, bx + maxW * 0.4, ry); }
                                    ry += 3; return;
                                }
                                if (b.k === 'li') {
                                    doc.setFontSize(8.5); doc.setFont('helvetica','normal'); st(C.white);
                                    doc.splitTextToSize(b.text, maxW - 6).forEach((l, i) => {
                                        if (i === 0) txt('\u2022', bx, ry);
                                        txt(l, bx + 5, ry); ry += 4.7;
                                    });
                                    ry += 0.5; return;
                                }
                                if (b.k === 'ol') {
                                    doc.setFontSize(8.5); doc.setFont('helvetica','normal'); st(C.white);
                                    doc.splitTextToSize(b.text, maxW - 8).forEach((l, i) => {
                                        if (i === 0) { doc.setFont('helvetica','bold'); txt(`${b.n}.`, bx, ry); doc.setFont('helvetica','normal'); }
                                        txt(l, bx + 7, ry); ry += 4.7;
                                    });
                                    ry += 0.5; return;
                                }
                                // paragraph
                                doc.setFontSize(8.5); doc.setFont('helvetica','normal'); st(C.white);
                                doc.splitTextToSize(b.text || '', maxW).forEach(l => { txt(l, bx, ry); ry += 4.7; });
                                ry += 0.5;
                            });
                            return ry;
                        };

                        // ── Messenger-style bubbles ───────────────────────────
                        visibleMsgs.forEach((msg, idx) => {
                            const isUser = msg.role === 'user';
                            const msgTime = msg.timestamp
                                ? new Date(msg.timestamp).toLocaleString()
                                : new Date(chat.timestamp).toLocaleString();

                            const bubbleColor  = isUser ? C.userBubble : C.botBubble;
                            const headerColor  = isUser ? C.userDark   : C.botDark;
                            const nameLabel    = isUser ? 'You'        : 'VehaHelp Bot';
                            const avatarLetter = isUser ? 'U'          : 'V';

                            // Parse markdown and compute exact bubble height before drawing
                            const innerW  = BW - 10;
                            const blocks  = parseMd(msg.content);
                            const contentH = mdH(blocks, innerW);
                            const bubbleH  = 16 + contentH + 6;   // 16 = header, 6 = bottom pad

                            checkBreak(bubbleH + 10);

                            // ── Positions ──────────────────────────────────
                            const avatarCX = isUser ? mg + cW - AVR : mg + AVR;
                            const bubbleX  = isUser ? mg + cW - AVD - GAP - BW : mg + AVD + GAP;

                            // Avatar circle
                            sf(isUser ? C.userDark : C.botDark);
                            doc.circle(avatarCX, y + AVR, AVR, 'F');
                            sd(isUser ? C.userBubble : C.primary);
                            doc.setLineWidth(0.4);
                            doc.circle(avatarCX, y + AVR, AVR, 'S');
                            st(C.white);
                            doc.setFontSize(6); doc.setFont('helvetica', 'bold');
                            txt(avatarLetter, avatarCX, y + AVR + 1.8, { align: 'center' });

                            // Bubble body + header
                            rr(bubbleX, y, BW, bubbleH, 3, bubbleColor);
                            rr(bubbleX, y, BW, 12, 3, headerColor);
                            fr(bubbleX, y + 8, BW, 4, headerColor);

                            // Name icon + label
                            st(C.white);
                            doc.setFontSize(7.5); doc.setFont('helvetica', 'bold');
                            txt(isUser ? '\u25B6 You' : '\u25C6 VehaHelp Bot', bubbleX + 5, y + 8);

                            // Timestamp right-aligned in header
                            st(C.textFaint);
                            doc.setFontSize(6); doc.setFont('helvetica', 'normal');
                            txt(`[${msgTime}]`, bubbleX + BW - 5, y + 8, { align: 'right' });

                            // Msg index outside bubble
                            st(C.textMid); doc.setFontSize(5.5);
                            if (isUser) txt(`#${idx+1}`, bubbleX - 2, y + 4, { align: 'right' });
                            else        txt(`#${idx+1}`, bubbleX + BW + 2, y + 4);

                            // Render markdown content
                            renderMd(blocks, bubbleX + 5, y + 17, innerW);

                            // Read-receipt dots for user bubbles
                            if (isUser) {
                                sf(C.textFaint);
                                doc.circle(bubbleX + BW - 4,   y + bubbleH - 3, 0.8, 'F');
                                doc.circle(bubbleX + BW - 6.5, y + bubbleH - 3, 0.8, 'F');
                            }

                            y += bubbleH + 7;
                        });

                        // ── Footer on every page ──────────────────────────────
                        const totalPages = doc.internal.getNumberOfPages();
                        for (let i = 1; i <= totalPages; i++) {
                            doc.setPage(i);
                            fr(0, pageH - 11, pageW, 11, C.primaryDark);
                            fr(0, pageH - 11, 5, 11, C.accent);
                            st(C.white);
                            doc.setFontSize(7); doc.setFont('helvetica', 'normal');
                            txt('VehaHelp AI Chat Report', mg + 2, pageH - 4.5);
                            doc.setFont('helvetica', 'bold');
                            txt(`Page ${i} of ${totalPages}`, pageW / 2, pageH - 4.5, { align: 'center' });
                            doc.setFont('helvetica', 'normal');
                            st(C.textFaint);
                            txt('CONFIDENTIAL', pageW - mg, pageH - 4.5, { align: 'right' });
                        }

                        doc.save(`vehahelp-chat-report-${exportChatId}.pdf`);
                        toast.success('PDF report exported successfully');

                    } else if (format === 'doc') {
                        // ── VehaHelp Messenger-Style DOC (Word-compatible HTML) ──
                        // Uses <table> layout — Word ignores flexbox/grid entirely.
                        // Markdown is fully converted to HTML for rich formatting.

                        // Apply inline markdown formatting to an already-HTML-escaped string
                        const applyInlineMd = (s) => s
                            .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
                            .replace(/\*\*(.+?)\*\*/g,     '<strong>$1</strong>')
                            .replace(/\*(.+?)\*/g,         '<em>$1</em>')
                            .replace(/~~(.+?)~~/g,         '<s>$1</s>')
                            .replace(/`([^`]+)`/g,         '<code style="background:rgba(255,255,255,0.22);padding:1px 5px;border-radius:3px;font-family:Consolas,monospace;font-size:11px;">$1</code>');

                        // Convert full markdown text to HTML (line-by-line)
                        const mdToHtml = (raw) => {
                            let html = '';
                            (raw || '').split('\n').forEach(line => {
                                const t = line.trim();
                                if (!t) { html += '<div style="height:6px;"></div>'; return; }
                                const esc = t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
                                // HR
                                if (/^-{3,}$/.test(t) || /^\*{3,}$/.test(t)) {
                                    html += '<hr style="border:none;border-top:1px solid rgba(255,255,255,0.25);margin:8px 0;"/>'; return;
                                }
                                // Headings
                                const hm = esc.match(/^(#{1,3})\s+(.+)/);
                                if (hm) {
                                    const sizes = ['17px','15px','13px'];
                                    const fs = sizes[hm[1].length - 1] || '13px';
                                    const border = hm[1].length <= 2 ? 'border-bottom:1px solid rgba(255,255,255,0.25);padding-bottom:5px;' : '';
                                    html += `<div style="font-size:${fs};font-weight:700;margin:10px 0 5px;${border}">${applyInlineMd(hm[2])}</div>`; return;
                                }
                                // Bullet list
                                const bm = esc.match(/^[-*]\s+(.+)/);
                                if (bm) { html += `<div style="margin:3px 0 3px 10px;">&#8226;&nbsp;${applyInlineMd(bm[1])}</div>`; return; }
                                // Numbered list
                                const om = esc.match(/^(\d+)\.\s+(.+)/);
                                if (om) { html += `<div style="margin:3px 0 3px 10px;"><strong>${om[1]}.</strong>&nbsp;${applyInlineMd(om[2])}</div>`; return; }
                                // Paragraph
                                html += `<div style="margin:2px 0;">${applyInlineMd(esc)}</div>`;
                            });
                            return html;
                        };

                        const messagesHtml = visibleMsgs.map((msg, idx) => {
                            const isUser    = msg.role === 'user';
                            const name      = isUser ? 'You'        : 'VehaHelp Bot';
                            const avatarLtr = isUser ? 'U'          : 'V';
                            const bubbleBg  = isUser ? '#3B82F6'    : '#1a6386';
                            const headerBg  = isUser ? '#2563EB'    : '#12445c';
                            const avatarBg  = isUser ? '#2563EB'    : '#12445c';
                            const avatarBdr = isUser ? '#3B82F6'    : '#1a6386';
                            const bubbleR   = isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px';
                            const msgTime   = msg.timestamp
                                ? new Date(msg.timestamp).toLocaleString()
                                : new Date(chat.timestamp).toLocaleString();
                            const msgContent = mdToHtml(msg.content);

                            const avatar = `<div style="width:36px;height:36px;border-radius:50%;background:${avatarBg};border:2px solid ${avatarBdr};text-align:center;line-height:36px;color:#fff;font-weight:700;font-size:15px;font-family:Calibri,Arial,sans-serif;">${avatarLtr}</div>`;

                            const bubble = `
                              <div style="border-radius:${bubbleR};overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.18);font-family:Calibri,Arial,sans-serif;">
                                <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:${headerBg};">
                                  <tr>
                                    <td style="padding:8px 14px 7px;color:#fff;">
                                      <strong style="font-size:11px;">${isUser ? '&#9654;' : '&#9670;'}&nbsp;${name}</strong>
                                    </td>
                                    <td style="padding:8px 14px 7px;color:rgba(255,255,255,0.55);font-size:10px;text-align:right;white-space:nowrap;">
                                      [${msgTime}] &nbsp; #${idx + 1}
                                    </td>
                                  </tr>
                                </table>
                                <div style="background:${bubbleBg};padding:10px 14px 12px;font-size:13px;color:#fff;line-height:1.75;border-top:1px solid rgba(255,255,255,0.12);">
                                  ${msgContent}
                                </div>
                              </div>`;

                            // Table row: spacer | avatar | gap | bubble | spacer
                            // User  → right side: [35% spacer] [avatar] [gap] [bubble 60%]
                            // Bot   → left  side: [bubble 60%] [gap] [avatar] [35% spacer]
                            if (isUser) {
                                return `
                                <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:14px;border-collapse:collapse;">
                                  <tr>
                                    <td width="35%"></td>
                                    <td width="60%" style="vertical-align:top;">${bubble}</td>
                                    <td width="8px" style="min-width:8px;"></td>
                                    <td style="vertical-align:top;width:40px;">${avatar}</td>
                                  </tr>
                                </table>`;
                            } else {
                                return `
                                <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:14px;border-collapse:collapse;">
                                  <tr>
                                    <td style="vertical-align:top;width:40px;">${avatar}</td>
                                    <td width="8px" style="min-width:8px;"></td>
                                    <td width="60%" style="vertical-align:top;">${bubble}</td>
                                    <td width="35%"></td>
                                  </tr>
                                </table>`;
                            }
                        }).join('');

                        content = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8"/>
<title>VehaHelp AI Chat Report</title>
<style>
  body    { font-family: Calibri, Arial, sans-serif; margin: 0; padding: 0; background: #ECF2F8; color: #111827; }
  a       { color: #3B82F6; }
</style>
</head>
<body>

<!-- ── HEADER BANNER ─────────────────────────────────────────── -->
<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#12445c;">
  <tr>
    <!-- Left accent stripe matching PDF -->
    <td width="6" style="background:#3D5A80;"></td>
    <td style="padding:24px 32px 20px 28px;">
      <!-- Badge -->
      <div style="display:inline-block;background:#3D5A80;color:#fff;font-size:9px;font-weight:700;padding:3px 12px;border-radius:10px;letter-spacing:1px;margin-bottom:10px;">HELP DESK REPORT</div>
      <div style="font-size:24px;font-weight:700;color:#fff;margin:0 0 4px;">VehaHelp AI Chat</div>
      <div style="font-size:12px;color:#B9D7EB;margin:0;">Conversation Export &bull; AI-Assisted Help Desk</div>
    </td>
    <td style="padding:24px 32px 20px 0;text-align:right;vertical-align:top;white-space:nowrap;">
      <div style="font-size:12px;font-weight:700;color:#fff;">${timestamp}</div>
      <div style="font-size:10px;color:#B9D7EB;margin-top:4px;">Generated by VehaHelp AI</div>
    </td>
  </tr>
</table>

<!-- ── SESSION SUMMARY CARD ──────────────────────────────────── -->
<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:20px 0 0 0;">
  <tr>
    <td style="padding:0 32px;">
      <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#fff;border:1px solid #D4E2EE;border-left:4px solid #3D5A80;border-radius:8px;">
        <tr>
          <td colspan="4" style="padding:14px 20px 8px;color:#3D5A80;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;border-bottom:1px solid #E8F0F8;">
            SESSION SUMMARY
          </td>
        </tr>
        <tr>
          <td width="25%" style="padding:12px 20px 14px;">
            <div style="color:#9CA3AF;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Chat Title</div>
            <div style="color:#111827;font-size:13px;font-weight:700;">${chatTitle.substring(0, 35)}</div>
          </td>
          <td width="25%" style="padding:12px 20px 14px;border-left:1px solid #E8F0F8;">
            <div style="color:#9CA3AF;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Messages</div>
            <div style="color:#111827;font-size:13px;font-weight:700;">${visibleMsgs.length} messages</div>
          </td>
          <td width="25%" style="padding:12px 20px 14px;border-left:1px solid #E8F0F8;">
            <div style="color:#9CA3AF;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Export Date</div>
            <div style="color:#111827;font-size:13px;font-weight:700;">${timestamp}</div>
          </td>
          <td width="25%" style="padding:12px 20px 14px;border-left:1px solid #E8F0F8;">
            <div style="color:#9CA3AF;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Session ID</div>
            <div style="color:#111827;font-size:11px;font-weight:700;word-break:break-all;">${chat.id}</div>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>

<!-- ── SECTION HEADER ─────────────────────────────────────────── -->
<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:20px 0 0 0;">
  <tr>
    <td style="background:#1a6386;padding:10px 36px;color:#fff;font-size:11px;font-weight:700;letter-spacing:1px;">
      CONVERSATION TRANSCRIPT
      <span style="font-weight:400;font-size:10px;color:rgba(255,255,255,0.6);margin-left:12px;">${visibleMsgs.length} messages</span>
    </td>
  </tr>
</table>

<!-- ── MESSAGES ──────────────────────────────────────────────── -->
<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#ECF2F8;">
  <tr>
    <td style="padding:20px 32px 8px;">
      ${messagesHtml}
    </td>
  </tr>
</table>

<!-- ── FOOTER ────────────────────────────────────────────────── -->
<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#12445c;border-top:4px solid #3D5A80;margin-top:8px;">
  <tr>
    <td style="padding:12px 32px;text-align:center;color:#93C5FD;font-size:10px;">
      VehaHelp AI Chat Report &nbsp;&nbsp;|&nbsp;&nbsp; CONFIDENTIAL &nbsp;&nbsp;|&nbsp;&nbsp; Generated by VehaHelp Help Desk AI
    </td>
  </tr>
</table>

</body>
</html>`;

                    } else if (format === 'csv') {
                        // CSV format
                        content = 'Role,Timestamp,Content\n';
                        chat.messages.forEach((msg) => {
                            if (msg.role === 'system') return;
                            const role = msg.role === 'user' ? 'You' : 'VegaBot';
                            const msgTime = new Date(chat.timestamp).toISOString();
                            const escapedContent = (msg.content || '').replace(/"/g, '""').replace(/\n/g, ' ');
                            content += `"${role}","${msgTime}","${escapedContent}"\n`;
                        });
                    } else if (format === 'txt') {
                        content = `=================================================================\n`;
                        content += `  VEHAHELP AI CHAT EXPORT\n`;
                        content += `=================================================================\n\n`;
                        content += `Chat Title: ${chatTitle}\n`;
                        content += `Export Date: ${timestamp}\n`;
                        content += `Session ID: ${chat.id}\n\n`;
                        content += `-----------------------------------------------------------------\n\n`;
                        visibleMsgs.forEach(msg => {
                            const role = msg.role === 'user' ? 'YOU' : 'VEHAHELP BOT';
                            const msgTime = new Date(chat.timestamp).toLocaleString();
                            content += `[${msgTime}] ${role}:\n${msg.content || ''}\n\n`;
                        });
                        content += `-----------------------------------------------------------------\n`;
                        content += `  END OF CHAT EXPORT\n`;
                        content += `=================================================================\n`;
                    }

                    if (format !== 'pdf') {
                        const mimeTypes = {
                            'doc': 'application/msword',
                            'csv': 'text/csv',
                            'txt': 'text/plain',
                        };
                        const extensions = { 'doc': 'doc', 'csv': 'csv', 'txt': 'txt' };

                        const blob = new Blob([content], { type: mimeTypes[format] || 'text/plain' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `vehahelp-chat-report-${exportChatId}.${extensions[format] || format}`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);

                        toast.success(`Chat exported as ${format.toUpperCase()} successfully`);
                    }
                } else {
                    toast.error('Failed to export chat. Please try again.');
                }
            }
        } finally {
            setIsExporting(false);
            setExportChatId(null);
        }
    }, [exportChatId, chats, chatHistory, currentChatId]);

    // Check if user message is an export command
    const checkExportCommand = useCallback((message) => {
        const lowerMessage = message.toLowerCase().trim();
        
        // Patterns to detect export commands
        const patterns = [
            { pattern: /export\s+as\s+pdf|save\s+as\s+pdf|download\s+as\s+pdf/i, format: 'pdf' },
            { pattern: /export\s+as\s+doc|export\s+to\s+doc|save\s+as\s+doc/i, format: 'doc' },
            { pattern: /export\s+as\s+txt|save\s+as\s+txt|export\s+to\s+txt/i, format: 'txt' },
            { pattern: /export\s+as\s+csv|save\s+as\s+csv|export\s+to\s+csv/i, format: 'csv' },
            { pattern: /export\s+chat|download\s+chat|save\s+chat/i, format: 'pdf' } // Default to PDF
        ];
        
        for (const { pattern, format } of patterns) {
            if (pattern.test(lowerMessage)) {
                return format;
            }
        }
        
        return null;
    }, []);

    // Handle file upload
    const handleFileSelect = (event) => {
        const files = Array.from(event.target.files);
        
        files.forEach(file => {
            if (!ALLOWED_FILE_TYPES[file.type]) {
                toast.error(`File type not supported: ${file.name}`);
                return;
            }
            
            if (file.size > MAX_FILE_SIZE) {
                toast.error(`File too large: ${file.name} (max 10MB)`);
                return;
            }
            
            if (attachments.length >= 5) {
                toast.error('Maximum 5 attachments allowed');
                return;
            }
            
            setAttachments(prev => [...prev, file]);
        });
        
        // Reset input
        event.target.value = '';
    };

    const removeAttachment = (index) => {
        setAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const handleSend = async (overrideText) => {
        const textToSend = overrideText !== undefined ? overrideText : message;
        if ((!textToSend.trim() && attachments.length === 0) || isLoading) return;

        // Check if user is asking to export the chat
        const exportFormat = checkExportCommand(textToSend);
        if (exportFormat && currentChatId) {
            // Show confirmation and export
            toast.success(`Exporting chat as ${exportFormat.toUpperCase()}...`);
            await performExport(exportFormat);

            // Add a system message about the export
            const exportMessage = {
                role: "assistant",
                content: `I've exported the current chat as ${exportFormat.toUpperCase()}. The file should download automatically.`
            };
            const newHistory = [...chatHistory, { role: "user", content: textToSend }, exportMessage];
            setChatHistory(newHistory);
            updateCurrentChat(newHistory);
            setMessage("");
            return;
        } else if (exportFormat && !currentChatId) {
            toast.error('Please start a chat before exporting.');
            return;
        }

        // Create new chat if none exists
        if (!currentChatId) {
            handleNewChat();
        }

        // Build message content with attachment names for display
        let displayMessage = textToSend;
        if (attachments.length > 0) {
            const attachmentNames = attachments.map(a => `[${a.name}]`).join(' ');
            displayMessage = textToSend ? `${textToSend}\n\nAttachments: ${attachmentNames}` : `Attachments: ${attachmentNames}`;
        }

        const userMessage = { role: "user", content: displayMessage, attachments };
        const newHistory = [...chatHistory, userMessage];
        setChatHistory(newHistory);
        updateCurrentChat(newHistory);
        setMessage("");
        const currentAttachments = [...attachments]; // Store attachments before clearing
        setAttachments([]);
        setIsLoading(true);

        try {
            const sessionId = aiChatService.getSessionId();
            let response;

            // Use attachment upload endpoint if files are present
            if (currentAttachments.length > 0) {
                response = await aiChatService.sendMessageWithAttachments(
                    textToSend,
                    sessionId,
                    currentAttachments
                );
            } else {
                response = await aiChatService.sendMessage(displayMessage, sessionId, chatHistory);
            }
            
            const assistantHistory = [...newHistory, { role: "assistant", content: response.response }];
            setChatHistory(assistantHistory);
            updateCurrentChat(assistantHistory);
        } catch (error) {
            const status = error.response?.status;
            let errorMsg;
            if (status === 503 || status === 502) {
                errorMsg = "The AI service is currently unavailable. Please try again in a moment.";
            } else if (status === 429) {
                errorMsg = "Too many requests. Please wait a moment before sending another message.";
            } else if (status === 401 || status === 403) {
                errorMsg = "Authentication error. Please refresh the page and try again.";
            } else if (!error.response) {
                errorMsg = "Unable to reach the AI service. Please check your network connection.";
            } else if (status === 413) {
                errorMsg = "File too large. Please upload a smaller file (max 10MB).";
            } else {
                errorMsg = "Something went wrong while processing your file. Please try again.";
            }
            const errorHistory = [...newHistory, { role: "assistant", content: errorMsg }];
            setChatHistory(errorHistory);
            updateCurrentChat(errorHistory);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleClearChat = () => {
        setConfirmDialog({ open: true, type: 'clear', chatId: null });
    };

    const confirmClearChat = useCallback(() => {
        const cleared = [activeGreeting];
        setChatHistory(cleared);
        updateCurrentChat(cleared);
        setConfirmDialog({ open: false, type: null, chatId: null });
    }, [updateCurrentChat]);

    // Professional markdown formatter (ChatGPT/Claude style)
    const formatBotMessage = useCallback((rawText) => {
        if (!rawText) return null;

        // Clean up HTML artifacts and normalize text
        let text = rawText
            .replace(/<br\s*\/?>/gi, '\n')
            .replace(/&lt;br\s*\/?&gt;/gi, '\n')
            .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
            .replace(/\n{4,}/g, '\n\n\n');

        const lines = text.split('\n');
        const elements = [];
        let currentTableRows = [];
        let inCodeBlock = false;
        let codeBlockContent = [];
        let codeBlockLang = '';
        let listItems = [];
        let listType = null;
        let inList = false;

        const formatInline = (text) => {
            if (!text) return null;

            const parts = [];
            let lastIdx = 0;
            const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[([^\]]+)\]\(([^)]+)\)|\bhttps?:\/\/[^\s]+)/g;
            let match;

            while ((match = regex.exec(text)) !== null) {
                if (match.index > lastIdx) {
                    parts.push({ type: 'text', content: text.substring(lastIdx, match.index) });
                }

                const matched = match[0];
                if (matched.startsWith('**') && matched.endsWith('**')) {
                    parts.push({ type: 'bold', content: matched.slice(2, -2) });
                } else if (matched.startsWith('*') && matched.endsWith('*') && !matched.startsWith('**')) {
                    parts.push({ type: 'italic', content: matched.slice(1, -1) });
                } else if (matched.startsWith('`') && matched.endsWith('`')) {
                    parts.push({ type: 'code', content: matched.slice(1, -1) });
                } else if (matched.startsWith('[')) {
                    parts.push({ type: 'link', text: match[2], url: match[3] });
                } else if (matched.startsWith('http')) {
                    parts.push({ type: 'link', text: matched, url: matched });
                }

                lastIdx = match.index + matched.length;
            }

            if (lastIdx < text.length) {
                parts.push({ type: 'text', content: text.substring(lastIdx) });
            }

            if (parts.length === 0) {
                parts.push({ type: 'text', content: text });
            }

            return parts.map((part, idx) => {
                switch (part.type) {
                    case 'bold':
                        return (
                            <strong key={idx} className="font-semibold text-gray-900 dark:text-gray-100">
                                {part.content}
                            </strong>
                        );
                    case 'italic':
                        return (
                            <em key={idx} className="italic text-gray-700 dark:text-gray-300">
                                {part.content}
                            </em>
                        );
                    case 'code':
                        return (
                            <code key={idx} 
                                className="bg-gray-100 dark:bg-gray-800 text-rose-600 dark:text-rose-400 
                                           px-1.5 py-0.5 rounded-md text-[13px] font-mono
                                           border border-gray-200 dark:border-gray-700">
                                {part.content}
                            </code>
                        );
                    case 'link':
                        return (
                            <a 
                                key={idx}
                                href={part.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#1a6386] dark:text-blue-400 hover:underline underline-offset-2"
                            >
                                {part.text}
                            </a>
                        );
                    default:
                        return <span key={idx}>{part.content}</span>;
                }
            });
        };

        const flushList = () => {
            if (listItems.length === 0) return;

            const isChecklist = listItems.every(item => 
                item.content.startsWith('[ ]') || item.content.startsWith('[x]') || item.content.startsWith('[X]')
            );

            elements.push(
                <div key={`list-${elements.length}`} className="my-2 space-y-1">
                    {listItems.map((item, idx) => {
                        const isChecked = item.content.match(/^\[[xX]\]/);
                        const isUnchecked = item.content.match(/^\[ \]/);
                        const content = isChecked || isUnchecked 
                            ? item.content.replace(/^\[[xX ]\]\s*/, '') 
                            : item.content;

                        return (
                            <div key={idx} className="flex items-start gap-2">
                                {listType === 'bullet' && (
                                    <span className="mt-2 w-1.5 h-1.5 rounded-full bg-gray-400 dark:bg-gray-500 shrink-0" />
                                )}
                                {listType === 'numbered' && (
                                    <span className="mt-0.5 flex items-center justify-center min-w-[20px] h-5 
                                                   text-xs font-medium text-gray-500 dark:text-gray-400 shrink-0">
                                        {item.number}.
                                    </span>
                                )}
                                {isChecklist && (
                                    <span className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0
                                                    ${isChecked 
                                                        ? 'bg-[#1a6386] border-[#1a6386]' 
                                                        : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800'}`}>
                                        {isChecked && <CheckIcon className="w-3 h-3 text-white" />}
                                    </span>
                                )}
                                <span className="flex-1 text-[15px] leading-7 text-gray-700 dark:text-gray-300">
                                    {formatInline(content)}
                                </span>
                            </div>
                        );
                    })}
                </div>
            );

            listItems = [];
            listType = null;
            inList = false;
        };

        const flushTable = () => {
            if (currentTableRows.length === 0) return;

            const isTemplate = currentTableRows.length > 1 && 
                currentTableRows.every(row => row.length === 2);

            if (isTemplate) {
                elements.push(
                    <div key={`template-${elements.length}`} className="my-4 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                        {currentTableRows.map((row, idx) => (
                            <div key={idx} 
                                className={`flex border-b border-gray-100 dark:border-gray-800 last:border-b-0
                                           ${idx % 2 === 0 ? 'bg-gray-50/50 dark:bg-gray-800/30' : 'bg-white dark:bg-transparent'}`}>
                                <div className="w-1/3 px-4 py-3 text-sm font-medium text-gray-600 dark:text-gray-400 
                                                bg-gray-100/50 dark:bg-gray-800/50 border-r border-gray-200 dark:border-gray-700">
                                    {formatInline(row[0].trim())}
                                </div>
                                <div className="w-2/3 px-4 py-3 text-sm text-gray-800 dark:text-gray-200">
                                    {formatInline(row[1].trim())}
                                </div>
                            </div>
                        ))}
                    </div>
                );
            } else {
                const headerRow = currentTableRows[0];
                const dataRows = currentTableRows.slice(1).filter(row =>
                    !row.every(cell => /^[-:]+$/.test(cell.trim()))
                );

                elements.push(
                    <div key={`table-${elements.length}`} className="my-4 overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
                        <table className="min-w-full text-sm">
                            <thead>
                                <tr className="bg-gray-100 dark:bg-gray-800">
                                    {headerRow.map((cell, cellIdx) => (
                                        <th key={cellIdx} 
                                            className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200
                                                       border-b border-gray-200 dark:border-gray-700 last:border-r-0">
                                            {formatInline(cell.trim())}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {dataRows.map((row, rowIdx) => (
                                    <tr key={rowIdx} 
                                        className={`border-t border-gray-100 dark:border-gray-800
                                                   ${rowIdx % 2 === 0 ? "bg-white dark:bg-transparent" : "bg-gray-50/50 dark:bg-white/[0.02]"}`}>
                                        {row.map((cell, cellIdx) => (
                                            <td key={cellIdx} 
                                                className="px-4 py-3 text-gray-700 dark:text-gray-300 border-r border-gray-100 dark:border-gray-800 last:border-r-0">
                                                {formatInline(cell.trim())}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                );
            }

            currentTableRows = [];
        };

        const flushCodeBlock = () => {
            if (codeBlockContent.length === 0) return;

            const codeText = codeBlockContent.join('\n');

            elements.push(
                <div key={`code-${elements.length}`} className="my-4 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center justify-between px-4 py-2 bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                        <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            {codeBlockLang || 'Code'}
                        </span>
                        <CopyButton text={codeText} />
                    </div>
                    <pre className="bg-[#fafafa] dark:bg-[#0d1117] p-4 overflow-x-auto">
                        <code className="text-[13px] font-mono text-gray-800 dark:text-gray-200 leading-6">
                            {codeText}
                        </code>
                    </pre>
                </div>
            );

            codeBlockContent = [];
            codeBlockLang = '';
            inCodeBlock = false;
        };

        lines.forEach((line, lineIdx) => {
            const trimmedLine = line.trim();

            if (trimmedLine.startsWith('```')) {
                if (inCodeBlock) {
                    flushCodeBlock();
                } else {
                    flushList();
                    flushTable();
                    inCodeBlock = true;
                    codeBlockLang = trimmedLine.replace('```', '').trim();
                }
                return;
            }

            if (inCodeBlock) {
                codeBlockContent.push(line);
                return;
            }

            if (trimmedLine.match(/^(-{3,}|\*{3,}|_{3,})$/)) {
                flushList();
                flushTable();
                elements.push(
                    <hr key={`hr-${elements.length}`} className="my-6 border-t border-gray-200 dark:border-gray-700" />
                );
                return;
            }

            const headerMatch = trimmedLine.match(/^(#{1,6})\s+(.+)$/);
            if (headerMatch) {
                flushList();
                flushTable();
                const level = headerMatch[1].length;
                const text = headerMatch[2];

                const headerClasses = {
                    1: "text-xl font-bold text-gray-900 dark:text-white mt-6 mb-4 pb-2 border-b border-gray-200 dark:border-gray-700",
                    2: "text-lg font-semibold text-gray-800 dark:text-gray-100 mt-5 mb-3",
                    3: "text-base font-semibold text-gray-800 dark:text-gray-200 mt-4 mb-2",
                    4: "text-sm font-semibold text-gray-700 dark:text-gray-300 mt-3 mb-2",
                    5: "text-sm font-medium text-gray-600 dark:text-gray-400 mt-2 mb-1",
                    6: "text-xs font-medium text-gray-500 dark:text-gray-500 mt-2 mb-1"
                };

                const Tag = `h${level}`;
                elements.push(
                    <Tag key={`h${level}-${elements.length}`} className={headerClasses[level]}>
                        {formatInline(text)}
                    </Tag>
                );
                return;
            }

            if (trimmedLine.startsWith('|') && trimmedLine.includes('|', 1)) {
                const cells = trimmedLine.split('|').slice(1, -1).map(c => c.trim());
                if (cells.length > 0) {
                    currentTableRows.push(cells);
                    return;
                }
            } else if (currentTableRows.length > 0) {
                flushTable();
            }

            const bulletMatch = trimmedLine.match(/^[-*]\s+(.+)$/);
            const numberedMatch = trimmedLine.match(/^(\d+)\.\s+(.+)$/);
            const checkMatch = trimmedLine.match(/^(\[[ xX]\])\s*(.*)$/);

            if (bulletMatch || numberedMatch || checkMatch) {
                const newListType = bulletMatch ? 'bullet' : (numberedMatch ? 'numbered' : 'check');
                
                if (inList && listType !== newListType) {
                    flushList();
                }

                inList = true;
                listType = newListType;

                if (bulletMatch) {
                    listItems.push({ content: bulletMatch[1] });
                } else if (numberedMatch) {
                    listItems.push({ content: numberedMatch[2], number: numberedMatch[1] });
                } else if (checkMatch) {
                    listItems.push({ content: trimmedLine });
                }
                return;
            } else if (inList && (trimmedLine === '' || !trimmedLine.match(/^(\s|[-*]|\d+\.|\[[ xX]\])/))) {
                flushList();
            }

            const quoteMatch = trimmedLine.match(/^>\s*(.+)$/);
            if (quoteMatch) {
                flushList();
                elements.push(
                    <blockquote key={`quote-${elements.length}`} 
                        className="my-4 pl-4 border-l-4 border-[#1a6386] dark:border-blue-500 
                                   italic text-gray-600 dark:text-gray-400">
                        {formatInline(quoteMatch[1])}
                    </blockquote>
                );
                return;
            }

            if (!trimmedLine) {
                flushList();
                elements.push(<div key={`spacer-${elements.length}`} className="h-1" />);
                return;
            }

            flushList();
            elements.push(
                <p key={`p-${elements.length}`} className="my-2 text-[15px] leading-7 text-gray-700 dark:text-gray-300">
                    {formatInline(line)}
                </p>
            );
        });

        flushList();
        flushTable();
        flushCodeBlock();

        return <div className="space-y-1">{elements}</div>;
    }, []);

    return (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[9999]">
            {/* Floating Button with VegaNext Logo and Animated Background */}
            <button
                className={`group relative flex items-center justify-center w-16 h-16 rounded-2xl shadow-2xl transition-all duration-300 hover:scale-110 overflow-hidden border-2 ${
                    isOpen
                        ? "bg-gray-800 dark:bg-gray-700 border-gray-600 dark:border-gray-600"
                        : "border-white/30 dark:border-gray-700/50 hover:shadow-[#1a6386]/40"
                }`}
                onClick={() => setIsOpen(!isOpen)}
                title="Chat with VegaBot"
            >
                {/* Animated Background */}
                {!isOpen && <AnimatedBackground />}
                
                {isOpen ? (
                    <XMarkIcon className="h-6 w-6 text-white relative z-10" />
                ) : (
                    <div className="relative flex items-center justify-center w-full h-full p-1 z-10">
                        <VegaLogo size="xl" isAnimated={true} showBackground={true} />
                    </div>
                )}
                {!isOpen && (
                    <span className="absolute -top-2 -right-2 flex h-4 w-4 z-20">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-4 w-4 bg-green-500 border-2 border-white dark:border-gray-900"></span>
                    </span>
                )}
            </button>

            {/* Chat Window */}
            {isOpen && (
                <div className={`${isMaximized
                    ? "fixed inset-2 sm:inset-4 z-[10000]"
                    : "fixed bottom-20 right-2 left-2 sm:absolute sm:bottom-20 sm:right-0 sm:left-auto sm:w-[400px] md:w-[480px] h-[70vh] sm:h-[650px] max-h-[700px]"
                    } flex flex-col overflow-hidden rounded-2xl shadow-2xl border
                    bg-white dark:bg-[#0d1117] border-gray-200 dark:border-gray-800
                    animate-scale-in`}
                >
                    {/* Export Format Modal */}
                    {showExportModal && (
                        <div className="absolute inset-0 bg-black/50 dark:bg-black/70 z-50 flex items-center justify-center p-4">
                            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 max-w-sm w-full p-6 animate-scale-in">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                                        Export Chat
                                    </h3>
                                    <button 
                                        onClick={() => setShowExportModal(false)}
                                        className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                                    >
                                        <XMarkIcon className="h-5 w-5 text-gray-500" />
                                    </button>
                                </div>
                                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                                    Choose a format to export your chat:
                                </p>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        onClick={() => performExport('pdf')}
                                        disabled={isExporting}
                                        className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 dark:border-gray-700
                                                   hover:bg-red-50 dark:hover:bg-red-900/20 hover:border-red-200 dark:hover:border-red-800
                                                   transition-all group disabled:opacity-50"
                                    >
                                        <div className="w-10 h-10 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center
                                                        group-hover:bg-red-200 dark:group-hover:bg-red-800/40 transition-colors">
                                            <DocumentIconOutline className="h-6 w-6 text-red-600 dark:text-red-400" />
                                        </div>
                                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">PDF</span>
                                    </button>
                                    <button
                                        onClick={() => performExport('doc')}
                                        disabled={isExporting}
                                        className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 dark:border-gray-700
                                                   hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-200 dark:hover:border-blue-800
                                                   transition-all group disabled:opacity-50"
                                    >
                                        <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center
                                                        group-hover:bg-blue-200 dark:group-hover:bg-blue-800/40 transition-colors">
                                            <DocumentTextIconOutline className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                                        </div>
                                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">DOC</span>
                                    </button>
                                    <button
                                        onClick={() => performExport('txt')}
                                        disabled={isExporting}
                                        className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 dark:border-gray-700
                                                   hover:bg-gray-100 dark:hover:bg-gray-700 hover:border-gray-300 dark:hover:border-gray-600
                                                   transition-all group disabled:opacity-50"
                                    >
                                        <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center
                                                        group-hover:bg-gray-200 dark:group-hover:bg-gray-600 transition-colors">
                                            <DocumentTextIconOutline className="h-6 w-6 text-gray-600 dark:text-gray-400" />
                                        </div>
                                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">TXT</span>
                                    </button>
                                    <button
                                        onClick={() => performExport('csv')}
                                        disabled={isExporting}
                                        className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 dark:border-gray-700
                                                   hover:bg-green-50 dark:hover:bg-green-900/20 hover:border-green-200 dark:hover:border-green-800
                                                   transition-all group disabled:opacity-50"
                                    >
                                        <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center
                                                        group-hover:bg-green-200 dark:group-hover:bg-green-800/40 transition-colors">
                                            <TableCellsIconOutline className="h-6 w-6 text-green-600 dark:text-green-400" />
                                        </div>
                                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">CSV</span>
                                    </button>
                                </div>
                                {isExporting && (
                                    <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-500">
                                        <div className="w-4 h-4 border-2 border-gray-300 border-t-[#1a6386] rounded-full animate-spin"></div>
                                        Exporting...
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Confirm Dialog */}
                    <ConfirmDialog
                        isOpen={confirmDialog.open}
                        title={confirmDialog.type === 'delete' ? 'Delete Chat' : 'Clear Chat'}
                        message={confirmDialog.type === 'delete'
                            ? 'This chat will be permanently deleted. This action cannot be undone.'
                            : 'All messages in this chat will be cleared. This action cannot be undone.'}
                        confirmLabel={confirmDialog.type === 'delete' ? 'Delete' : 'Clear'}
                        onConfirm={confirmDialog.type === 'delete' ? confirmDeleteChat : confirmClearChat}
                        onCancel={() => setConfirmDialog({ open: false, type: null, chatId: null })}
                    />

                    {/* Chat History Sidebar */}
                    <ChatHistorySidebar
                        isOpen={showHistory}
                        onClose={() => setShowHistory(false)}
                        chats={chats}
                        currentChatId={currentChatId}
                        onSelectChat={handleSelectChat}
                        onDeleteChat={handleDeleteChat}
                        onNewChat={handleNewChat}
                        onExportChat={handleExportChat}
                        isLoading={isHistoryLoading}
                    />

                    {/* Header */}
                    <div className="bg-gradient-to-r from-[#1a6386] to-[#207ba7] dark:from-[#0f3a4f] dark:to-[#1a6386] p-4 flex items-center justify-between shrink-0">
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => setShowHistory(!showHistory)}
                                className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-all"
                                title="Chat history"
                            >
                                <ClockIcon className="h-5 w-5" />
                            </button>
                            <div className="bg-white/20 dark:bg-white/10 backdrop-blur-sm p-2 rounded-xl flex items-center justify-center border border-white/30 shadow-lg">
                                <VegaLogo size="medium" showBackground={false} />
                            </div>
                            <div>
                                <h3 className="text-white font-semibold text-sm leading-tight">VegaBot AI</h3>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse"></span>
                                    <span className="text-white/60 text-[10px] font-medium uppercase tracking-wider">
                                        Online
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-1">
                            {currentChatId && (
                                <button
                                    className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-all"
                                    onClick={() => handleExportChat(currentChatId)}
                                    title="Export chat"
                                >
                                    <DocumentArrowDownIcon className="h-4 w-4" />
                                </button>
                            )}
                            <button
                                className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-all"
                                onClick={handleClearChat}
                                title="Clear chat"
                            >
                                <TrashIcon className="h-4 w-4" />
                            </button>
                            <button
                                className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-all"
                                onClick={() => setIsMaximized(!isMaximized)}
                            >
                                {isMaximized ? <ArrowsPointingInIcon className="h-4 w-4" /> : <ArrowsPointingOutIcon className="h-4 w-4" />}
                            </button>
                            <button
                                className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-all"
                                onClick={() => { setIsOpen(false); setIsMaximized(false); setShowHistory(false); }}
                            >
                                <XMarkIcon className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {/* Messages */}
                    <div
                        ref={chatContainerRef}
                        className={`flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50 dark:bg-[#0d1117] 
                                   scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700
                                   ${showHistory ? 'ml-64' : ''}`}
                    >
                        {/* Auth Error Banner */}
                        {authError && (
                            <div className="mb-4 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 
                                          border border-amber-200 dark:border-amber-800 text-center">
                                <p className="text-sm text-amber-800 dark:text-amber-400">
                                    Unable to sync chat history. Please{' '}
                                    <button 
                                        onClick={() => window.location.reload()}
                                        className="underline font-medium hover:text-amber-900 dark:hover:text-amber-300"
                                    >
                                        refresh the page
                                    </button>{' '}
                                    or sign in again.
                                </p>
                            </div>
                        )}
                        {chatHistory.map((msg, idx) => (
                            <div
                                key={idx}
                                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} animate-fade-in`}
                            >
                                {msg.role === "assistant" && (
                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1a6386] to-[#207ba7] dark:from-[#0f3a4f] dark:to-[#1a6386] flex items-center justify-center mr-3 mt-0.5 shrink-0 shadow-md p-1.5 border border-white/30">
                                        <VegaLogo size="normal" showBackground={false} />
                                    </div>
                                )}
                                <div
                                    className={`max-w-[85%] rounded-2xl px-4 py-3 transition-all duration-200
                                        ${msg.role === "user"
                                            ? "bg-gradient-to-br from-[#1a6386] to-[#207ba7] text-white rounded-br-md shadow-md"
                                            : "bg-white dark:bg-gray-800/80 text-gray-800 dark:text-gray-100 border border-gray-100 dark:border-gray-700 rounded-bl-md shadow-sm"
                                        }`}
                                >
                                    {msg.role === "assistant" ? formatBotMessage(msg.content) : (
                                        <div>
                                            <span className="text-[15px] leading-6">{msg.content}</span>
                                            {msg.attachments && msg.attachments.length > 0 && (
                                                <div className="mt-2 flex flex-wrap gap-2">
                                                    {msg.attachments.map((file, i) => (
                                                        <div key={i} className="flex items-center gap-1 px-2 py-1 
                                                                                bg-white/20 rounded text-xs">
                                                            <DocumentIcon className="h-3 w-3" />
                                                            {file.name}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                        {/* Quick suggestion chips for end users (shown only on empty chat) */}
                        {isEndUser && chatHistory.length === 1 && !isLoading && (
                            <div className="flex flex-wrap gap-2 mt-1">
                                {USER_SUGGESTIONS.map((suggestion) => (
                                    <button
                                        key={suggestion}
                                        onClick={() => handleSend(suggestion)}
                                        className="px-3 py-1.5 text-xs font-medium rounded-full
                                                   bg-white dark:bg-gray-800
                                                   border border-gray-200 dark:border-gray-700
                                                   text-gray-600 dark:text-gray-300
                                                   hover:bg-[#1a6386]/10 hover:border-[#1a6386]/40 hover:text-[#1a6386]
                                                   dark:hover:bg-blue-900/20 dark:hover:text-blue-400
                                                   transition-all duration-150 shadow-sm"
                                    >
                                        {suggestion}
                                    </button>
                                ))}
                            </div>
                        )}

                        {isLoading && (
                            <div className="flex justify-start animate-fade-in">
                                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#1a6386] to-[#207ba7] flex items-center justify-center mr-3 mt-0.5 shrink-0">
                                    <ChatBubbleLeftRightIcon className="h-4 w-4 text-white" />
                                </div>
                                <div className="bg-white dark:bg-gray-800/80 border border-gray-100 dark:border-gray-700 rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-3 shadow-sm">
                                    <div className="flex gap-1">
                                        <span className="w-2 h-2 bg-[#1a6386] dark:bg-blue-400 rounded-full animate-bounce"></span>
                                        <span className="w-2 h-2 bg-[#1a6386] dark:bg-blue-400 rounded-full animate-bounce [animation-delay:0.15s]"></span>
                                        <span className="w-2 h-2 bg-[#1a6386] dark:bg-blue-400 rounded-full animate-bounce [animation-delay:0.3s]"></span>
                                    </div>
                                    <span className="text-xs text-gray-400 dark:text-gray-500">VegaBot is thinking...</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Attachment Preview */}
                    {attachments.length > 0 && (
                        <div className="px-4 py-2 bg-gray-50 dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800">
                            <div className="flex flex-wrap gap-2">
                                {attachments.map((file, idx) => (
                                    <FileAttachment 
                                        key={idx} 
                                        file={file} 
                                        onRemove={() => removeAttachment(idx)} 
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Input */}
                    <div className="p-4 bg-white dark:bg-[#0d1117] border-t border-gray-100 dark:border-gray-800 shrink-0">
                        <div className="relative flex items-center gap-2">
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 
                                           hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-all"
                                title="Attach file"
                            >
                                <DocumentArrowUpIcon className="h-5 w-5" />
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                multiple
                                accept=".png,.jpg,.jpeg,.svg,.pdf,.doc,.docx,.txt,.csv,.json,.xml"
                                className="hidden"
                                onChange={handleFileSelect}
                            />
                            <input
                                type="text"
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                onKeyDown={handleKeyPress}
                                placeholder="Message VegaBot..."
                                className="flex-1 bg-gray-100 dark:bg-gray-800/80 border-0 focus:ring-2 focus:ring-[#1a6386]/20 dark:focus:ring-blue-500/20 
                                           rounded-xl px-4 py-3 pr-12 text-[15px] text-gray-800 dark:text-gray-200 
                                           placeholder-gray-400 dark:placeholder-gray-500 transition-all outline-none"
                                disabled={isLoading}
                            />
                            <button
                                disabled={(!message.trim() && attachments.length === 0) || isLoading}
                                className="absolute right-2 flex items-center justify-center w-8 h-8 rounded-lg 
                                           bg-[#1a6386] dark:bg-blue-600 text-white 
                                           disabled:opacity-30 disabled:cursor-not-allowed 
                                           hover:bg-[#165370] dark:hover:bg-blue-700 transition-all"
                                onClick={handleSend}
                            >
                                <PaperAirplaneIcon className="h-4 w-4" />
                            </button>
                        </div>
                        <p className="text-[11px] text-gray-400 dark:text-gray-600 mt-2 text-center">
                            VegaBot can make mistakes. Consider verifying important information.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}

export default AiChatWidget;
