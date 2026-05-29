import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap'

import * as Y from 'yjs'

import { HocuspocusProvider } from '@hocuspocus/provider'

import { Editor } from '@tiptap/core'

import StarterKit from '@tiptap/starter-kit'

import Collaboration from '@tiptap/extension-collaboration'

import CollaborationCursor from '@tiptap/extension-collaboration-cursor'

const documentId = window.documentId || 1

// Store untuk menyimpan state aplikasi
window.collaborators = {}
window.currentUser = null
window.editor = null
window.provider = null
window.cursorUpdateInterval = null

// Warna-warna untuk avatar
const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
    '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2'
]

function getRandomColor(seed) {
    return colors[seed.charCodeAt(0) % colors.length]
}

// Dapatkan atau buat collaborator di database
async function getOrCreateCollaborator(name) {
    try {
        const response = await fetch('/collaborators/get-or-create', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || ''
            },
            body: JSON.stringify({ name })
        })

        if (!response.ok) {
            throw new Error('Failed to get or create collaborator')
        }

        const data = await response.json()
        return data
    } catch (error) {
        console.error('Error getting collaborator:', error)
        return {
            name: name,
            color: getRandomColor(name)
        }
    }
}

// Ambil username dari localStorage atau prompt
async function getUserName() {
    let username = localStorage.getItem('editorUserName')

    if (!username) {
        username = prompt('Masukkan nama anda') || `User${Math.floor(Math.random() * 1000)}`
        localStorage.setItem('editorUserName', username)
    }

    return username
}

// Update user activity di database
async function updateUserActivity(collaborator) {
    try {
        await fetch(`/collaborators/${collaborator.id}/activity`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || ''
            }
        })
    } catch (error) {
        console.error('Error updating activity:', error)
    }
}

function ensureCursorOverlay() {
    const editorElement = document.getElementById('editor')
    if (!editorElement) return null
    let overlay = document.getElementById('cursor-overlay')
    if (!overlay) {
        overlay = document.createElement('div')
        overlay.id = 'cursor-overlay'
        overlay.style.position = 'absolute'
        overlay.style.top = '0'
        overlay.style.left = '0'
        overlay.style.width = '100%'
        overlay.style.height = '100%'
        overlay.style.pointerEvents = 'none'
        overlay.style.zIndex = '9999'
        editorElement.appendChild(overlay)
    }
    return overlay
}

let renderScheduled = false
function renderRemoteCursors() {
    if (renderScheduled) return
    renderScheduled = true
    window.requestAnimationFrame(() => {
        renderScheduled = false
        try {
            if (!window.provider || !window.provider.awareness || !window.editor) return
            const states = window.provider.awareness.getStates()
            const overlay = ensureCursorOverlay()
            if (!overlay) return

            const editorRect = window.editor.view.dom.getBoundingClientRect()

            const seen = new Set()

            states.forEach((state, clientID) => {
                if (!state || !state.cursor) return
                if (clientID === window.provider.awareness.clientID) return

                const pos = (typeof state.cursor.head === 'number') ? state.cursor.head : state.cursor.anchor
                if (typeof pos !== 'number') return

                let coords
                try {
                    coords = window.editor.view.coordsAtPos(pos)
                } catch (e) {
                    return
                }

                const x = coords.left - editorRect.left + (window.editor.view.dom.scrollLeft || 0)
                const y = coords.top - editorRect.top + (window.editor.view.dom.scrollTop || 0)

                const key = `cursor-client-${clientID}`
                let cursorEl = document.getElementById(key)
                if (!cursorEl) {
                    cursorEl = document.createElement('div')
                    cursorEl.id = key
                    cursorEl.className = 'remote-cursor'
                    cursorEl.style.position = 'absolute'
                    cursorEl.style.transition = 'top 0.12s linear, left 0.12s linear'
                    cursorEl.style.pointerEvents = 'none'
                    cursorEl.style.zIndex = '10000'

                    const label = document.createElement('div')
                    label.className = 'remote-cursor-label'
                    label.style.position = 'absolute'
                    label.style.top = '-20px'
                    label.style.left = '6px'
                    label.style.padding = '2px 6px'
                    label.style.borderRadius = '6px'
                    label.style.color = 'white'
                    label.style.fontSize = '12px'
                    label.style.whiteSpace = 'nowrap'
                    label.style.boxShadow = '0 6px 14px rgba(0,0,0,0.18)'
                    cursorEl.appendChild(label)

                    overlay.appendChild(cursorEl)
                }

                const label = cursorEl.querySelector('.remote-cursor-label')
                if (label) {
                    label.textContent = state.user?.name || 'Guest'
                    label.style.background = state.user?.color || '#666'
                }

                cursorEl.style.left = `${Math.round(x)}px`
                cursorEl.style.top = `${Math.round(y)}px`
                cursorEl.style.height = Math.max(18, coords.bottom - coords.top) + 'px'
                cursorEl.style.borderLeft = `2px solid ${state.user?.color || '#ff4081'}`

                seen.add(key)
            })

            Array.from(overlay.children).forEach(child => {
                if (child.id && !seen.has(child.id)) {
                    overlay.removeChild(child)
                }
            })
        } catch (err) {
            console.error('renderRemoteCursors error', err)
        }
    })
}

function initializeEditor() {
    const editorElement = document.getElementById('editor')

    if (!editorElement) {
        console.log('editor tidak ditemukan')
        return
    }

    const ydoc = new Y.Doc()

    try {
        window.provider = new HocuspocusProvider({
            url: 'ws://127.0.0.1:1234',
            name: `document-room-${documentId || 'default'}`,
            document: ydoc,

            onConnect: () => {
                console.log('Connected to Hocuspocus server')
                updateCollaboratorsList()
                
                if (window.cursorUpdateInterval) {
                    clearInterval(window.cursorUpdateInterval)
                }
                window.cursorUpdateInterval = setInterval(() => {
                    if (window.currentUser && window.currentUser.id) {
                        updateUserActivity(window.currentUser)
                    }
                    updateCollaboratorsList()
                }, 30000)
            },

            onDisconnect: () => {
                console.log('Disconnected from server')
            },

            onAwareness: (awareness) => {
                awareness.on('change', (changes) => {
                    console.log('Awareness changed:', changes)
                    updateCollaboratorsList()
                })
            }
        })
    } catch (error) {
        console.error('Hocuspocus provider failed:', error)
        const editorElement = document.getElementById('editor')
        if (editorElement) {
            editorElement.innerHTML = '<div style="padding: 24px; color: #333; background: #fff3cd; border-radius: 12px; border: 1px solid #ffeeba;">Collaborative server tidak tersedia. Silakan periksa koneksi WebSocket atau jalankan server kolaborasi.</div>'
        }
        return
    }

    // Ambil username dari storage atau prompt
    getUserName().then(async (username) => {
        // Dapatkan atau buat collaborator di database
        const collaborator = await getOrCreateCollaborator(username)
        
        window.currentUser = {
            id: collaborator.id,
            name: username,
            color: collaborator.color || getRandomColor(username),
            clientID: window.provider.awareness.clientID
        }

        // Update user info display
        updateUserInfoDisplay()

        // Set user awareness untuk cursor tracking
        window.provider.awareness.setLocalStateField('user', {
            name: window.currentUser.name,
            color: window.currentUser.color
        })

        // Debounced awareness update from local selection (avoid spamming)
        let selectionUpdateTimer = null
        const updateAwarenessCursor = (cursor) => {
            try {
                window.provider.awareness.setLocalStateField('cursor', Object.assign({}, cursor, { ts: Date.now() }))
            } catch (e) {
                console.warn('Failed to set local cursor awareness', e)
            }
        }

        // ensure we respond to awareness changes by rendering remote cursors
        try {
            window.provider.awareness.on('change', () => {
                renderRemoteCursors()
            })
        } catch (e) {
            console.warn('Could not attach awareness change handler:', e)
        }

        // Wrap onSelectionUpdate to throttle awareness set
        const originalOnSelectionUpdate = window.editor?.onSelectionUpdate
        // our earlier onSelectionUpdate calls provider.awareness directly; replace with throttled version
        const selectionHandler = () => {
            try {
                const sel = window.editor.state.selection
                const cursor = {
                    anchor: sel.anchor,
                    head: sel.head,
                    name: window.currentUser?.name || null,
                    color: window.currentUser?.color || null,
                    clientID: window.provider.awareness.clientID
                }

                if (selectionUpdateTimer) clearTimeout(selectionUpdateTimer)
                selectionUpdateTimer = setTimeout(() => updateAwarenessCursor(cursor), 120)
            } catch (e) {
                console.warn('selectionHandler error', e)
            }
        }

        // attach local editor events for selection change and cursor movement
        try {
            if (window.editor && window.editor.view) {
                window.editor.view.dom.addEventListener('keyup', selectionHandler)
                window.editor.view.dom.addEventListener('mouseup', selectionHandler)
                window.editor.view.dom.addEventListener('mousemove', () => {
                    // optional: small throttle via rAF
                    renderRemoteCursors()
                })
            }
        } catch (e) {
            console.warn('Could not attach editor DOM event listeners:', e)
        }

        // Initialize editor dengan extensions
        initializeEditorWithExtensions(ydoc)

        // Update activity saat page load
        updateUserActivity(window.currentUser)

        // Polling untuk collaborators
        setInterval(updateCollaboratorsList, 5000)

        // Polling untuk history
        loadHistory()
        setInterval(loadHistory, 15000)
    })
}

function initializeEditorWithExtensions(ydoc) {
    const editorElement = document.getElementById('editor')

    // Ensure overlay for remote cursors
    function ensureCursorOverlay() {
        let overlay = document.getElementById('cursor-overlay')
        if (!overlay && editorElement) {
            overlay = document.createElement('div')
            overlay.id = 'cursor-overlay'
            overlay.style.position = 'absolute'
            overlay.style.top = '0'
            overlay.style.left = '0'
            overlay.style.width = '100%'
            overlay.style.height = '100%'
            overlay.style.pointerEvents = 'none'
            overlay.style.zIndex = '9999'
            editorElement.appendChild(overlay)
        }
        return overlay
    }

    // Throttled renderer using requestAnimationFrame and keyed elements per client
    let renderScheduled = false
    function renderRemoteCursors() {
        if (renderScheduled) return
        renderScheduled = true
        window.requestAnimationFrame(() => {
            renderScheduled = false
            try {
                if (!window.provider || !window.provider.awareness || !window.editor) return
                const states = window.provider.awareness.getStates()
                const overlay = ensureCursorOverlay()
                if (!overlay) return

                const editorRect = window.editor.view.dom.getBoundingClientRect()

                // Keep track of seen clientIDs to remove stale elements
                const seen = new Set()

                states.forEach((state, clientID) => {
                    if (!state || !state.cursor) return
                    if (clientID === window.provider.awareness.clientID) return

                    const pos = (typeof state.cursor.head === 'number') ? state.cursor.head : state.cursor.anchor
                    if (typeof pos !== 'number') return

                    let coords
                    try {
                        coords = window.editor.view.coordsAtPos(pos)
                    } catch (e) {
                        return
                    }

                    const x = coords.left - editorRect.left + (window.editor.view.dom.scrollLeft || 0)
                    const y = coords.top - editorRect.top + (window.editor.view.dom.scrollTop || 0)

                    const key = `cursor-client-${clientID}`
                    let cursorEl = document.getElementById(key)
                    if (!cursorEl) {
                        cursorEl = document.createElement('div')
                        cursorEl.id = key
                        cursorEl.className = 'remote-cursor'
                        cursorEl.style.position = 'absolute'
                        cursorEl.style.transition = 'top 0.12s linear, left 0.12s linear'
                        cursorEl.style.pointerEvents = 'none'
                        cursorEl.style.zIndex = '10000'

                        const label = document.createElement('div')
                        label.className = 'remote-cursor-label'
                        label.style.position = 'absolute'
                        label.style.top = '-20px'
                        label.style.left = '6px'
                        label.style.padding = '2px 6px'
                        label.style.borderRadius = '6px'
                        label.style.color = 'white'
                        label.style.fontSize = '12px'
                        label.style.whiteSpace = 'nowrap'
                        label.style.boxShadow = '0 6px 14px rgba(0,0,0,0.18)'
                        cursorEl.appendChild(label)

                        overlay.appendChild(cursorEl)
                    }

                    const label = cursorEl.querySelector('.remote-cursor-label')
                    if (label) {
                        label.textContent = state.user?.name || 'Guest'
                        label.style.background = state.user?.color || '#666'
                    }

                    cursorEl.style.left = `${Math.round(x)}px`
                    cursorEl.style.top = `${Math.round(y)}px`
                    cursorEl.style.height = Math.max(18, coords.bottom - coords.top) + 'px'
                    cursorEl.style.borderLeft = `2px solid ${state.user?.color || '#ff4081'}`

                    seen.add(key)
                })

                // remove stale cursor elements
                Array.from(overlay.children).forEach(child => {
                    if (child.id && !seen.has(child.id)) {
                        overlay.removeChild(child)
                    }
                })
            } catch (err) {
                console.error('renderRemoteCursors error', err)
            }
        })
    }

    window.editor = new Editor({
        element: editorElement,

        extensions: [
            StarterKit.configure({
                history: false,
            }),

            Collaboration.configure({
                document: ydoc,
            }),

            CollaborationCursor.configure({
                provider: window.provider,

                user: {
                    name: window.currentUser.name,
                    color: window.currentUser.color,
                },
            }),
        ],

        content: '<p>Mulai mengetik...</p>',

        onUpdate: ({ editor }) => {
            // Kirim update ke server setiap kali ada perubahan
            const content = editor.getHTML()
            saveToDatabase(content, window.currentUser.name)
            updateRecentChanges()
        },

        onSelectionUpdate: ({ editor }) => {
            try {
                const sel = editor.state.selection
                if (window.provider?.awareness) {
                    window.provider.awareness.setLocalStateField('cursor', {
                        anchor: sel.anchor,
                        head: sel.head,
                        name: window.currentUser?.name || null,
                        color: window.currentUser?.color || null,
                        clientID: window.provider.awareness.clientID
                    })
                }
            } catch (e) {
                console.error('Error updating selection awareness:', e)
            }
        }
    })

    console.log('Editor berhasil dibuat dengan cursor tracking')
}

function updateCollaboratorsList() {
    const states = window.provider?.awareness?.getStates() || new Map()
    const collaboratorsList = document.getElementById('collaborators-list')
    
    if (!collaboratorsList) return

    let html = ''
    
    states.forEach((state, clientID) => {
        if (state.user) {
            const isCurrentUser = clientID === window.provider.awareness.clientID
            const user = state.user
            const avatar = user.name.substring(0, 2).toUpperCase()
            
            html += `
                <div class="collaborator-item" ${isCurrentUser ? 'style="background: #e8f5e9;"' : ''}>
                    <div class="collaborator-avatar" style="background-color: ${user.color}">
                        ${avatar}
                    </div>
                    <div class="collaborator-info">
                        <div class="collaborator-name">
                            ${user.name} ${isCurrentUser ? '(You)' : ''}
                        </div>
                        <div class="collaborator-status">
                            <span class="status-badge"></span>
                            Editing now
                        </div>
                    </div>
                </div>
            `
        }
    })

    if (html === '') {
        html = '<div class="no-data">No active collaborators</div>'
    }

    collaboratorsList.innerHTML = html
}

function saveToDatabase(content, editorName) {
    fetch(`/documents/${documentId}/update`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || ''
        },
        body: JSON.stringify({
            content: content,
            editor_name: editorName
        })
    }).then(res => res.json())
      .then(data => {
          console.log('Document saved:', data)
          loadHistory()
      })
      .catch(err => console.error('Error saving:', err))
}

function loadHistory() {
    const url = `/documents/${documentId}/revisions`
    console.log('Loading history from:', url)
    
    fetch(url)
        .then(res => {
            if (!res.ok) {
                throw new Error(`HTTP error! status: ${res.status}`)
            }
            return res.json()
        })
        .then(revisions => {
            console.log('History loaded:', revisions)
            updateRecentChanges(revisions)
        })
        .catch(err => {
            console.error('Error loading history:', err)
            const recentChangesDiv = document.getElementById('recent-changes')
            if (recentChangesDiv) {
                recentChangesDiv.innerHTML = '<div class="no-data">Error loading history</div>'
            }
        })
}

function updateRecentChanges(revisions) {
    const recentChangesDiv = document.getElementById('recent-changes')
    if (!recentChangesDiv) return

    if (!revisions || revisions.length === 0) {
        recentChangesDiv.innerHTML = '<div class="no-data">No changes yet</div>'
        return
    }

    let html = ''
    revisions.slice(0, 5).forEach(revision => {
        const time = new Date(revision.created_at).toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit'
        })
        const preview = revision.content.replace(/<[^>]*>/g, '').substring(0, 50)

        html += `
            <div class="revision-item" onclick="restoreRevision(${revision.id}, '${revision.content.replace(/'/g, "\\'")}')">
                <div class="revision-time">${time}</div>
                <div class="revision-author">by ${revision.editor_name}</div>
                <div class="revision-preview">${preview}...</div>
            </div>
        `
    })

    recentChangesDiv.innerHTML = html
}

function showHistory() {
    const modal = document.getElementById('history-modal')
    modal.classList.add('show')
    
    const historyList = document.getElementById('history-list')
    historyList.innerHTML = '<div class="no-data">Loading history...</div>'

    console.log('Fetching history for document:', documentId)
    
    fetch(`/documents/${documentId}/revisions`)
        .then(res => {
            console.log('Response status:', res.status)
            if (!res.ok) {
                throw new Error(`HTTP error! status: ${res.status}`)
            }
            return res.json()
        })
        .then(revisions => {
            console.log('Revisions received:', revisions)
            
            if (!revisions || revisions.length === 0) {
                historyList.innerHTML = '<div class="no-data">No revision history yet. Start editing to create history!</div>'
                return
            }

            let html = ''
            revisions.forEach((revision, index) => {
                const date = new Date(revision.created_at).toLocaleString('id-ID')
                const preview = revision.content.replace(/<[^>]*>/g, '').substring(0, 150).replace(/'/g, "&apos;")

                html += `
                    <div class="revision-detail">
                        <div class="revision-meta">
                            <div>
                                <strong>Revision ${revisions.length - index}</strong><br>
                                <small>${date}</small><br>
                                <small>Editor: ${revision.editor_name}</small>
                            </div>
                        </div>
                        <div class="revision-content">${preview}...</div>
                        <button class="btn-restore" onclick="restoreRevision(${revision.id}, \`${revision.content.replace(/`/g, '\\`')}\`)">
                            Restore this version
                        </button>
                    </div>
                `
            })

            historyList.innerHTML = html
        })
        .catch(err => {
            console.error('Error loading history:', err)
            historyList.innerHTML = `<div class="no-data">Error loading history: ${err.message}</div>`
        })
}

function closeHistory() {
    const modal = document.getElementById('history-modal')
    modal.classList.remove('show')
}

function restoreRevision(revisionId, content) {
    if (confirm('Are you sure you want to restore this version?')) {
        if (window.editor) {
            // Parse dan set content
            window.editor.commands.setContent(content)
            
            // Simpan restoration ke database
            saveToDatabase(content, window.currentUser.name)
            
            alert('Version restored successfully')
            closeHistory()
        }
    }
}

function toggleUsers() {
    const panel = document.getElementById('users-panel')
    panel.style.display = panel.style.display === 'none' ? 'flex' : 'none'
}

// Clear user data dan switch user
window.clearUserData = function() {
    if (confirm('Are you sure you want to switch user?')) {
        localStorage.removeItem('editorUserName')
        location.reload()
    }
}

// Show documents list
window.showDocuments = function() {
    const modal = document.getElementById('documents-modal')
    modal.classList.add('show')
    
    const documentsList = document.getElementById('documents-list')
    documentsList.innerHTML = '<div class="no-data">Loading documents...</div>'

    fetch('/documents/list')
        .then(res => res.json())
        .then(documents => {
            if (!documents || documents.length === 0) {
                documentsList.innerHTML = '<div class="no-data">No documents yet</div>'
                return
            }

            let html = ''
            documents.forEach(doc => {
                html += `
                    <div class="document-item" onclick="switchDocument(${doc.id})">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                            <strong style="color: #333; font-size: 15px;">${doc.title}</strong>
                            <span style="font-size: 12px; color: #999;">${doc.revision_count} revisions</span>
                        </div>
                        <div style="font-size: 12px; color: #666; margin-bottom: 8px;">
                            Last edited: ${doc.updated_at}
                            ${doc.last_editor ? ` by <strong>${doc.last_editor}</strong>` : ''}
                        </div>
                    </div>
                `
            })

            documentsList.innerHTML = html
        })
        .catch(err => {
            console.error('Error loading documents:', err)
            documentsList.innerHTML = '<div class="no-data">Error loading documents</div>'
        })
}

// Close documents modal
window.closeDocuments = function() {
    const modal = document.getElementById('documents-modal')
    modal.classList.remove('show')
}

// Create new document
window.createNewDocument = function() {
    const titleInput = document.getElementById('new-doc-title')
    const title = titleInput.value.trim()

    if (!title) {
        alert('Please enter a document title')
        return
    }

    fetch('/documents/create', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || ''
        },
        body: JSON.stringify({ title })
    })
    .then(res => res.json())
    .then(data => {
        console.log('Document created:', data)
        titleInput.value = ''
        switchDocument(data.document_id)
    })
    .catch(err => {
        console.error('Error creating document:', err)
        alert('Error creating document')
    })
}

// Switch to different document
window.switchDocument = function(docId) {
    if (docId === documentId) {
        closeDocuments()
        return
    }
    
    window.location.href = `/?document_id=${docId}`
}

// Update user info display
function updateUserInfoDisplay() {
    const userInfoElement = document.getElementById('current-user')
    if (userInfoElement && window.currentUser) {
        userInfoElement.textContent = `👤 ${window.currentUser.name}`
    }
}

// Initialize when page loads
window.addEventListener('load', () => {
    console.log('Page loaded, documentId:', documentId)
    initializeEditor()
})