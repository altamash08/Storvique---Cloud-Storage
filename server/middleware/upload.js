// File Upload Configuration for Cloud Storage
// Uses multer for handling multipart/form-data uploads
// Files are stored in memory (not on disk) to save space and improve performance
import multer from "multer";

// Store uploaded files in memory as buffers
const storage = multer.memoryStorage();

// Get maximum file size from environment variable (default: 100 MB)
// This limit protects the server from large files
const maxFileSize = process.env.MAX_FILE_SIZE
    ? Number(process.env.MAX_FILE_SIZE)
    : 104857600; // 100 MB

// Configure multer middleware for parsing file uploads
export const upload = multer({
    storage: storage,              // Use memory storage
    limits: {
        fileSize: maxFileSize,     // Cap file size at 100 MB
    },
    // Note: All file types are accepted (unlimited MIME types)
    // Quota enforcement happens in the controller, not here
});