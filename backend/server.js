const express = require('express');
const path = require('path');
const db = require('./database');

require('dotenv').config({
    path: path.join(__dirname, '../.env')
});

const app = express();

const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'PROD';

app.use(express.json());

// In development, Express serves the frontend.
// In production, Nginx serves it instead.
if (!isProduction) {
    app.use(express.static(
        path.join(__dirname, '../frontend')
    ));
}

// GET notes
app.get('/api/notes', (req, res) => {
    const notes = db.prepare(
        'SELECT * FROM notes ORDER BY id DESC'
    ).all();

    res.json(notes);
});

// POST note
app.post('/api/notes', (req, res) => {
    const { content } = req.body;

    if (typeof content !== 'string' || !content.trim()) {
        return res.status(400).json({
            error: 'Content required'
        });
    }

    if (content.length > 1000) {
        return res.status(400).json({
            error: 'Content too long'
        });
    }

    const result = db.prepare(
        'INSERT INTO notes (content) VALUES (?)'
    ).run(content.trim());

    res.status(201).json({
        id: result.lastInsertRowid,
        content: content.trim()
    });
});

// DELETE note
app.delete('/api/notes/:id', (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            error: 'Invalid ID'
        });
    }

    const result = db.prepare(
        'DELETE FROM notes WHERE id = ?'
    ).run(id);

    if (!result.changes) {
        return res.status(404).json({
            error: 'Note not found'
        });
    }

    res.json({ success: true });
});

// Only listen on localhost
app.listen(PORT, '127.0.0.1', () => {
    console.log(`Server running on port ${PORT}`);
});