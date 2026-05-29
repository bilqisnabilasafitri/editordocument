# Collaborative Editor Features

This document describes the three main features implemented for multi-user collaborative editing.

## 1. Multi-User Editing

**What it does:**
- Multiple users can edit the same document simultaneously in real-time
- Changes are synchronized instantly across all connected clients
- Built on top of Hocuspocus (a CRDT-based server) and Yjs (shared data types)

**How it works:**
- When you connect to the editor, you enter a shared document room
- All edits are synchronized through the Hocuspocus server
- The document maintains state consistency across all clients
- Conflicts are automatically resolved using CRDT (Conflict-free Replicated Data Type) algorithms

**Files involved:**
- `server.js` - Hocuspocus server running on `ws://127.0.0.1:1234`
- `resources/js/app.js` - Client-side editor initialization
- `@tiptap/extension-collaboration` - Tiptap's collaboration extension

---

## 2. Live Cursor Tracking

**What it does:**
- See other users' cursors in real-time with their names and colors
- Visual indication of where other collaborators are editing
- Automatic color assignment to each user

**Features:**
- **User Panel**: Shows all active collaborators with:
  - Avatar with initials
  - User name (marked as "You" for current user)
  - Online status indicator
  - Unique color for visual identification

- **Cursor Visibility**: 
  - Each user's cursor is displayed with their assigned color
  - Cursor position updates in real-time as others type
  - Hover over cursors to see user information

**How it works:**
1. When you enter your name at startup, a unique color is assigned
2. This information is broadcast via Hocuspocus awareness feature
3. The awareness layer tracks which users are connected and editing
4. Tiptap's `CollaborationCursor` extension renders cursors for each user
5. The collaborators list updates automatically as users connect/disconnect

**Files involved:**
- `@tiptap/extension-collaboration-cursor` - Renders user cursors
- `resources/js/app.js` - Manages collaborator list and awareness updates
- `resources/views/editor.blade.php` - UI for collaborators panel

---

## 3. Version History

**What it does:**
- Automatically saves a revision every time the document is updated
- Track who made each change and when
- Browse previous versions of the document
- Restore any previous version with one click

**Features:**

### History Tracking:
- **Automatic Saves**: Every significant change creates a new revision
- **Editor Information**: Tracks who made each change
- **Timestamp**: Records exact date and time of each change
- **Change Summary**: Categorizes changes (Brief edit, Moderate edit, Major edit)
- **Character Count**: Tracks document length for each revision

### Version History Modal:
- Accessible via "📋 History" button in the header
- Shows up to 50 recent revisions in reverse chronological order (newest first)
- Each revision displays:
  - Revision number (counting from newest)
  - Date and time created
  - Editor name
  - Content preview (first 150 characters)
  - Content preview panel for better visibility
  - "Restore this version" button

### Recent Changes Sidebar:
- Shows 5 most recent changes
- Quick access to recent edits
- Click any change to restore that version

### How to use:
1. **View History**: Click "📋 History" button in the header
2. **Browse Versions**: Scroll through the revision list
3. **Restore Version**: 
   - Click "Restore this version" button on any revision
   - Confirm when prompted
   - The document content will be restored to that version
   - The restoration is saved as a new revision

**Database Structure:**
```
document_revisions table:
- id (auto-increment)
- document_id (references documents)
- editor_name (who made the change)
- content (full document HTML)
- change_summary (Brief/Moderate/Major edit)
- character_count (number of characters)
- created_at (timestamp)
- updated_at (timestamp)
```

**Files involved:**
- `app/Http/Controllers/DocumentController.php` - Handles revision CRUD
- `app/Models/DocumentRevision.php` - Revision data model
- `app/Models/Document.php` - Document model with revision relationship
- `database/migrations/*` - Database schema
- `resources/js/app.js` - Revision loading and restore functionality

---

## Setup & Running

### Prerequisites:
- PHP 8.2+
- Node.js 18+
- MySQL/SQLite database
- Composer
- npm

### Installation Steps:

1. **Install PHP dependencies:**
   ```bash
   composer install
   ```

2. **Install Node dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment:**
   ```bash
   cp .env.example .env
   php artisan key:generate
   ```

4. **Run database migrations:**
   ```bash
   php artisan migrate
   ```

5. **Start the Hocuspocus server:**
   ```bash
   npm run collab
   # Or: node server.js
   ```

6. **Build frontend assets:**
   ```bash
   npm run build
   ```

7. **Start Laravel development server:**
   ```bash
   php artisan serve
   ```

8. **Visit the editor:**
   - Open http://localhost:8000 in your browser
   - Enter your name when prompted
   - Open multiple browser tabs/windows to test collaboration

---

## Real-Time Synchronization Flow

```
User 1 Types → Tiptap Editor → Yjs Document → Hocuspocus Server → Yjs Doc → Tiptap Editor → User 2 Sees Change
                                                      ↓
                                    Database (Auto-save revision)
                                    DocumentRevision table
```

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                     Web Browser                         │
├─────────────────────────────────────────────────────────┤
│  Tiptap Rich Text Editor                               │
│  ├─ StarterKit (formatting)                            │
│  ├─ Collaboration (Yjs sync)                           │
│  └─ CollaborationCursor (user cursors)                │
├─────────────────────────────────────────────────────────┤
│  Yjs (Shared State)                                    │
│  └─ Real-time CRDT synchronization                    │
├─────────────────────────────────────────────────────────┤
│  Hocuspocus Provider (WebSocket)                       │
│  └─ ws://127.0.0.1:1234                               │
└─────────────────┬───────────────────────────────────────┘
                  │ WebSocket
        ┌─────────▼──────────┐
        │ Hocuspocus Server  │
        │ (Node.js/CRDT)     │
        └─────────┬──────────┘
                  │ HTTP/AJAX
        ┌─────────▼─────────────┐
        │  Laravel Backend      │
        ├───────────────────────┤
        │ DocumentController    │
        │ - Save revisions      │
        │ - Manage history      │
        │ - Broadcast events    │
        └─────────┬─────────────┘
                  │
        ┌─────────▼──────────────┐
        │  MySQL Database        │
        ├────────────────────────┤
        │ documents              │
        │ document_revisions     │
        └────────────────────────┘
```

---

## Key Technologies

1. **Hocuspocus**: CRDT-based real-time collaboration server
2. **Yjs**: Shared data structure for real-time sync
3. **Tiptap**: Modern rich text editor with collaboration support
4. **Laravel**: PHP backend for persistence and history
5. **WebSockets**: Real-time bidirectional communication
6. **CRDT**: Conflict-free Replicated Data Types for eventual consistency

---

## Troubleshooting

### Hocuspocus server not connecting:
- Ensure `npm run collab` is running
- Check that the WebSocket URL is correct (`ws://127.0.0.1:1234`)
- Check browser console for connection errors

### Changes not being saved to history:
- Verify Laravel server is running (`php artisan serve`)
- Check that database migrations have been run
- Review Laravel logs in `storage/logs/`

### Collaborators not showing:
- Refresh the page
- Check browser console for JavaScript errors
- Ensure awareness is properly configured in Hocuspocus

### History not loading:
- Check that `/documents/{id}/revisions` endpoint is accessible
- Verify database has revision entries
- Check Laravel logs for any errors

---

## Performance Considerations

- **Large Documents**: The CRDT approach handles large documents efficiently
- **Many Collaborators**: Hocuspocus can handle 100+ concurrent users
- **History Storage**: Consider archiving old revisions periodically (not yet implemented)
- **Bandwidth**: Incremental changes are synced, reducing data transfer

---

## Future Enhancements

- [ ] Version comparison (diff view between revisions)
- [ ] Selective revision restoration (restore only part of a revision)
- [ ] Revision comments/annotations
- [ ] User presence awareness with activity feed
- [ ] Document sharing and permissions
- [ ] Export revision history
- [ ] Automatic revision cleanup (archive old revisions)
- [ ] Offline support
- [ ] Undo/Redo stacks per user
