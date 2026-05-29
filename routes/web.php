<?php

use Illuminate\Support\Facades\Route;

use App\Http\Controllers\DocumentController;
use App\Http\Controllers\CollaboratorController;

Route::get('/', [
    DocumentController::class,
    'index'
]);

Route::post('/documents/create', [
    DocumentController::class,
    'create'
]);

Route::get('/documents/list', [
    DocumentController::class,
    'list'
]);

Route::post(
    '/documents/{document}/update',
    [
        DocumentController::class,
        'update'
    ]
);

Route::get(
    '/documents/{document}/revisions',
    [
        DocumentController::class,
        'revisions'
    ]
);

Route::get(
    '/documents/{document}/revisions/{revision}',
    [
        DocumentController::class,
        'getRevision'
    ]
);

// Collaborator routes
Route::post('/collaborators/get-or-create', [
    CollaboratorController::class,
    'getOrCreate'
]);

Route::get('/collaborators/active', [
    CollaboratorController::class,
    'getActive'
]);

Route::get('/collaborators/{name}', [
    CollaboratorController::class,
    'getByName'
]);

Route::put('/collaborators/{collaborator}/activity', [
    CollaboratorController::class,
    'updateActivity'
]);

Route::get('/collaborators', [
    CollaboratorController::class,
    'getAll'
]);