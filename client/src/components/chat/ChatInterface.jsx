import React, { useState, useEffect, useRef } from 'react'
import { useApp } from '../../context/AppContext';
import api from '../../config/api';
import { SendIcon, Loader2Icon, XIcon } from 'lucide-react';
import toast from 'react-hot-toast';

const ChatInterface = ({ initialFiles = [], initialFolderId = null }) => {
    const { user, currentFolderId, theme, t } = useApp();
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [selectedFiles, setSelectedFiles] = useState([]);
    const [chatId, setChatId] = useState(null);
    const fileInputRef = useRef(null);

    // Close chat and reset
    useEffect(() => {
        return () => {
            setInput("");
            setSelectedFiles([]);
        };
    }, []);

    // Load chat history when component mounts
    useEffect(() => {
        if (!user) return;

        const loadChatHistory = async () => {
            try {
                // If we have initial files, create/select a chat with those files
                if (initialFiles.length > 0) {
                    // Create or get a chat associated with these files
                    const res = await api.post("/api/chats", {
                        title: `Files: ${initialFiles.map(f => f.name).join(', ')}`
                    }, {
                        headers: { "Content-Type": "application/json" }
                    });
                    const chatId = res.data.chat.id;
                    setChatId(chatId);

                    // Load the chat history
                    const historyRes = await api.get(`/api/chats/${chatId}`);
                    setMessages(historyRes.data.messages);
                } else {
                    // Create a new empty chat
                    const res = await api.post("/api/chats", {}, {
                        headers: { "Content-Type": "application/json" }
                    });
                    const chatId = res.data.chat.id;
                    setChatId(chatId);

                    // Load the chat history
                    const historyRes = await api.get(`/api/chats/${chatId}`);
                    setMessages(historyRes.data.messages);
                }
            } catch (error) {
                console.error("Error loading chat history:", error);
                toast.error("Failed to load chat history");
            }
        };

        loadChatHistory();
    }, [user, initialFiles, initialFolderId]);

    // Send message to AI
    const sendMessage = async (e) => {
        e.preventDefault();
        const trimmed = input.trim();
        if (!trimmed) return;

        // Ensure we have a chatId
        if (!chatId) {
            toast.error("Chat not initialized. Please try again.");
            return;
        }

        setInput("");
        setIsLoading(true);

        try {
            // Prepare file IDs from selected files
            const fileIds = selectedFiles.map(f => f.id);

            // Send message to AI using the existing chat ID
            const res = await api.post(`/api/chats/${chatId}/message`, {
                content: trimmed,
                fileIds
            }, {
                headers: { "Content-Type": "application/json" }
            });

            // Add user message to local state
            setMessages(prev => [...prev, {
                id: Date.now(),
                role: "user",
                content: trimmed,
                fileIds,
                createdAt: new Date()
            }]);

            // Clear selected files after sending
            setSelectedFiles([]);

            // If there's an AI response, add it
            if (res.data.message) {
                setMessages(prev => [...prev, {
                    id: res.data.message.id,
                    role: res.data.message.role,
                    content: res.data.message.content,
                    fileIds: res.data.message.fileIds,
                    createdAt: new Date(res.data.message.createdAt)
                }]);
            }

        } catch (error) {
            console.error("Send message error:", error);
            toast.error(error.response?.data?.error || "Failed to send message");
        } finally {
            setIsLoading(false);
        }
    };

    // Handle file selection
    const handleFileSelect = (e) => {
        const files = Array.from(e.target.files);
        if (files.length > 0) {
            // Get file info - use a temporary ID based on name+size until proper DB IDs are available
            const fileObjs = files.map(f => ({
                id: `temp-${Date.now()}-${f.name.replace(/\s+/g, '-')}`,  // Temporary ID
                name: f.name,
                size: f.size,
                type: f.type,
                original_name: f.name
            }));
            setSelectedFiles(fileObjs);
        }
        e.target.value = ""; // Reset input
    };

    // Toggle file selection
    const toggleFile = (fileId) => {
        setSelectedFiles(prev =>
            prev.some(f => f.id === fileId)
                ? prev.filter(f => f.id !== fileId)
                : [...prev, selectedFiles.find(f => f.id === fileId) || { id: fileId, name: "", size: 0, type: "", original_name: "" }]
        );
    };

    // Convert temporary file IDs to actual database format when sending
    const prepareFileIdsForAPI = (files) => {
        // In a real implementation, this would map temp IDs to actual DB file IDs
        // For now, return the file IDs as-is (will be validated on server)
        return files.map(f => f.id);
    };

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/80 p-6 transition-colors duration-300">
            <div className="w-full max-w-2xl bg-white border-4 border-black animate-slide-up">
                {/* Chat Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b-4 border-black bg-gray-50">
                    <div className="flex items-center gap-3">
                        <svg className="size-5 text-[var(--brutalist-accent)]" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M21 15a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h7.9l3 3h5.4l3-3H21v12zM5 13h14v-2H5v2zm0-6h14v-2H5v2zm0-6h14V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v2zm0-6h14V1H5c-1 0-1 1 1v2z"/>
                        </svg>
                        <h2 className="text-lg font-bold uppercase tracking-wide text-black">{t("aiChatbot") || "AI Chatbot"}</h2>
                    </div>
                    <button onClick={() => setMessages([])} className="text-sm text-gray-500 hover:text-black transition-colors">
                        {t("newChat") || "New Chat"}
                    </button>
                </div>

                {/* Chat Messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4" style={{maxHeight: 'calc(100vh - 280px)'}}>
                    {messages.map((msg, idx) => (
                        <div key={msg.id} className={`max-w-2xl p-4 rounded-lg ${
                            msg.role === 'user' ? 'bg-[var(--brutalist-accent)] text-white ml-auto' : 'bg-gray-100 text-black mr-auto'
                        }`}>
                            <div className="flex gap-2 mb-1">
                                <span className="text-xs font-bold uppercase tracking-wide">
                                    {msg.role === 'user' ? t("you") || "You" : t("ai") || "AI"}
                                </span>
                                <span className="text-xs text-gray-400">
                                    {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString() : ''}
                                </span>
                            </div>
                            <p className="whitespace-pre-line">{msg.content}</p>
                            {msg.fileName && (
                                <div className="mt-2 text-sm text-gray-400">
                                    {t("referencing") || "Referring to"}:
                                    <span className="ml-1 font-medium">{msg.fileName}</span>
                                </div>
                            )}
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex items-center justify-center py-8">
                            <Loader2Icon className="size-5 animate-spin text-gray-300" />
                        </div>
                    )}
                </div>

                {/* File Selection Area */}
                {selectedFiles.length > 0 && (
                    <div className="p-4 border-t-4 border-black bg-gray-50 mb-4">
                        <div className="flex flex-wrap gap-2 text-sm">
                            {selectedFiles.map((f, i) => (
                                <span key={i} className="px-3 py-1 bg-white text-black rounded text-xs uppercase tracking-wide">
                                    {f.original_name || f.name}
                                </span>
                            ))}
                        </div>
                        <button
                            onClick={() => setSelectedFiles([])}
                            className="mt-2 text-xs text-[var(--brutalist-accent)] font-bold uppercase tracking-wide hover:underline"
                        >
                            {t("deselectFiles") || "Deselect"}
                        </button>
                    </div>
                )}

                {/* File Attach Button */}
                <div className="p-4 border-t-4 border-black bg-gray-50">
                    <button
                        ref={fileInputRef}
                        type="button"
                        className="flex items-center gap-2 px-4 py-2 bg-[var(--brutalist-accent)] hover:bg-[#166534] text-white font-bold uppercase tracking-wide transition-colors"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <svg className='size-4' viewBox="0 0 24 24" fill="currentColor">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2V6h2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6h2zm8-2V5h2v12a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V5h2z"/>
                        </svg>
                        {selectedFiles.length > 0 ? `(${selectedFiles.length} files)` : t("attachFiles") || "Attach Files"}
                    </button>
                    <input
                        type="file"
                        multiple
                        ref={fileInputRef}
                        onChange={(e) => handleFileSelect(e)}
                        className="hidden"
                    />
                </div>

                {/* Message Input */}
                <form
                    onSubmit={sendMessage}
                    className="p-4 border-t-4 border-black bg-gray-50"
                >
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder={t("typeMessage") || "Type a message..."}
                            disabled={isLoading}
                            className="flex-1 px-4 py-2 border-2 border-black rounded focus:outline-none focus:border-[var(--brutalist-accent)]"
                        />
                        <button
                            type="submit"
                            disabled={isLoading || !input.trim()}
                            className="px-6 py-2 bg-[var(--brutalist-accent)] hover:bg-[#166534] text-white font-bold uppercase tracking-wide transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoading ? t("sending") || "Sending..." : t("send") || "Send"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default ChatInterface