const STORAGE_KEY = "text-notes-v1";

const $ = (id) => document.getElementById(id);

const noteList = $("note-list");
const emptyList = $("empty-list");
const welcome = $("welcome");
const editor = $("editor");
const noteTitle = $("note-title");
const noteBody = $("note-body");
const savedIndicator = $("saved-indicator");
const newNoteBtn = $("new-note");
const deleteNoteBtn = $("delete-note");

let notes = [];
let activeId = null;
let saveTimer = null;

function loadNotes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    notes = raw ? JSON.parse(raw) : [];
  } catch {
    notes = [];
  }
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

function displayTitle(note) {
  const t = note.title?.trim();
  if (t) return t;
  const firstLine = note.body?.split("\n")[0]?.trim();
  return firstLine || "Untitled";
}

function displayPreview(note) {
  const body = note.body?.trim() || "";
  const lines = body.split("\n").filter(Boolean);
  const skipFirst = !note.title?.trim() && lines.length > 0;
  const preview = (skipFirst ? lines.slice(1) : lines).join(" ").slice(0, 80);
  return preview || "Empty note";
}

function renderList() {
  noteList.innerHTML = "";
  emptyList.classList.toggle("hidden", notes.length > 0);

  const sorted = [...notes].sort((a, b) => b.updatedAt - a.updatedAt);

  for (const note of sorted) {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.classList.toggle("active", note.id === activeId);
    btn.dataset.id = note.id;

    const titleSpan = document.createElement("span");
    titleSpan.textContent = displayTitle(note);

    const previewSpan = document.createElement("span");
    previewSpan.className = "preview";
    previewSpan.textContent = displayPreview(note);

    btn.append(titleSpan, previewSpan);
    btn.addEventListener("click", () => selectNote(note.id));
    li.append(btn);
    noteList.append(li);
  }
}

function showEditor(show) {
  welcome.classList.toggle("hidden", show);
  editor.classList.toggle("hidden", !show);
}

function selectNote(id) {
  activeId = id;
  const note = notes.find((n) => n.id === id);
  if (!note) return;

  noteTitle.value = note.title || "";
  noteBody.value = note.body || "";
  savedIndicator.textContent = "";
  showEditor(true);
  renderList();
  noteTitle.focus();
}

function createNote() {
  const note = {
    id: crypto.randomUUID(),
    title: "",
    body: "",
    updatedAt: Date.now(),
  };
  notes.unshift(note);
  persist();
  selectNote(note.id);
}

function getActiveNote() {
  return notes.find((n) => n.id === activeId);
}

function scheduleSave() {
  savedIndicator.textContent = "Saving…";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveActive, 400);
}

function saveActive() {
  const note = getActiveNote();
  if (!note) return;

  note.title = noteTitle.value;
  note.body = noteBody.value;
  note.updatedAt = Date.now();
  persist();
  renderList();
  savedIndicator.textContent = "Saved";
  setTimeout(() => {
    if (savedIndicator.textContent === "Saved") {
      savedIndicator.textContent = "";
    }
  }, 1500);
}

function deleteActive() {
  if (!activeId) return;
  const title = displayTitle(getActiveNote() || {});
  if (!confirm(`Delete "${title}"?`)) return;

  notes = notes.filter((n) => n.id !== activeId);
  persist();
  activeId = null;
  showEditor(false);
  renderList();

  if (notes.length > 0) {
    selectNote(notes.sort((a, b) => b.updatedAt - a.updatedAt)[0].id);
  }
}

newNoteBtn.addEventListener("click", createNote);
deleteNoteBtn.addEventListener("click", deleteActive);
noteTitle.addEventListener("input", scheduleSave);
noteBody.addEventListener("input", scheduleSave);

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "n") {
    e.preventDefault();
    createNote();
  }
});

loadNotes();
renderList();

if (notes.length > 0) {
  selectNote(notes.sort((a, b) => b.updatedAt - a.updatedAt)[0].id);
} else {
  showEditor(false);
}
