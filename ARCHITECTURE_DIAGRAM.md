# 📊 Architecture & Data Flow Visualization

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     WEB BROWSER CLIENTS                     │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────┐         ┌─────────────────┐          │
│  │  Tab 1: Alice   │         │  Tab 2: Bob     │          │
│  │  Collaborative  │         │  Collaborative  │          │
│  │  Editor         │         │  Editor         │          │
│  │                 │         │                 │          │
│  │  Features:      │         │  Features:      │          │
│  │  • Real-time    │         │  • Real-time    │          │
│  │  • Cursors      │◄────────►  • Cursors      │          │
│  │  • Sync         │         │  • Sync         │          │
│  └────────┬────────┘         └────────┬────────┘          │
│           │                            │                    │
│           └────────────┬───────────────┘                    │
│                        │                                    │
│        Hocuspocus Provider (WebSocket)                     │
│        - CRDT Sync                                         │
│        - Awareness (Cursors)                               │
│                        │                                    │
│              localStorage                                  │
│              editorUserName="Alice"                         │
└────────────────────────┬─────────────────────────────────────┘
                         │
                         │ WebSocket: ws://127.0.0.1:1234
                         ▼
        ┌────────────────────────────────┐
        │  HOCUSPOCUS SERVER (Node.js)   │
        │  Real-time Collaboration       │
        │  ┌──────────────────────────┐  │
        │  │ CRDT (Yjs)               │  │
        │  │ - Document state         │  │
        │  │ - Sync operations        │  │
        │  └──────────────────────────┘  │
        │  ┌──────────────────────────┐  │
        │  │ Awareness                │  │
        │  │ - User presence          │  │
        │  │ - Cursor positions       │  │
        │  └──────────────────────────┘  │
        │                                │
        │  running on ws://127.0.0.1:1234
        └────────────────┬───────────────┘
                         │
                         │ HTTP REST API
                         ▼
        ┌────────────────────────────────┐
        │  LARAVEL BACKEND (PHP)         │
        │  http://127.0.0.1:8000         │
        │  ┌──────────────────────────┐  │
        │  │ DocumentController       │  │
        │  │ - Save revisions         │  │
        │  │ - GET/POST endpoints     │  │
        │  └──────────────────────────┘  │
        │  ┌──────────────────────────┐  │
        │  │ CollaboratorController   │  │
        │  │ - User management        │  │
        │  │ - Activity tracking      │  │
        │  └──────────────────────────┘  │
        │                                │
        └────────────────┬───────────────┘
                         │
                         │ Query/Insert
                         ▼
        ┌────────────────────────────────┐
        │  MYSQL DATABASE                │
        │  editordocument                │
        │  ┌──────────────────────────┐  │
        │  │ collaborators            │  │
        │  │ - name, color            │  │
        │  │ - documents_edited       │  │
        │  │ - last_active            │  │
        │  └──────────────────────────┘  │
        │  ┌──────────────────────────┐  │
        │  │ documents                │  │
        │  │ - title, content         │  │
        │  │ - last_editor            │  │
        │  └──────────────────────────┘  │
        │  ┌──────────────────────────┐  │
        │  │ document_revisions       │  │
        │  │ - content, editor_name   │  │
        │  │ - change_summary         │  │
        │  │ - character_count        │  │
        │  └──────────────────────────┘  │
        └────────────────────────────────┘
```

---

## User Journey Flow

### Journey 1: First Time User

```
┌──────────────────┐
│ Open Browser     │
│ localhost:8000   │
└────────┬─────────┘
         │
         ▼
┌──────────────────────────┐
│ No localStorage found    │
│ Show prompt:             │
│ "Masukkan nama anda"     │
└────────┬─────────────────┘
         │
         ▼
┌──────────────────────────┐
│ User input: "Alice"      │
└────────┬─────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ POST /collaborators/get-or-create│
│ Body: { name: "Alice" }          │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────┐
│ Database Check:          │
│ SELECT * WHERE name=...  │
└────────┬─────────────────┘
         │
    ┌────┴─────┐
    │           │
    ▼           ▼
┌────────┐  ┌─────────────────────────┐
│ FOUND  │  │ NOT FOUND - CREATE NEW  │
└────────┘  └──────────┬──────────────┘
    │                  │
    │                  ▼
    │         ┌──────────────────────┐
    │         │ INSERT:              │
    │         │ - name: "Alice"      │
    │         │ - color: "#FF6B6B"   │
    │         │ - documents_edited: 0│
    │         │ - last_active: NOW   │
    │         └──────────┬───────────┘
    │                    │
    └────────┬───────────┘
             │
             ▼
    ┌─────────────────────────┐
    │ Save to localStorage    │
    │ editorUserName="Alice"  │
    └────────┬────────────────┘
             │
             ▼
    ┌──────────────────────────┐
    │ Set Awareness Field:     │
    │ - name: "Alice"          │
    │ - color: "#FF6B6B"       │
    └────────┬─────────────────┘
             │
             ▼
    ┌──────────────────────────┐
    │ Update UI:               │
    │ Header: "👤 Alice"       │
    │ Panel: "Alice (You)"     │
    └────────┬─────────────────┘
             │
             ▼
    ┌──────────────────────────┐
    │ ✅ Ready to Collaborate! │
    └──────────────────────────┘
```

---

### Journey 2: Returning User

```
┌──────────────────┐
│ Open Browser     │
│ localhost:8000   │
└────────┬─────────┘
         │
         ▼
┌──────────────────────────┐
│ Check localStorage       │
│ editorUserName="Alice"   │
└────────┬─────────────────┘
         │
    YES  │  NO
    ─────┴─────
         │
    YES  ▼
    ┌─────────────────────────────┐
    │ POST /collaborators/...     │
    │ Body: { name: "Alice" }     │
    └────────┬────────────────────┘
             │
             ▼
    ┌──────────────────────────┐
    │ SELECT from DB           │
    │ WHERE name="Alice"       │
    └────────┬─────────────────┘
             │
             ▼
    ┌──────────────────────────┐
    │ UPDATE last_active=NOW   │
    │ documents_edited += 1    │
    └────────┬─────────────────┘
             │
             ▼
    ┌──────────────────────────┐
    │ NO PROMPT! Direct to     │
    │ Editor with "Alice"      │
    └──────────────────────────┘
```

---

## Real-time Editing Flow

### When User Types

```
User A Types "H" in Tiptap Editor
         │
         ▼
    ┌─────────────────────────┐
    │ Tiptap onChange Event   │
    └────────┬────────────────┘
             │
             ▼
    ┌─────────────────────────┐
    │ Yjs Document Update     │
    │ (CRDT operation)        │
    └────────┬────────────────┘
             │
    ┌────────┴──────────┐
    │                   │
    ▼                   ▼
┌─────────────┐    ┌──────────────────────┐
│ Hocuspocus  │    │ POST /documents/{id} │
│ Broadcast   │    │ /update              │
│ to User B   │    │ → Save to DB         │
└────┬────────┘    └──────────────────────┘
     │                      │
     ▼                      ▼
 User B Sees        ┌──────────────────────┐
 Change Real-time   │ Database INSERT:     │
 (< 100ms)          │ - content: "<p>H..." │
                    │ - editor_name: "A"  │
                    │ - created_at: NOW   │
                    └──────────────────────┘
```

---

## Cursor Tracking Flow

### When User Moves Cursor

```
User A Moves Cursor to Position 5
         │
         ▼
┌──────────────────────────────────┐
│ CollaborationCursor Extension    │
│ Detect cursor position change    │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ Hocuspocus Awareness Update      │
│ Broadcast cursor position        │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ User B Awareness Listener        │
│ Receive cursor position update   │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ Render Cursor in Editor          │
│ - Position: 5                    │
│ - Color: User A's color          │
│ - Label: "Alice"                 │
│ - Show in real-time              │
└──────────────────────────────────┘
```

---

## History Retrieval Flow

### When User Clicks "📋 History"

```
User Clicks "📋 History" Button
         │
         ▼
┌──────────────────────────────────┐
│ showHistory() Function           │
│ - Open Modal                     │
│ - Show loading state             │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ GET /documents/{id}/revisions    │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ DocumentController@revisions     │
│ SELECT revisions WHERE doc_id=..│
│ ORDER BY created_at DESC         │
│ LIMIT 50                         │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ Return JSON:                     │
│ [                                │
│   {                              │
│     id: 1,                       │
│     editor_name: "Alice",        │
│     created_at: "2026-05-20...", │
│     content: "<p>Full HTML...</p>"
│   },                             │
│   ...                            │
│ ]                                │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ Client JS Process JSON           │
│ - Build revision items           │
│ - Show preview text              │
│ - Add restore buttons            │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ Display in Modal:                │
│ [Revision 5] 14:30 by Alice      │
│ [Revision 4] 14:28 by Bob        │
│ [Revision 3] 14:25 by Alice      │
│ [Restore buttons visible]        │
└──────────────────────────────────┘
```

---

## Version Restore Flow

### When User Clicks "Restore this version"

```
User Clicks "Restore this version"
         │
         ▼
┌──────────────────────────────────┐
│ Confirmation Dialog              │
│ "Are you sure...?"               │
└────────┬─────────────────────────┘
         │
    YES  │
         ▼
┌──────────────────────────────────┐
│ restoreRevision(id, content)     │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ editor.commands.setContent()     │
│ Update Tiptap with old content   │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ POST /documents/{id}/update      │
│ Body: {                          │
│   content: old_content,          │
│   editor_name: current_user      │
│ }                                │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ DocumentController@update        │
│ - UPDATE documents               │
│ - INSERT new revision entry      │
│   (showing restore action)       │
│ - Broadcast event                │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ Database Updated:                │
│ - documents.content = old_HTML   │
│ - Insert new revision            │
│ - All users sync via Hocuspocus  │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ Success Message                  │
│ "Version restored successfully"  │
│ Modal closes                     │
└──────────────────────────────────┘
```

---

## Data Sync Timeline (Multi-user Example)

```
TIME    USER A              HOCUSPOCUS          USER B
────────────────────────────────────────────────────────────

T0:00   Types "H"
        │
        ├─────────────────────────►
        │ CRDT op
        │                          ├─────────────────►
        │                          │ Broadcast        Receives "H"
        │                          │                  Doc updates
        │                          │ 
        ├──────────────────────────► POST /update
        │ Save to DB                             

T0:01                                            Types "i"
        │                         ◄──────────────┤
        │                         │ CRDT op      │
        │ Receives "i"           │              │
        │◄──────────────────────┤ Broadcast     │
        │                         │              │
        │                         ├─────────────►
        │                         │ Save to DB

T0:02   Moves cursor to
        position 2
        │
        ├──► Awareness update (cursor position)
        │         │
        │         ├────────────────►  User B sees
        │         │                   Alice's cursor
        │         │

T0:03   Doc now shows:    
        "Hi" (collaborative)
        Both users have     ← CRDT synced both edits
        full content
```

---

## Database State After Editing

```
INITIAL STATE:
collaborators table:
  id=1, name="Alice", color="#FF6B6B", documents_edited=0, last_active=T0

documents table:
  id=1, title="My Doc", content="<p></p>", last_editor=NULL

document_revisions table:
  (empty)

─────────────────────────────────────────────────────────────

AFTER ALICE TYPES "HELLO":

collaborators table:
  id=1, name="Alice", color="#FF6B6B", documents_edited=1, last_active=T0:05

documents table:
  id=1, title="My Doc", content="<p>Hello</p>", last_editor="Alice"

document_revisions table:
  id=1, doc_id=1, editor="Alice", content="<p>H</p>", created_at=T0:00
  id=2, doc_id=1, editor="Alice", content="<p>He</p>", created_at=T0:01
  id=3, doc_id=1, editor="Alice", content="<p>Hel</p>", created_at=T0:02
  id=4, doc_id=1, editor="Alice", content="<p>Hell</p>", created_at=T0:03
  id=5, doc_id=1, editor="Alice", content="<p>Hello</p>", created_at=T0:04

─────────────────────────────────────────────────────────────

AFTER BOB JOINS & TYPES " WORLD":

collaborators table:
  id=1, name="Alice", color="#FF6B6B", documents_edited=1, last_active=T0:05
  id=2, name="Bob", color="#4ECDC4", documents_edited=1, last_active=T0:06

documents table:
  id=1, title="My Doc", content="<p>Hello World</p>", last_editor="Bob"

document_revisions table:
  (5 from Alice...)
  id=6, doc_id=1, editor="Bob", content="<p>Hello </p>", created_at=T0:05
  id=7, doc_id=1, editor="Bob", content="<p>Hello W</p>", created_at=T0:05
  id=8, doc_id=1, editor="Bob", content="<p>Hello Wo</p>", created_at=T0:06
  id=9, doc_id=1, editor="Bob", content="<p>Hello Wor</p>", created_at=T0:06
  id=10, doc_id=1, editor="Bob", content="<p>Hello World</p>", created_at=T0:06
```

---

This visualization helps understand:
✅ How components connect
✅ Data flow between systems
✅ Real-time synchronization
✅ Database state changes
✅ User journeys

**All three features working together in perfect harmony!** 🎉
