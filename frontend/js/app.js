
const notesList = document.getElementById('notes-list');
const noteForm = document.getElementById('note-form');
const noteInput = document.getElementById('note-content');

// Retrieve notes
async function loadNotes() {
    const response = await fetch('/api/notes');

    if (!response.ok) {
        throw new Error('Could not load notes');
    }

    const notes = await response.json();

    notesList.replaceChildren();

    notes.forEach(note => {
        const li = document.createElement('li');

        const content = document.createElement('span');
        content.textContent = note.content;

        const button = document.createElement('button');
        button.textContent = 'Delete';

        button.addEventListener('click', async () => {
            const response = await fetch(
                `/api/notes/${note.id}`,
                { method: 'DELETE' }
            );

            if (response.ok) {
                loadNotes();
            }
        });

        li.append(content, button);
        notesList.appendChild(li);
    });
}

// Create a note
noteForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const content = noteInput.value.trim();

    if (!content) return;

    const response = await fetch('/api/notes', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ content })
    });

    if (response.ok) {
        noteInput.value = '';
        loadNotes();
    }
});

// Initial load
loadNotes().catch(console.error);
