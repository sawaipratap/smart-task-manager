# 🚀 Smart Task Manager
### Built with AntiGravity × Claude Code — Multi-Agent Workflow

---

## 📋 Overview

A **premium, fully-featured task manager** built using a 4-agent AntiGravity + Claude Code workflow. Zero dependencies — pure HTML, CSS, and JavaScript.

---

## 🤖 Agent Structure

| Agent | Responsibility |
|-------|---------------|
| 🗺️ **Planning Agent** | Feature scope, architecture, demo data strategy |
| 🎨 **Frontend Agent** | UI design, rendering engine, animations, dark mode |
| ⚙️ **Backend Agent** | CRUD operations, localStorage persistence, filtering logic |
| 🔗 **Integration Agent** | Event wiring, modal, toast system, keyboard shortcuts |

---

## ✨ Features

### Core Requirements
- ✅ Add new tasks with title, priority, due date & notes
- ✅ Mark tasks as completed (toggle)
- ✅ Delete tasks (with confirmation modal)
- ✅ View **Pending** and **Completed** tasks in separate columns
- ✅ Display total task count + live stats bar

### Bonus Features
- 🔍 **Real-time Search** — debounced, with text highlighting
- 🎯 **Task Priority** — High 🔴 / Medium 🟡 / Low 🟢
- 🌙 **Dark Mode** — persisted to localStorage
- 📅 **Due Dates** — with overdue detection and smart labels
- 📝 **Notes** — optional per-task detail field

### UX Polish
- 💾 Full **localStorage persistence** (survives page reload)
- 📊 **Progress bar** showing % completion
- 🎨 **Glassmorphism** header with backdrop blur
- ✨ **Smooth animations** — slide-in, slide-out, scale modals
- 🍞 **Toast notifications** for every action
- ⌨️ **Keyboard shortcuts** — `Ctrl+K` search, `Ctrl+Enter` add
- 📱 **Fully responsive** — mobile-first layout
- ♿ **Accessible** — ARIA labels, role attributes, focus management
- 🗑️ **Bulk clear** — clear all pending / all completed

---

## 🗂️ Project Structure

```
smart-task-manager/
├── index.html     ← Semantic HTML structure
├── style.css      ← Design system + dark mode + animations
├── app.js         ← All logic (CRUD, render, events)
└── README.md      ← This file
```

---

## 🚀 How to Run

Just open `index.html` in any modern browser. No build step required.

```bash
open index.html
# or double-click the file
```

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+K` / `⌘+K` | Focus search bar |
| `Ctrl+Enter` / `⌘+Enter` | Submit add task form |
| `Escape` | Close confirmation modal |

---

## 🏗️ Architecture Notes

- **State** — single `tasks[]` array, always synced to `localStorage`
- **Rendering** — full DOM re-render on every state mutation (simple & predictable)
- **Events** — delegation pattern on list containers (no per-item listeners)
- **Theme** — CSS custom properties swapped via `[data-theme]` attribute
- **Filters** — pure functions, no mutation of source data

---

*Built for the AntiGravity × Claude Code assignment — demonstrating agentic multi-agent software development.*
