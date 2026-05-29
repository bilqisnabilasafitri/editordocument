<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

use App\Models\Document;
use App\Models\DocumentRevision;

class DocumentController extends Controller
{
    public function index()
    {
        $documentId = request('document_id');
        
        if ($documentId) {
            $document = Document::find($documentId);
            if (!$document) {
                return redirect('/')->with('error', 'Document not found');
            }
        } else {
            $document = Document::first();
            if (!$document) {
                $document = Document::create([
                    'title' => 'Untitled Document',
                    'content' => '<p></p>',
                    'last_editor' => 'System'
                ]);
            }
        }

        $allDocuments = Document::orderBy('updated_at', 'desc')
            ->take(10)
            ->get();

        return view(
            'editor',
            compact('document', 'allDocuments')
        );
    }

    public function create(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255'
        ]);

        $document = Document::create([
            'title' => $validated['title'],
            'content' => '<p></p>',
            'last_editor' => 'System'
        ]);

        return response()->json([
            'message' => 'Document created successfully',
            'document_id' => $document->id,
            'title' => $document->title
        ]);
    }

    public function list()
    {
        $documents = Document::orderBy('updated_at', 'desc')
            ->get()
            ->map(function ($doc) {
                return [
                    'id' => $doc->id,
                    'title' => $doc->title,
                    'last_editor' => $doc->last_editor,
                    'updated_at' => $doc->updated_at->format('Y-m-d H:i:s'),
                    'revision_count' => $doc->revisions()->count()
                ];
            });

        return response()->json($documents);
    }

    public function update(
        Request $request,
        Document $document
    ) {
        $validated = $request->validate([
            'content' => 'required|string',
            'editor_name' => 'required|string|max:255'
        ]);

        // Update document
        $document->update([
            'content' => $validated['content'],
            'last_editor' => $validated['editor_name']
        ]);

        // Create revision entry
        $revision = DocumentRevision::create([
            'document_id' => $document->id,
            'editor_name' => $validated['editor_name'],
            'content' => $validated['content'],
            'change_summary' => $this->generateChangeSummary($validated['content']),
            'character_count' => strlen(strip_tags($validated['content']))
        ]);

        return response()->json([
            'message' => 'Document updated successfully',
            'revision_id' => $revision->id,
            'timestamp' => $revision->created_at
        ]);
    }

    public function revisions(
        Document $document
    ) {
        $revisions = $document->revisions()
            ->latest()
            ->limit(50)
            ->get()
            ->map(function ($revision) {
                return [
                    'id' => $revision->id,
                    'editor_name' => $revision->editor_name,
                    'content' => $revision->content,
                    'change_summary' => $revision->change_summary,
                    'character_count' => $revision->character_count,
                    'created_at' => $revision->created_at,
                    'timestamp' => $revision->created_at->format('Y-m-d H:i:s')
                ];
            });

        return response()->json($revisions);
    }

    public function getRevision(
        Document $document,
        DocumentRevision $revision
    ) {
        if ($revision->document_id !== $document->id) {
            return response()->json([
                'error' => 'Revision not found'
            ], 404);
        }

        return response()->json($revision);
    }

    private function generateChangeSummary($content) {
        $plainText = strip_tags($content);
        $length = strlen($plainText);
        
        if ($length === 0) {
            return 'Cleared content';
        } elseif ($length < 100) {
            return 'Brief edit';
        } elseif ($length < 500) {
            return 'Moderate edit';
        } else {
            return 'Major edit';
        }
    }
}