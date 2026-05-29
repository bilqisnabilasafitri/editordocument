<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Collaborator extends Model
{
    protected $fillable = [
        'name',
        'color',
        'documents_edited',
        'last_active'
    ];

    protected $casts = [
        'last_active' => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function revisions()
    {
        return $this->hasMany(DocumentRevision::class, 'editor_name', 'name');
    }

    public function updateActivity()
    {
        $this->update([
            'last_active' => now(),
            'documents_edited' => $this->documents_edited + 1
        ]);
    }
}
