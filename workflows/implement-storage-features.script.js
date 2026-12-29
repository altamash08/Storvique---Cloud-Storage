export const meta = {
  name: 'implement-storage-features',
  description: 'Implement smart file management, storage management, and team collaboration features',
  phases: [
    { title: 'Phase 1: File Management' },
    { title: 'Phase 2: Storage Management' },
    { title: 'Phase 3: Collaboration Features' },
    { title: 'Phase 4: Integration & Testing' }
  ]
}

// Phase 1: Smart File Management
const fileManagement = await pipeline(
  [
    {
      key: 'folder-operations',
      prompt: `Implement folder CRUD operations. Create server-side controllers and routes for:
1. Create folder endpoint - POST /api/folders with name and parentId
2. Rename folder endpoint - PUT /api/folders/:id with newName
3. Delete folder endpoint - DELETE /api/folders/:id (soft delete)
4. Get folders by parent endpoint - GET /api/folders?parentId=xxx

Create server/controllers/folderController.js with:
- createFolder (with S3 object key generation based on parentId)
- renameFolder
- deleteFolder (move to trash with parentId)
- getFoldersByParent

Create server/routes/folderRoutes.js for all endpoints.

Return: Summary of files created and key implementation details.`
    },
    {
      key: 'move-copy-files',
      prompt: `Implement move and copy file operations:
1. Move file endpoint - POST /api/files/:id/move with destinationParentId
2. Copy file endpoint - POST /api/files/:id/copy with destinationParentId

Add methods to server/controllers/fileController.js:
- moveFile (update parentId in database, S3 copy if same bucket)
- copyFile (create new S3 object, update database with new key)

Return: Summary of changes needed.`
    },
    {
      key: 'view-toggle',
      prompt: `Implement grid/list view toggle functionality:
1. Add view state to AppContext (gridView: boolean)
2. Create GridView.jsx component displaying file cards in grid
3. Create ListView.jsx component displaying files in table/list format
4. Update FileGrid.jsx to conditionally render based on view state
5. Add view toggle button to Header or Drive page

Use leukemia-icon or similar for grid/list icon toggles.

Return: Summary of changes to make.`
    },
    {
      key: 'file-preview',
      prompt: `Implement file preview modal:
1. Create server/routes/previews.js with GET /api/files/:id/preview
2. Create server/controllers/previewController.js serving file content
3. Create FilePreview.jsx modal component with:
   - Preview of images, PDFs, text files
   - Download button
   - File info display (size, type, last modified)
   - Similar to existing preview in codebase
4. Add preview to FileCard.jsx or FileGrid.jsx with click handler
5. Support common file types: images, PDFs, TXT, code files

Return: Summary of files to create/update.`
    }
  ],
  d => agent(`Adversarially verify file management: Ensure folders, move/copy, views, and previews work together correctly`, { label: `verify:file-management`, phase: 'Phase 1', schema: { findings: 'array of findings with file, originalSummary, description, impact' } })
)

// Extended Phase 1: Comprehensive File Upload System
const uploadSystem = await pipeline(
  [
    {
      key: 'upload-config',
      prompt: `Configure universal file upload support without restrictions:
1. Create server/config/upload.js with settings:
   - UNLIMITED file types (mentally disabled MIME validation)
   - STRICT mode for actual S3 and database only
   - MAX_FILE_SIZE check based on user+workspace quota only
   - Use formidable multer config with extended fields
2. Remove client/src/index.css and server routes with hardcoded file whitelist
3. Update client/src/components/ui/Input.jsx remove file type restrictions
4. Ensure upload hook accepts any file that passes user quota check
5. Set up unlimited MIME type array in multer config

Return: Configuration ready for unlimited file uploads.`
    },
    {
      key: 'quota-enforced-upload',
      prompt: `Implement quota-based upload validation:
1. Create server/routes/upload.js with POST /api/upload endpoint that:
   - Validates file against user storage limit (not fixed limit)
   - Validates against workspace quota if uploading to workspace
   - Returns error 413 with specific message if file too large for quota
   - Records storage increment after successful upload
2. Update server/routes/upload.js middleware to get user quota dynamically
3. Add server/controllers/quotaController.js with getEffectiveQuota(userId)
4. Add to useDrive.js hook in client to handle upload errors gracefully
5. Show user-friendly error: "File too large for your ${plan} plan"
6. Display real-time upload progress with quota awareness

Return: Upload endpoint with verified quota limits.`
    },
    {
      key: 'drag-drop-upload',
      prompt: `Implement drag and drop file upload:
1. Create server/routes/upload.js endpoint:
   - POST /api/upload/drop with files array and parentId
   - Handle multiple files concurrently with promises
   - Return array of uploaded file objects
   - Skip duplicates, maintain original names
2. Update server/middleware/upload.js to support multiple files
3. Create file upload state and handlers in useDrive.js hook:
   - handleFileDrop with drag-over detection
   - validate files against quota before uploading
   - Show progress bars for each file individually
   - Handle retry for failed uploads
4. Update FileGrid.jsx or DropZone.jsx to accept drag/drop events
5. Add visual drag-over feedback (dashed border with accent color)
6. Integrate into folder selection/previews

Return: Full drag and drop upload implementation.`
    },
    {
      key: 'file-metadata',
      prompt: `Enhance file metadata display and storage:
1. Verify database file schema has: name, originalName, size, mimeType, originalExtension, lastModified
2. Update file upload handler to always preserve original name and extension:
   - CHECKSUM extensions with path parsing
   - self-contained language for robust extension detection
3. Create server/routes/fileMetadata.js endpoints:
   - GET /api/files/:id/metadata - return full file metadata
   - GET /api/files/by-name - search by original filename
4. Update client/src/components/files/FileCard.jsx to show:
   - Original filename display
   - Clear file type label
   - Pretty date formatting
   - Human-readable file size (KB/MB/GB)
   - File type size indicator (icons)
5. Handle binary/messy extensions gracefully
6. Add extension icon badges for visual distinction

Return: Enhanced file metadata storage and display.`
    },
    {
      key: 'large-file-handling',
      prompt: `Implement robust large file upload handling:
1. Configure server with sensible timeouts but unlimited size:
   - Enable chunked uploads for files >512MB
   - Use multipart/form-data progress tracking
   - Store temp files during chunked upload
   - Cleanup temp files on failure or completion
2. Update upload handler to support resumable uploads:
   - Extract file checksum before upload
   - Allow resume from last successful chunk
   - Validate partial chunks on resume
3. Add server/routes/upload-async.js for background processing:
   - POST /api/upload/async with file (preserves name, type)
   - GET /api/upload/:id/status returns progress
   - Returns file URL when complete
4. Update client hook to poll for async upload status
5. Create UploadStatus.jsx component showing progress bar
6. Handle network errors and retry logic
7. Display accurate size values up to GB

Return: Complete large file upload solution with resumable chunks.`
    },
    {
      key: 'download-original',
      prompt: `Ensure secure original file downloads:
1. Create server/routes/download.js GET /api/files/:id/download:
   - Stream file content from S3/DB with proper mime type headers
   - Set Content-Disposition: attachment with original filename
   - Verify user has access to file before streaming
   - Add integrity check on stream
2. Update any existing download endpoints to use this template
3. Add download rate limiting to prevent abuse
4. Ensure sensitive file metadata isn't exposed in headers
5. Log each download (counters, file names for analytics)
6. Update client hook to use secure download endpoint

Return: Secure download functionality preserving original format.`
    },
    {
      key: 'universal-file-icons',
      prompt: `Create icon system for all file types:
1. Review and enhance existing icons in client/src/assets/:
   - Add icons for: video, audio, archive/zipped, 3d/model, encrypted, standard, code
   - Use lucide-react or similar for broad support
   - Map 1000+ MIME types to visual icons
2. Create helper utility iconify-file-type.js:
   - Get icon by MIME type or extension
   - Fallback to generic file icon
   - Cache frequently used icons
3. Update FileCard/FileGrid/FilePreview.jsx to use dynamic icons
4. Add color coding by file type for visual quick-identification
5. Add size indicators (color consistency for same types)

Return: Universal file icon system supporting all formats.`
    }
  ],
  d => agent(`Adversarially verify upload system: Ensure unlimited file types work, quota enforcement is accurate, drag-drop functions, and metadata is properly preserved during large file uploads`, { label: `verify:upload-system`, phase: 'Phase 1', schema: { findings: 'array of findings on upload functionality, quota checks, and file handling' } })
)

// Phase 2: Storage Management
const storageFeatures = await pipeline(
  [
    {
      key: 'storage-usage',
      prompt: `Implement storage usage display:
1. Add storageUsed, storageLimit, isPremium to database/user model
2. Create server/routes/storage.js with:
   - GET /api/storage - return current usage and limits
   - PUT /api/storage/plan - upgrade to premium plan
3. Create server/controllers/storageController.js with quota validation
4. Update database migration if needed to add storage fields
5. Create StorageUsage.jsx component showing:
   - Progress bar of storage used vs total
   - Bandwidth colors (green < 70%, yellow 70-90%, red > 90%)
   - Storage type breakdown counts
6. Add StorageUsage.jsx to Dashboard or User page
7. Call storage endpoint on app mount to update usage in AppContext

Return: Summary of changes to implement storage tracking.`
    },
    {
      key: 'large-files',
      prompt: `Identify and display large files:
1. Add API endpoint GET /api/files/large?size=100 to find files > X MB
2. Create server/controllers/fileController.js section for largeFiles
3. Create LargeFiles.jsx component showing:
   - List of files sorted by size (largest first)
   - Show file name and size (formatted elegantly)
   - Add action to compress or delete options
4. Add LargeFiles.jsx to Dashboard or browse features
5. Show count badge or icon indicating top large files

Return: Summary of implementation details.`
    },
    {
      key: 'recent-files',
      prompt: `Display recently uploaded files:
1. Add "createdAt" timestamp to file/folder database records
2. Create API endpoint GET /api/files/recent?limit=20 sorted by createdAt
3. Create server/controllers/previewController.js function for getting recent
4. Add to or create RecentFiles.jsx component:
   - Compact list showing icons + names + timestamp
   - Show "Today", "Yesterday", or date format
   - Click to open in Drive
   - Add to Dashboard or main view
5. Update actual search/query to respect recently for autocomplete

Return: Summary of recent files storage and display.`
    },
    {
      key: 'storage-plans',
      prompt: `Create storage plans UI:
1. Create server/controllers/plansController.js with plan tiers:
   - Free (10GB)
   - Premium (100GB)
   - Enterprise (1TB)
2. Create server/routes/plans.js with endpoints for plan selection
3. Create StoragePlans.jsx component showing:
   - 3 plan cards in clear grid layout
   - Previous/current active plan highlight
   - Price per month/year (soft sell)
   - Feature comparison (what each plan includes)
   - Upgrade button
4. Add premium badge/icon to storage usage component
5. After upgrade, update user's storage limit in database

Return: Summary of plan UI and upgrade process.`
    }
  ],
  d => agent(`Adversarially verify storage: Ensure usage tracking, large files, recent files, and plans display correctly`, { label: `verify:storage`, phase: 'Phase 2', schema: { findings: 'array of findings, file, severity' } })
)

// Phase 3: Team Collaboration
const collaborationFeatures = await pipeline(
  [
    {
      key: 'team-structure',
      prompt: `Basic team structure (Step 1 - Foundation):
1. Create server/controllers/workspaceController.js with:
   - createWorkspace(userId, name)
   - updateWorkspace(id, updates)
   - deleteWorkspace(id)
   - getMemberWorkspaces(userId)
2. Create server/routes/workspaceRoutes.js
3. Update database schema for Workspaces with:
   - id, name, ownerId, createdAt
   - Member table with userId, workspaceId, role (ADMIN/EDITOR/VIEWER)
4. Update server/server.js to include new workspace routes
5. API WIP for basic workspace CRUD - rename later to Team/Groups if preferred

Return: Workspace/Team foundational structure.`
    },
    {
      key: 'shared-workspaces-ui',
      prompt: `Create shared workspaces UI:
1. Create SharedWorkspaces.jsx page with:
   - List of workspaces user has access to
   - Create new workspace button (opens modal)
   - Click workspace to enter
   - Each workspace card shows: name, member count, last activity, role badge
2. Create server/views/SharedWithMe.jsx export to use or extend
3. Add navigation link to SharedWorkspaces in Sidebar
4. Create CreateWorkspaceModal.jsx for new workspace form
5. Use people/group icons for team workspaces
6. Filter navigation: Drive for personal + workspaces

Return: Shared workspaces page and modal.`
    },
    {
      key: 'workspace-operations',
      prompt: `Implement workspace member and file operations:
1. Extend workspaceController with:
   - getWorkspace(id) - return workspace + members
   - addMember(workspaceId, userId, role) - invite or add
   - updateMember(workspaceId, userId, role)
   - removeMember(workspaceId, userId)
   - getFilesByWorkspace(workspaceId) - shared files
2. Create server/routes/workspaceRoutes.js for all operations
3. Add invite UI in workspace modal
4. Default user is Owner/Admin of personal workspace
5. Ensure file browser respects workspace context for shared items

Return: Workspace member management and file access.`
    },
    {
      key: 'comments-system',
      prompt: `Create file comment system:
1. Create database comment table:
   - id, fileId, userId, content, createdAt, updatedAt
2. Create server/controllers/commentController.js with:
   - addComment(fileId, userId, content)
   - getComments(fileId)
   - updateComment(commentId, content)
   - deleteComment(commentId)
3. Create server/routes/comments.js
4. Update server/server.js with comments routes
5. Create CommentSidebar.jsx component:
   - Reusable sidebar on file view (via split panel)
   - Comment list with user avatar + avatar initials
   - Input to add new comments
   - Reply to comments functionality
   - Timestamp of comment
6. Integrate comments into FilePreview.jsx and Folder view

Return: Full comment system complete.`
    }
  ],
  d => agent(`Adversarially verify collaboration: Ensure shared workspaces, members, roles, and comments work`, { label: `verify:collaboration`, phase: 'Phase 3', schema: { findings: 'array of findings' } })
)

// Phase 4: Final Integration and Polish
const polishAndIntegration = await pipeline(
  [
    {
      key: 'dashboard-integration',
      prompt: `Update Dashboard page to showcase all new features:
1. Read client/src/pages/Dashboard.jsx
2. Redesign with productivity-first brutalist layout including:
   - Storage progress card (with upgrade option)
   - Quick action buttons: Upload (drag-drop), Create Folder, Share, New Workspace
   - Recent files/activity feed (from Phase 2)
   - Large files alert if storage > 80%
   - Quick access to shared workspaces
   - Storage metric breakdown
   - File type icons (images, videos, audio, docs, code, archives)
3. Ensure consistency with app's brutalist design system
4. Use icons like: folder-plus, upload, share-2, user-plus, hard-drive, play, music, file, code-2, zip

Return: Updated Dashboard page showcasing all features.`
    },
    {
      key: 'portal-integration',
      prompt: `Update main entry portals for new features:
1. Update client/src/pages/Drive.jsx to support:
   - Drag-drop file upload in the main view (DropZone overlay)
   - View toggle button (grid/list) next to sort
   - File preview on click (with comments sidebar)
2. Update Sidebar navigation to include:
   - Storage metrics section with upgrade CTA
   - Recent files section
   - Large files section (if storage > 80%)
   - Shared workspaces entry
3. Update FileGrid/FileCard to handle unlimited file types (show appropriate icons)
4. Ensure all upload flows preserve original file metadata
5. Add global upload indicator for in-progress uploads

Return: Main UI fully integrated with all features.`
    },
    {
      key: 'activity-timeline',
      prompt: `Add activity timeline feature:
1. Create database activity table:
   - id, userId, type (file-created, shared, commented, etc), entityId, timestamp, message
2. Create server/controllers/activityController.js with:
   - getActivity(userId, limit)
   - addAction(activity object)
3. Create server/routes/activities.js
4. Create ActivitySidebar.jsx component:
   - Show user's activity history
   - Item types with icons: file added, file shared, comment added, file moved, folder created
   - Click activity to open related item
   - Group by day for readability (Today/Yesterday/Date)
5. Add Timeline icon to header and link to main sidebar
6. Integrate with workspaceController and commentController to auto-record actions
7. Show recent activity in Dashboard and Drive headings

Return: Activity timeline UI and backend hooks.`
    },
    {
      key: 'permissions-logic',
      prompt: `Implement role-based access control:
1. Update server/controllers/fileController and folderController check:
   - For workspace files: user must have READ/WRITE/ADMIN role in workspace
   - For personal files: user must own or be admin
2. Update share logic to consider workspace context
3. Add role badges to shared workspace member lists
4. Prevent users from editing if not EDITOR/ADMIN
5. Disable drag-drop/upload permission view UI based on role
6. Return: RBC enforcement in all operations

Return: Role-based access implemented throughout app.`
    }
  ],
  d => agent(`Adversarially verify integration: Ensure dashboard and portals display all features, drag-drop works, permissions enforce correctly`, { label: `verify:integration`, phase: 'Phase 4', schema: { findings: 'array of findings with verification results' } })
)

console.log('\n=== FILE MANAGEMENT FEATURES ===')
console.log(fileManagement.map(r => `- [${r.key}] ${r.summary}`))

console.log('\n=== STORAGE MANAGEMENT FEATURES ===')
console.log(storageFeatures.map(r => `- [${r.key}] ${r.summary}`))

console.log('\n=== TEAM COLLABORATION FEATURES ===')
console.log(collaborationFeatures.map(r => `- [${r.key}] ${r.summary}`))

console.log('\n=== FINAL INTEGRATION ===')
const finalPolish = Object.keys(polishAndIntegration).map(key => ({
  key,
  checks: polishAndIntegration[key].tasks.filter(t => t.step === 'finish')
}))
console.log(finalPolish.map(r => `- [${r.key}] ` + r.checks.map(c => c.assumption).join(', ')))

console.log('\n=== IMPLEMENTATION COMPLETE ===')
console.log('Review findings from verification phases to ensure all features work correctly.')
