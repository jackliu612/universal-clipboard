const express = require('express');
const path = require('path');
const db = require('./database');

if (process.env.NODE_ENV !== 'production') {
    require('dotenv').config({
        path: path.join(__dirname, '../.env')
    });
}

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

app.post("/api/upload",
    express.raw({
        type: ["image/*", "application/json"],
        limit: "10mb"
    }),
    (req, res) => {
        const id = req.headers["x-clipboard-id"];
        const contentType = req.headers["content-type"];

        if (!id) {
            return res.status(400).json({
                error: "Missing clipboard ID"
            });
        }

        let result;

        if (contentType === "application/json") {

            const { text } = req.body;

            if (typeof text !== "string") {
                return res.status(400).json({
                    error: "Invalid text"
                });
            }

            result = db.prepare(`
                INSERT INTO clipboard
                    (id, content_type, content_text, content_blob, mime_type)
                VALUES (?, 'text', ?, NULL, NULL)
                ON CONFLICT(id) DO UPDATE SET
                    content_type = 'text',
                    content_text = excluded.content_text,
                    content_blob = NULL,
                    mime_type = NULL,
                    created_at = CURRENT_TIMESTAMP
            `).run(id, text);

        } else if (contentType?.startsWith("image/")) {

            result = db.prepare(`
                INSERT INTO clipboard
                    (id, content_type, content_text, content_blob, mime_type)
                VALUES (?, 'image', NULL, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    content_type = 'image',
                    content_text = NULL,
                    content_blob = excluded.content_blob,
                    mime_type = excluded.mime_type,
                    created_at = CURRENT_TIMESTAMP
            `).run(id, req.body, contentType);

        } else {
            return res.status(415).json({
                error: "Unsupported content type"
            });
        }

        res.json({
            success: true,
            id
        });
    }
);

app.post("/api/retrieve", (req, res) => {
    const id = req.headers["x-clipboard-id"];

    if (!id || typeof id !== "string") {
        return res.status(400).json({
            error: "Missing clipboard ID"
        });
    }

    const result = db.prepare(`
        SELECT content_type, content_text, content_blob, mime_type
        FROM clipboard
        WHERE id = ?
    `).get(id);

    if (!result) {
        return res.status(404).json({
            error: "Clipboard not found"
        });
    }

    // Prevent browsers and intermediaries from caching clipboard data.
    res.set("Cache-Control", "no-store");

    if (result.content_type === "text") {
        return res.json({
            type: "text",
            content: result.content_text
        });
    }

    if (result.content_type === "image") {
        res.set("Content-Type", result.mime_type || "application/octet-stream");

        return res.send(result.content_blob);
    }

    return res.status(500).json({
        error: "Unsupported clipboard data"
    });
});

// // GET notes
// app.get('/api/notes', (req, res) => {
//     const notes = db.prepare(
//         'SELECT * FROM notes ORDER BY id DESC'
//     ).all();

//     res.json(notes);
// });

// // POST note
// app.post('/api/notes', (req, res) => {
//     const { content } = req.body;

//     if (typeof content !== 'string' || !content.trim()) {
//         return res.status(400).json({
//             error: 'Content required'
//         });
//     }

//     if (content.length > 1000) {
//         return res.status(400).json({
//             error: 'Content too long'
//         });
//     }

//     const result = db.prepare(
//         'INSERT INTO notes (content) VALUES (?)'
//     ).run(content.trim());

//     res.status(201).json({
//         id: result.lastInsertRowid,
//         content: content.trim()
//     });
// });

// // DELETE note
// app.delete('/api/notes/:id', (req, res) => {
//     const id = Number(req.params.id);

//     if (!Number.isSafeInteger(id) || id <= 0) {
//         return res.status(400).json({
//             error: 'Invalid ID'
//         });
//     }

//     const result = db.prepare(
//         'DELETE FROM notes WHERE id = ?'
//     ).run(id);

//     if (!result.changes) {
//         return res.status(404).json({
//             error: 'Note not found'
//         });
//     }

//     res.json({ success: true });
// });

// Only listen on localhost
app.listen(PORT, '127.0.0.1', () => {
    console.log(`Server running on port ${PORT}`);
});