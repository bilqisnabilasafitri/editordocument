<!DOCTYPE html>
<html>

<head>

    <title>
        Collaborative Editor
    </title>

    <meta name="csrf-token" content="{{ csrf_token() }}">
    <script>window.documentId = {{ $document->id ?? 1 }};</script>

    @vite([
        'resources/js/app.js',
        'resources/css/app.css'
    ])

    <style>

        body {
            background: linear-gradient(135deg, #232526, #414345);
            color: #f7f7f7;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            min-height: 100vh;
        }

        .editor-container {
            display: flex;
            gap: 20px;
            min-height: 100vh;
            padding: 24px;
            box-sizing: border-box;
        }

        .editor-main {
            flex: 1;
            display: flex;
            flex-direction: column;
            background: rgba(255,255,255,0.95);
            border-radius: 18px;
            box-shadow: 0 18px 60px rgba(0,0,0,0.24);
            overflow: hidden;
            border: 1px solid rgba(255,255,255,0.15);
        }

        .editor-header {
            padding: 15px 20px;
            border-bottom: 1px solid #e0e0e0;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .editor-header h2 {
            margin: 0;
            font-size: 22px;
            color: #111;
        }

        .header-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            align-items: center;
        }

        .header-actions button {
            padding: 10px 16px;
            border: none;
            background: linear-gradient(135deg, #2d89ff, #6c63ff);
            color: white;
            border-radius: 10px;
            cursor: pointer;
            font-size: 14px;
            transition: transform 0.18s ease, box-shadow 0.18s ease;
            box-shadow: 0 8px 18px rgba(45,137,255,0.18);
        }

        .header-actions button:hover {
            transform: translateY(-1px);
            box-shadow: 0 12px 24px rgba(45,137,255,0.24);
        }

        #editor {
            flex: 1;
            padding: 30px;
            overflow-y: auto;
            background: #fff;
            color: #1f1f1f;
            position: relative;
        }

        .ProseMirror {
            outline: none;
            min-height: 400px;
        }

        .ProseMirror:focus {
            outline: none;
        }

        /* Cursor tracking styles */
        .cm-cursors {
            position: absolute;
            z-index: 9999;
            pointer-events: none;
        }

        .collaboration-cursor {
            border-left: 2px solid;
            border-color: currentColor;
            height: 20px;
            pointer-events: none;
            position: absolute;
            word-break: break-all;
            transition: border-color 0.1s;
        }

        .collaboration-cursor__label {
            position: absolute;
            top: -1.4em;
            left: -1px;
            font-size: 12px;
            line-height: 1.5;
            background-color: currentColor;
            padding: 2px 6px;
            border-radius: 3px;
            color: white;
            user-select: none;
            font-weight: 500;
            white-space: nowrap;
        }

        .sidebar {
            width: 320px;
            display: flex;
            flex-direction: column;
            gap: 20px;
        }

        .sidebar-panel {
            background: rgba(255,255,255,0.96);
            border-radius: 14px;
            box-shadow: 0 18px 40px rgba(0,0,0,0.14);
            overflow: hidden;
            display: flex;
            flex-direction: column;
            border: 1px solid rgba(0,0,0,0.08);
        }

        .panel-header {
            padding: 16px 18px;
            border-bottom: 1px solid rgba(0,0,0,0.08);
            font-weight: 700;
            font-size: 14px;
            color: #2d2d2d;
            background: rgba(242,242,242,0.95);
        }

        .panel-content {
            padding: 18px;
            flex: 1;
            overflow-y: auto;
            font-size: 13px;
            min-height: 160px;
        }

        .collaborator-item {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px;
            background: #f9f9f9;
            border-radius: 4px;
            margin-bottom: 8px;
        }

        .collaborator-avatar {
            width: 32px;
            height: 32px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            font-size: 12px;
        }

        .collaborator-info {
            flex: 1;
        }

        .collaborator-name {
            font-weight: 600;
            color: #333;
            margin-bottom: 2px;
        }

        .collaborator-status {
            font-size: 12px;
            color: #666;
        }

        .status-badge {
            display: inline-block;
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #4caf50;
            margin-right: 4px;
        }

        .revision-item {
            padding: 10px;
            border-bottom: 1px solid #e0e0e0;
            cursor: pointer;
            transition: background 0.2s;
        }

        .revision-item:last-child {
            border-bottom: none;
        }

        .revision-item:hover {
            background: #f0f0f0;
        }

        .revision-time {
            font-weight: 600;
            color: #333;
            font-size: 12px;
        }

        .revision-author {
            font-size: 12px;
            color: #666;
            margin-top: 4px;
        }

        .revision-preview {
            font-size: 11px;
            color: #999;
            margin-top: 6px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .no-data {
            color: #999;
            text-align: center;
            padding: 20px 10px;
            font-size: 12px;
        }

        /* Modal Styles */
        .modal {
            display: none;
            position: fixed;
            z-index: 1000;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0,0,0,0.5);
        }

        .modal.show {
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .modal-content {
            background-color: white;
            padding: 0;
            border-radius: 8px;
            width: 90%;
            max-width: 800px;
            max-height: 80vh;
            overflow-y: auto;
            box-shadow: 0 4px 16px rgba(0,0,0,0.2);
        }

        .modal-header {
            padding: 20px;
            border-bottom: 1px solid #e0e0e0;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .modal-header h3 {
            margin: 0;
            font-size: 18px;
        }

        .modal-close {
            background: none;
            border: none;
            font-size: 24px;
            cursor: pointer;
            color: #999;
        }

        .modal-body {
            padding: 20px;
        }

        .revision-detail {
            border: 1px solid #e0e0e0;
            border-radius: 4px;
            padding: 15px;
            margin-bottom: 15px;
        }

        .revision-meta {
            display: flex;
            justify-content: space-between;
            margin-bottom: 10px;
            font-size: 13px;
        }

        .revision-content {
            background: #f9f9f9;
            padding: 15px;
            border-radius: 4px;
            border-left: 3px solid #2196f3;
            max-height: 300px;
            overflow-y: auto;
            font-family: 'Courier New', monospace;
            font-size: 12px;
            color: #333;
            white-space: pre-wrap;
            word-wrap: break-word;
        }

        /* Remote cursor overlay */
        #cursor-overlay {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
        }

        .remote-cursor {
            pointer-events: none;
            transform: translateY(-2px);
            transition: top 0.12s linear, left 0.12s linear;
            width: 0px;
            display: block;
        }

        .remote-cursor-label {
            position: absolute;
            top: -20px;
            left: 6px;
            padding: 2px 6px;
            border-radius: 6px;
            color: white;
            font-size: 12px;
            white-space: nowrap;
            box-shadow: 0 6px 14px rgba(0,0,0,0.18);
        }

        .btn-restore {
            background: #2196f3;
            color: white;
            border: none;
            padding: 8px 16px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 13px;
            margin-top: 10px;
        }

        .btn-restore:hover {
            background: #1976d2;
        }

        .document-item {
            padding: 15px;
            border: 1px solid #e0e0e0;
            border-radius: 4px;
            margin-bottom: 12px;
            cursor: pointer;
            transition: all 0.2s;
            background: white;
        }

        .document-item:hover {
            background: #eef2ff;
            border-color: #6c63ff;
            box-shadow: 0 10px 22px rgba(108,99,255,0.18);
        }

    </style>
</head>

<body>
    <noscript>
        <div style="position: fixed; inset: 0; background: rgba(0,0,0,0.85); color: white; display: flex; align-items: center; justify-content: center; z-index: 2000; text-align: center; padding: 20px;">
            <div>
                <h2>JavaScript diperlukan</h2>
                <p>Editor kolaboratif memerlukan JavaScript untuk berjalan. Pastikan JavaScript diaktifkan di browser Anda.</p>
            </div>
        </div>
    </noscript>

<div class="editor-container">

    <div class="editor-main">

        <div class="editor-header">

            <h2>{{ $document->title ?? 'Collaborative Editor' }}</h2>

            <div class="header-actions">
                <div id="user-info" style="padding: 8px 16px; background: #f5f5f5; border-radius: 4px; margin-right: 10px; font-size: 14px; color: #333;">
                    <span id="current-user">Loading...</span>
                </div>
                <button id="btn-docs" onclick="showDocuments()">📄 Documents</button>
                <button id="btn-history" onclick="showHistory()">📋 History</button>
                <button id="btn-users" onclick="toggleUsers()">👥 Users</button>
                <button onclick="clearUserData()" title="Change User">🔄 Switch User</button>
            </div>

        </div>

        <div id="editor"></div>

    </div>

    <div class="sidebar">

        <div class="sidebar-panel" id="users-panel">
            <div class="panel-header">Active Collaborators</div>
            <div class="panel-content" id="collaborators-list">
                <div class="no-data">Loading...</div>
            </div>
        </div>

        <div class="sidebar-panel">
            <div class="panel-header">Recent Changes</div>
            <div class="panel-content" id="recent-changes">
                <div class="no-data">No changes yet</div>
            </div>
        </div>

    </div>

</div>

<!-- History Modal -->
<div id="history-modal" class="modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Version History</h3>
            <button class="modal-close" onclick="closeHistory()">&times;</button>
        </div>
        <div class="modal-body" id="history-list">
            <div class="no-data">Loading history...</div>
        </div>
    </div>
</div>

<!-- Documents Modal -->
<div id="documents-modal" class="modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>My Documents</h3>
            <button class="modal-close" onclick="closeDocuments()">&times;</button>
        </div>
        <div class="modal-body" id="documents-list">
            <div class="no-data">Loading documents...</div>
        </div>
        <div style="padding: 20px; border-top: 1px solid #e0e0e0; background: #f9f9f9;">
            <div style="display: flex; gap: 10px; margin-bottom: 10px;">
                <input type="text" id="new-doc-title" placeholder="Enter document title..." style="flex: 1; padding: 10px; border: 1px solid #ddd; border-radius: 4px;">
                <button onclick="createNewDocument()" style="padding: 10px 20px; background: #2196f3; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                    ➕ Create
                </button>
            </div>
        </div>
    </div>
</div>

<script>
    const documentId = "{{ $document->id ?? 1 }}";

    // Close modals ketika click outside
    const historyModal = document.getElementById('history-modal');
    const documentsModal = document.getElementById('documents-modal');
    
    window.addEventListener('click', (event) => {
        if (event.target === historyModal) {
            closeHistory();
        }
        if (event.target === documentsModal) {
            closeDocuments();
        }
    });

    // Close modals dengan ESC key
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closeHistory();
            closeDocuments();
        }
    });

    // Allow enter key to create document
    document.addEventListener('keypress', (event) => {
        if (event.key === 'Enter' && event.target.id === 'new-doc-title') {
            createNewDocument();
        }
    });
</script>

</body>
</html>