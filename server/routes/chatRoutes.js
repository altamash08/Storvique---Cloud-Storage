import express from "express";
import { protect } from "../middleware/auth.js";
import { sendChatMessage, getChatHistory, createChat, renameChat, deleteChat } from "../controllers/chatController.js";

const chatRouter = express.Router();

// All chat routes require authentication
chatRouter.use(protect);

// POST /api/chats - Create a new chat session
chatRouter.post("/", createChat);

// GET /api/chats/:chatId - Get chat history for a specific chat
chatRouter.get("/:chatId", getChatHistory);

// POST /api/chats/:chatId - Send a message and get AI response
chatRouter.post("/:chatId/message", sendChatMessage);

// POST /api/chats/:chatId/rename - Rename a chat
chatRouter.post("/:chatId/rename", renameChat);

// DELETE /api/chats/:chatId - Delete a chat
chatRouter.delete("/:chatId", deleteChat);

export default chatRouter;