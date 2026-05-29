<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Collaborator;

class CollaboratorController extends Controller
{
    // Get or create collaborator by name
    public function getOrCreate(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255'
        ]);

        $name = $validated['name'];
        
        // Cari collaborator yang sudah ada
        $collaborator = Collaborator::where('name', $name)->first();

        if (!$collaborator) {
            // Buat collaborator baru dengan warna random
            $colors = [
                '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
                '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2'
            ];
            
            $color = $colors[array_rand($colors)];

            $collaborator = Collaborator::create([
                'name' => $name,
                'color' => $color,
                'last_active' => now()
            ]);
        } else {
            // Update last_active time
            $collaborator->update([
                'last_active' => now()
            ]);
        }

        return response()->json([
            'id' => $collaborator->id,
            'name' => $collaborator->name,
            'color' => $collaborator->color,
            'documents_edited' => $collaborator->documents_edited,
            'last_active' => $collaborator->last_active
        ]);
    }

    // Get all active collaborators
    public function getActive()
    {
        // Collaborators yang aktif dalam 5 menit terakhir
        $fiveMinutesAgo = now()->subMinutes(5);
        
        $collaborators = Collaborator::where('last_active', '>=', $fiveMinutesAgo)
            ->orderBy('last_active', 'desc')
            ->get();

        return response()->json($collaborators);
    }

    // Update collaborator activity
    public function updateActivity(Request $request, Collaborator $collaborator)
    {
        $collaborator->update([
            'last_active' => now(),
            'documents_edited' => $collaborator->documents_edited + 1
        ]);

        return response()->json([
            'message' => 'Activity updated',
            'last_active' => $collaborator->last_active
        ]);
    }

    // Get collaborator by name
    public function getByName($name)
    {
        $collaborator = Collaborator::where('name', $name)->first();

        if (!$collaborator) {
            return response()->json([
                'error' => 'Collaborator not found'
            ], 404);
        }

        return response()->json($collaborator);
    }

    // Get all collaborators
    public function getAll()
    {
        $collaborators = Collaborator::orderBy('created_at', 'desc')
            ->get();

        return response()->json($collaborators);
    }
}
