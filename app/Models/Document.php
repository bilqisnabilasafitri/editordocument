<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\DocumentRevision;

class Document extends Model
{
     protected $fillable = [
        'title',
        'content',
        'last_editor'
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function revisions()
    {
        return $this->hasMany(
            DocumentRevision::class
        );
    }

    public function getRevisionCountAttribute()
    {
        return $this->revisions()->count();
    }

    public function getLastModifiedAttribute()
    {
        $lastRevision = $this->revisions()
            ->latest()
            ->first();
        
        return $lastRevision?->created_at ?? $this->updated_at;
    }
}
