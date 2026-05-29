<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;

use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;

use Illuminate\Foundation\Events\Dispatchable;

use Illuminate\Queue\SerializesModels;

class DocumentUpdated
implements ShouldBroadcastNow
{
    use Dispatchable, SerializesModels;

    public $content;

    public $editor;

    public $revisionId;

    public function __construct(
        $content,
        $editor,
        $revisionId = null
    ) {
        $this->content = $content;

        $this->editor = $editor;

        $this->revisionId = $revisionId;
    }

    public function broadcastOn()
    {
        return new Channel(
            'document-channel'
        );
    }

    public function broadcastAs()
    {
        return 'document.updated';
    }
}