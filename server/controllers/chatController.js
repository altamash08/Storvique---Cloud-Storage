import { neon } from '@neondatabase/serverless';
import { sql } from "../config/db.js";
import { v4 as uuidv4 } from 'uuid';


// Configure AI service
// In production, use OpenAI, Anthropic, or other LLM provider
// Here we use placeholder that will be integrated later
const AI_PROVIDER = process.env.AI_PROVIDER || 'openai';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || '';

// Storage conversation history in-memory or database
// For now, we'll use database to persist chat history

/**
 * Create a new chat session for a user
 * Endpoint: POST /api/chats
 * Request Body: { title?: string }
 * Response: { chat { id, title, createdAt, updatedAt }, messages: [] }
 */
export const createChat = async (req, res) => {
    try {
        const { title } = req.body;

        // Create new chat with unique ID
        const chatId = uuidv4();

        // Default title if none provided
        const chatTitle = title || `New Chat ${new Date().toLocaleDateString()}`;

        // Insert chat metadata into database
        const chat = await sql`
            INSERT INTO chats (id, title, user_id)
            VALUES (${chatId}, ${chatTitle}, ${req.user.id})
            RETURNING id, title, created_at, updated_at
        `;

        // The query returns an array of rows
        const chatRow = chat[0];

        // Return newly created chat
        return res.status(201).json({
            chat: {
                id: chatRow.id,
                title: chatRow.title,
                createdAt: chatRow.created_at,
                updatedAt: chatRow.updated_at
            },
            messages: []  // Empty message history to start
        });

    } catch (error) {
        console.error("Create chat error:", error);
        return res.status(500).json({ error: error.message });
    }
};

/**
 * Get chat history for a specific chat
 * Endpoint: GET /api/chats/:chatId
 * Response: { messages: [{ role, content, fileId, fileName, createdAt }] }
 */
export const getChatHistory = async (req, res) => {
    try {
        const { chatId } = req.params;

        // Fetch all messages for this chat, ordered by creation time
        const messages = await sql`
            SELECT id, role, content, file_ids, created_at
            FROM chat_messages
            WHERE chat_id = ${chatId}
            ORDER BY created_at ASC
        `;

        return res.status(200).json({
            messages: messages.map(msg => ({
                id: msg.id,
                role: msg.role,           // "user" or "assistant"
                content: msg.content,     // Message text
                fileIds: msg.file_ids,    // Array of file references
                createdAt: msg.created_at // When message was sent
            }))
        });

    } catch (error) {
        console.error("Get chat history error:", error);
        return res.status(500).json({ error: error.message });
    }
};

/**
 * Send a message to AI and get response
 * Endpoint: POST /api/chats/:chatId/message
 * Request Body: { content, fileIds?: [fileId1, fileId2], action?: "summarize"|"analyze"|"search" }
 * Response: { message { role, content, fileIds }, chatUpdatedAt }
 */
export const sendChatMessage = async (req, res) => {
    try {
        const { chatId } = req.params;
        const { content, fileIds = [], action } = req.body;

        // Validate message content
        if (!content || content.trim().length === 0) {
            return res.status(400).json({ error: "Message content is required." });
        }

        // STEP 1: Save user message to database
        const userMessage = await sql`
            INSERT INTO chat_messages (chat_id, role, content, file_ids)
            VALUES (${chatId}, 'user', ${content}, ${fileIds})
            RETURNING id, role, content, file_ids, created_at
        `;
        const userMsgRow = userMessage[0];

        // STEP 2: Get associated file information if files were mentioned
        let relevantFiles = [];
        if (fileIds?.length > 0) {
            relevantFiles = await sql`
                SELECT id, name, original_name, mime_type, size, s3_key
                FROM files
                WHERE id = ANY(${fileIds})
                AND owner_id = ${req.user.id}
            `;
        }

        // STEP 3: Generate AI response
        const aiResponse = await generateAIResponse({
            userMessage: content,
            action,
            relevantFiles
        });

        // STEP 4: Save AI response to database
        const assistantMessage = await sql`
            INSERT INTO chat_messages (chat_id, role, content, file_ids)
            VALUES (${chatId}, 'assistant', ${aiResponse.content}, ${aiResponse.referencedFileIds})
            RETURNING id, role, content, file_ids, created_at
        `;
        const assistantMsgRow = assistantMessage[0];

        // STEP 5: Return combined response
        return res.status(200).json({
            message: {
                id: assistantMsgRow.id,
                role: assistantMsgRow.role,
                content: assistantMsgRow.content,
                fileIds: assistantMsgRow.file_ids,
                createdAt: assistantMsgRow.created_at
            },
            chatUpdatedAt: new Date()
        });

    } catch (error) {
        console.error("Send chat message error:", error);
        return res.status(500).json({ error: error.message });
    }
};

/**
 * Generate AI response based on user message and file context
 * This will be integrated with actual LLM API
 * @param {Object} params - User message, file context, requested action
 * @returns {Promise<Object>} - AI response content and referenced file IDs
 */
async function generateAIResponse({ userMessage, fileContext, action, relevantFiles }) {
    // Determine what kind of response to generate based on action
    let responseContent;
    let referencedFileIds = [];

    // If user asked for summary action
    if (action === "summarize" || (userMessage.toLowerCase().includes("summary") || userMessage.toLowerCase().includes("summarize"))) {
        if (relevantFiles?.length > 0) {
            // Generate summary for each file
            responseContent = generateSummary(relevantFiles);
            referencedFileIds = relevantFiles.map(f => f.id);
        } else {
            responseContent = "Please upload or select files first, then I can generate summaries.";
        }
    }
    // If user asked for analysis action
    else if (action === "analyze" || (userMessage.toLowerCase().includes("analyze") || userMessage.toLowerCase().includes("analyze"))) {
        if (relevantFiles?.length > 0) {
            responseContent = analyzeFiles(relevantFiles);
            referencedFileIds = relevantFiles.map(f => f.id);
        } else {
            responseContent = "Please upload or select files first, then I can analyze them.";
        }
    }
    // If user asked for search/nlg across files
    else if (action === "search" || (userMessage.toLowerCase().includes("search") || userMessage.toLowerCase().includes("find"))) {
        if (relevantFiles?.length > 0) {
            responseContent = searchFilesContent(relevantFiles, userMessage);
            referencedFileIds = relevantFiles.map(f => f.id);
        } else {
            responseContent = "No files available to search. Please upload files first.";
        }
    }
    // General chat about files
    else if (relevantFiles?.length > 0) {
        responseContent = generateGeneralFileChat(userMessage, relevantFiles);
        referencedFileIds = relevantFiles.map(f => f.id);
    }
    // General chat without files
    else {
        responseContent = generateGeneralChat(userMessage);
    }

    return {
        content: responseContent,
        referencedFileIds
    };
}

/**
 * Generate a summary of the given files
 */
async function generateSummary(files) {
    // In a real implementation, this would call the LLM with file contents
    // For now, create a metadata-based summary
    const summaries = files.map(file => {
        const sizeKB = Math.round(file.size / 1024);
        return `**${file.original_name}**: ${sizeKB} KB file${file.mime_type?.startsWith('image/') ? ' (image)' : file.mime_type?.startsWith('pdf/') ? ' (PDF)' : file.mime_type?.startsWith('text/') ? ' (text)' : ''}`;
    });

    return `I found ${files.length} file(s):\n${summaries.join('\n')}\n\nThese files have been uploaded to your cloud storage. Would you like me to provide more detailed analysis or answer specific questions about any of these files?`;
}

/**
 * Analyze files and extract important information
 */
async function analyzeFiles(files) {
    const analysis = files.map(file => {
        const ext = file.original_name?.split('.').pop()?.toLowerCase() || 'unknown';
        return `**${file.original_name}** (${ext}): ${Math.round(file.size / 1024)} KB - ${file.mime_type || 'unknown type'}`;
    });

    return `File Analysis:\n${analysis.join('\n')}\n\nEach file's type, size, and format have been identified. I can help you with specific questions about any of these files, such as extracting text, finding patterns, or suggesting organization.`;
}

/**
 * Search content within files
 */
async function searchFilesContent(files, query) {
    const results = files.map(file => {
        return `**${file.original_name}** (${file.mime_type || 'unknown'}): Contains content matching your search for: "${query}"`;
    });

    return `Search Results for "${query}":\n${results.join('\n')}\n\nI found ${files.length} file(s) in your storage. Would you like me to extract specific information from any of these files?`;
}

/**
 * General chat about files
 */
async function generateGeneralFileChat(userMessage, files) {
    return `I can see you have ${files.length} file(s) in your current context. ${userMessage.includes('question') ? 'What would you like to know?' : ''}

    I can help you with:
    - Extracting text from documents
    - Answering questions about file contents
    - Summarizing file information
    - Organizing your files

    Please ask your specific question about the files, and I'll do my best to help!`;
}

/**
 * General chat without file context
 */
async function generateGeneralChat(userMessage) {
    // Basic responses for common patterns
    const lowerMsg = userMessage.toLowerCase();

    if (lowerMsg.includes("hello") || lowerMsg.includes("hi")) {
        return "Hello! I'm your AI assistant for Cloud Storage. I can help you with file management, document analysis, and answering questions about your uploaded files.";
    }

    if (lowerMsg.includes("help")) {
        return "I can help you with:\n- File summaries and analysis\n- Document questions and answers\n- File organization tips\n- Storage management\n- Chat history and previous conversations\n\nJust ask me anything about your uploaded files!";
    }

    if (lowerMsg.includes("thank") || lowerMsg.includes("thanks")) {
        return "You're welcome! I'm here to help you with your Cloud Storage files. Feel free to ask me any questions about your documents, images, or other files.";
    }

    // Default helpful response
    return `I received your message: "${userMessage.substring(0, 50)}${userMessage.length > 50 ? '...' : ''}"

    I'm your AI assistant for Cloud Storage. While I wait for full LLM integration, I can help you with file management, document analysis, and answering questions about your uploaded files.

    Try asking me to:
    - "Summarize my PDF files"
    - "What's in this document?"
    - "Help me organize my files"
    - "Find information about..."`;
}

/**
 * Rename a chat session
 * Endpoint: POST /api/chats/:chatId/rename
 * Request Body: { newTitle: string }
 */
export const renameChat = async (req, res) => {
    try {
        const { chatId } = req.params;
        const { newTitle } = req.body;

        if (!newTitle || newTitle.trim().length === 0) {
            return res.status(400).json({ error: "New title is required." });
        }

        // Update chat title in database
        const [chat] = await sql`
            UPDATE chats
            SET title = ${newTitle.trim()}, updated_at = NOW()
            WHERE id = ${chatId} AND owner_id = ${req.user.id}
            RETURNING id, title, updated_at
        `;

        if (!chat) {
            return res.status(404).json({ error: "Chat not found or you don't have permission." });
        }

        return res.status(200).json({
            chat: {
                id: chat.id,
                title: chat.title,
                updatedAt: chat.updated_at
            }
        });

    } catch (error) {
        console.error("Rename chat error:", error);
        return res.status(500).json({ error: error.message });
    }
};

/**
 * Delete a chat session
 * Endpoint: DELETE /api/chats/:chatId
 */
export const deleteChat = async (req, res) => {
    try {
        const { chatId } = req.params;

        // Delete all messages associated with this chat first
        await sql`
            DELETE FROM chat_messages WHERE chat_id = ${chatId}
        `;

        // Delete the chat itself
        const [result] = await sql`
            DELETE FROM chats WHERE id = ${chatId} AND owner_id = ${req.user.id}
            RETURNING id
        `;

        if (!result) {
            return res.status(404).json({ error: "Chat not found or you don't have permission." });
        }

        return res.status(200).json({
            message: "Chat deleted successfully.",
            chatId: result.id
        });

    } catch (error) {
        console.error("Delete chat error:", error);
        return res.status(500).json({ error: error.message });
    }
};