// File Controller
// Handles all file-related operations:
// - Upload, rename, move, and delete files
// - Preview and download files
// - Share and management operations
import { sql } from "../config/db.js";
import path from 'path';
import crypto from 'crypto';
import { getSignedFileUrl, uploadToStorage } from "../utils/s3Helper.js";
import { adjustUserStorage, cleanupShareLinks, permanentDeleteFileRecord } from "../services/storageService.js";

// Map of UI sort options to database query column names
// Map UI-friendly keyword to SQL ORDER BY clause
const SORT_MAP = {
    name_asc: "name ASC",       // Sort by name, A-Z (ascending)
    name_desc: "name DESC",     // Sort by name, Z-A (descending)
    date_asc: "created_at ASC", // Sort by date, oldest first
    date_desc: "created_at DESC", // Sort by date, newest first
    size_asc: "size ASC",       // Sort by size, smallest first
    size_desc: "size DESC",     // Sort by size, largest first
};

// Upload file(s)
// Endpoint: POST /api/files/upload
// Purpose: Accepts multiple files from client, stores them in S3, and records metadata in database
// Security: All uploads require user authentication (handled by 'protect' middleware)
export const uploadFiles = async (req, res) => {
    try {
        console.log("=== FILE UPLOAD START ===");
        console.log("User ID:", req.user?.id);
        console.log("Files received:", req.files?.length);
        console.log("Storage before:", req.user?.storage_used, `bytes (${(Number(req.user?.storage_used) / (1024*1024*1024)).toFixed(2)} GB)`);

        // STEP 1: Verify files were actually uploaded
        if(!req.files?.length){
            console.log("No files in request");
            return res.status(400).json({ error: "No files uploaded." });
        }

        // STEP 2: Find target folder (if user specified one)
        const folderId = req.body.folder_id || req.body.folderId;
        let targetFolderId = null;

        console.log("Folder ID from request:", folderId);

        // Only proceed if folder_id is provided, is not "null" or "root", and matches user
        if(folderId && folderId !== "null" && folderId !== "root"){
            const [folder] = await sql`
            SELECT id FROM folders
            WHERE id = ${folderId}
              AND owner_id = ${req.user.id}
              AND is_trashed = false
            `;
            if(!folder){
                console.log("Target folder not found");
                return res.status(404).json({ error: "Target folder not found." });
            }
            targetFolderId = folder.id;
            console.log("Target folder:", targetFolderId);
        }

        // STEP 3: Calculate total size of all files to be uploaded
        // Calculate total size of all files being uploaded
        // We need this to check against user's quota
        const totalNewBytes = req.files.reduce((acc, f)=>acc + f.size, 0);
        console.log("Total file size:", totalNewBytes, `bytes (${(totalNewBytes / (1024*1024)).toFixed(2)} MB)`);

        // STEP 4: Check if user has enough storage quota for these files
        if(Number(req.user.storage_used) + totalNewBytes > Number(req.user.storage_limit)){
            const limitGb = (Number(req.user.storage_limit) / (1024 * 1024 * 1024)).toFixed(1);
            console.log("Upload exceeds quota");
            return res.status(400).json({ error: `Upload exceeds storage quota limit of ${limitGb} GB.` });
        }

        // STEP 5: Upload all files in parallel for performance
        // We process all files at once instead of one by one to save time
        console.log("Starting parallel file uploads...");
        const createdFiles = await Promise.all(
            req.files.map(async (multerFile, index) => {
                console.log(`Processing file ${index + 1}/${req.files.length}:`, multerFile.originalname, `(${multerFile.size} bytes)`);

                try {
                    // Extract file extension (e.g., ".jpg")
                    const fileExt = path.extname(multerFile.originalname);

                    // Generate unique S3 key to store the file
                    // Format: users/[userId]/[timestamp]_[random8chars].[extension]
                    // Example: users/abc-123/1704067200000_a1b2c3d4.jpg
                    const randomString = crypto.randomBytes(8).toString("hex");
                    const s3Key = `users/${req.user.id}/${Date.now()}_${randomString}${fileExt}`;

                    console.log("Uploading to S3 with key:", s3Key);

                    // Upload file buffer to S3-compatible object storage
                    await uploadToStorage(multerFile.buffer, s3Key, multerFile.mimetype);

                    // Store file metadata in the database
                    console.log("Recording file in database...");
                    const [row] = await sql`
                    INSERT INTO files (
                        name,          -- Display name (same as original for now)
                        original_name, -- Full original filename
                        mime_type,     -- File MIME type (image/jpeg, text/plain, etc.)
                        size,          -- File size in bytes
                        s3_key,        -- S3 object key for retrieval later
                        folder_id,     -- Parent folder ID (NULL if uploaded to root)
                        owner_id       -- User who owns the file
                    ) VALUES (${multerFile.originalname},
                               ${multerFile.originalname},
                               ${multerFile.mimetype},
                               ${multerFile.size},
                               ${s3Key},
                               ${targetFolderId},
                               ${req.user.id})
                    RETURNING *  -- Return the inserted row with all fields
                    `;
                    console.log("File created:", row.id);
                    return row;

                } catch (fileError) {
                    console.error("Error processing file:", fileError);
                    throw fileError;
                }
            })
        )

        // STEP 6: Update user's storage usage counter
        // This prevents storage quota from being exceeded
        console.log("Updating user storage usage...");
        const updatedStorage = await adjustUserStorage(req.user.id, totalNewBytes);

        // STEP 7: Return success response with created files and updated storage info
        console.log("Upload successful!");
        console.log("=== FILE UPLOAD END ===");
        return res.status(201).json({
            files: createdFiles,          // Array of file objects that were created
            storage_used: updatedStorage  // New total storage used (bytes)
        });

    } catch (error) {
        // ERROR HANDLING: Log full error details for debugging
        console.error("=== FILE UPLOAD CRASH ===");
        console.error("Error type:", error.name);        // e.g., "Error", "MultipartError"
        console.error("Error message:", error.message);  // e.g., "File size too large"
        console.error("Error stack:", error.stack);      // Full stack trace for debugging

        // Return generic 500 error (server crashed)
        // The detailed logs in console help identify the specific issue
        return res.status(500).json({ error: error.message });
    }
}

// Get files in folder 
// GET /api/files
export const getFiles = async (req, res) => {
    try {
        const {folder, folder_id, search, sort = "name_asc", page = 1, limit = 50} = req.query;

        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
        const offset = (pageNum - 1) * limitNum;
        const orderBy = SORT_MAP[sort] || SORT_MAP.name_asc;

        const targetFolder = folder_id ?? folder;
        const targetFolderId = !targetFolder || targetFolder === "null" || targetFolder === "root" ? null : targetFolder;
        const isSearch = Boolean(search?.trim())
        const pattern = `%${search?.trim()}%`;

        const [rows, countRows] = await Promise.all([
            sql`
            SELECT * FROM files
            WHERE owner_id = ${req.user.id} AND is_trashed = false
            AND (${isSearch}::boolean = true AND name ILIKE ${pattern} OR ${isSearch}::boolean = false AND folder_id IS NOT DISTINCT FROM ${targetFolderId})
            ORDER BY ${sql.unsafe(orderBy)}
            LIMIT ${limitNum} OFFSET ${offset}
            `,

            sql`
            SELECT COUNT(*)::int AS total FROM files
            WHERE owner_id = ${req.user.id} AND is_trashed = false
            AND (${isSearch}::boolean = true AND name ILIKE ${pattern} OR ${isSearch}::boolean = false AND folder_id IS NOT DISTINCT FROM ${targetFolderId})
            `,
        ])

        const totalFiles = countRows[0].total;

        return res.status(200).json({
            files: rows,
            pagination: {
                page: pageNum,
                limit: limitNum,
                totalFiles,
                totalPages: Math.ceil(totalFiles / limitNum),
            }
        })

    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}

// Get presigned preview/download URL for a file
// GET /api/files/:id/preview
export const getFilePreviewUrl = async (req, res) => {
    try {
        const [file] = await sql`
        SELECT * FROM files WHERE id = ${req.params.id} AND owner_id = ${req.user.id}
        `;

        if(!file){
            return res.status(404).json({ error: "File not found." });
        }
        const downloadUrl = await getSignedFileUrl(file.s3_key)
        return res.status(200).json({ url: downloadUrl, file });

    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}

// Rename file
// PATCH /api/files/:id/rename
export const renameFile = async (req, res) => {
    try {
        const { name } = req.body;
        if(!name?.trim()){
            return res.status(400).json({ error: "File name is required." });
        }
        const [file] = await sql`
            UPDATE files
            SET name = ${name.trim()}, updated_at = NOW()
            WHERE id = ${req.params.id} AND owner_id = ${req.user.id} AND is_trashed = false
            RETURNING *
        `;

        if(!file){
             return res.status(404).json({ error: "File not found." });
        }

        return res.status(200).json({ file });

    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}

// Move file to different folder
// PATCH /api/files/:id/move
export const moveFile = async (req, res) => {
    try {
        const targetFolder = req.body.target_folder ?? req.body.targetFolder;

        if (targetFolder) {
            const [destFolder] = await sql`
            SELECT id FROM folders
            WHERE id = ${targetFolder} AND owner_id = ${req.user.id} AND is_trashed = false
            `;

            if(!destFolder){
               return res.status(404).json({ error: "Destination folder not found." }); 
            }
        }

        const [file] = await sql`
        UPDATE files
        SET folder_id = ${targetFolder || null}, updated_at = NOW()
        WHERE id = ${req.params.id} AND owner_id = ${req.user.id} AND is_trashed = false
        RETURNING *
        `;

        if (!file){
            return res.status(404).json({ error: "File not found." });
        }

        return res.status(200).json({ file });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}

// Soft delete file
// DELETE /api/files/:id
export const softDeleteFile = async (req, res) => {
    try {
        const [file] = await sql`
        UPDATE files
        SET is_trashed = true, trashed_at = NOW(), updated_at = NOW()
        WHERE id = ${req.params.id} AND owner_id = ${req.user.id} AND is_trashed = false
        RETURNING *
        `;

        if(!file){
             return res.status(404).json({ error: "File not found." });
        }

        await cleanupShareLinks([file.id], [])
        return res.status(200).json({ message: "File moved to Trash." });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}

// Restore file from Trash
// POST /api/files/:id/restore
export const restoreFile = async (req, res) => {
    try {
        const [file] = await sql`
            UPDATE files
            SET is_trashed = false, trashed_at = NULL, updated_at = NOW()
            WHERE id = ${req.params.id} AND owner_id = ${req.user.id} AND is_trashed = true
            RETURNING id
        `;

        if(!file){
            return res.status(404).json({ error: "File not found in Trash." });
        }

        return res.status(200).json({ message: "File restored from Trash." });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}

// Permanently delete file
// DELETE /api/files/:id/permanent
export const permanentDeleteFile = async (req, res) => {
    try {
         const [file] = await sql`
         SELECT * FROM files WHERE id = ${req.params.id} AND owner_id = ${req.user.id}
         `;

         if(!file){
            return res.status(404).json({ error: "File not found." });
         }

         await permanentDeleteFileRecord(file, req.user.id)
         return res.status(200).json({ message: "File permanently deleted." });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}