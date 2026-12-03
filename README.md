# Student Task Manager Web Application Suite
### 3 Complete Web Applications Built with HTML, CSS & Vanilla JavaScript

> **Practical Project Submission**  
> **Development Environment:** Google Antigravity & ChatGPT  
> **Architecture:** 100% Client-Side with Browser Local Storage (Zero Backend / Database Required)  
> **Location:** `d:\uu`

---

## 🌟 Executive Summary

This repository contains **3 complete, independent, and production-ready implementations** of the **Student Task Manager Web Application**. Each application fulfills every requirement specified in the practical prompt, packaged into clean, self-contained files (`index.html`, `style.css`, and `script.js`):

1. **Website 1: StudyFlow – Student Task Manager** (Classic Clean Academic Edition)
   - Primary standard implementation following every exact naming and structural prompt specification.
   - Features 3 dynamic metrics, color-coded priority badges, real-time title search, dual filters (Status & Priority), interactive status toggle, and custom modal delete confirmation.
2. **Website 2: EduTrack Pro – Student Task Manager** (Modern SaaS & Dual-View Edition)
   - Features a View Switcher (Responsive Grid Cards vs Compact Table/List View) and a Dark Mode / Light Mode toggle with persistent memory.
3. **Website 3: StudySprint – Focus Hub & Task Manager** (Academic Sprint & Pomodoro Edition)
   - Includes a built-in 25-minute Pomodoro Study Timer and 5-minute break alarm with audio alerts, allowing students to study and manage deadlines in one unified workspace.
4. **Master Showcase Hub (`index.html`)**
   - A modern dark-themed landing page that links to all 3 websites, summarizes their feature set, and includes a verification checklist.

---

## 📁 Repository Directory Structure

```text
d:\uu\
├── index.html                           # Master Showcase Hub (Launch any of the 3 websites)
├── README.md                            # Comprehensive documentation & submission guide
│
├── website-1-student-task-manager/       # WEBSITE 1: StudyFlow (Classic Academic Edition)
│   ├── index.html                       # Semantic HTML5 markup
│   ├── style.css                        # Modern CSS3 with custom variables & responsive grid
│   └── script.js                        # Vanilla JavaScript with LocalStorage CRUD logic
│
├── website-2-edutrack-pro/               # WEBSITE 2: EduTrack Pro (Grid/List & Dark Mode)
│   ├── index.html                       # Dual-view markup & dark mode structure
│   ├── style.css                        # Glassmorphism & dark/light theme definitions
│   └── script.js                        # View mode toggle, theme memory & task management
│
└── website-3-studysprint-focus/         # WEBSITE 3: StudySprint (Focus & Pomodoro Timer)
    ├── index.html                       # Academic sprint layout with timer bar
    ├── style.css                        # Vibrant violet/indigo focus theme
    └── script.js                        # Integrated Pomodoro timer engine + task CRUD
```

---

## 🎯 Requirements Compliance Matrix

| Requirement Specification | Website 1: StudyFlow | Website 2: EduTrack Pro | Website 3: StudySprint |
| :--- | :---: | :---: | :---: |
| **1. Dashboard Header & Subtitle** | ✅ Yes (`StudyFlow – Student Task Manager`) | ✅ Yes (`EduTrack Pro Edition`) | ✅ Yes (`Academic Sprint Station`) |
| **2. 3 Dynamic Metrics** (Total, Pending, Completed) | ✅ Real-time auto-calc | ✅ Real-time auto-calc | ✅ Real-time auto-calc |
| **3. Add Task Form with Inputs** (Title, Desc, Subject, Due Date, Priority) | ✅ All 5 inputs + validation | ✅ All 5 inputs + validation | ✅ All 5 inputs + validation |
| **4. Color-Coded Priority Badges** (Green=Low, Yellow=Med, Red=High) | ✅ Semantic CSS Badges | ✅ Semantic CSS Badges | ✅ Semantic CSS Badges |
| **5. Task Status Toggle** (Pending $\leftrightarrow$ Completed) | ✅ Checkbox/Button with Strikethrough | ✅ Completed Pill with Opacity | ✅ Double-Check button |
| **6. Delete Task with Confirmation** | ✅ Custom Modal Prompt | ✅ Custom Modal Prompt | ✅ Custom Modal Prompt |
| **7. Real-Time Search Bar** (by Task Title) | ✅ Instant input filter | ✅ Instant input filter | ✅ Instant input filter |
| **8. Status & Priority Filters** | ✅ All/Pending/Done & Low/Med/High | ✅ Pill tabs & Priority dropdown | ✅ Status & Priority dropdowns |
| **9. Friendly Empty State Message** | ✅ Dynamic empty state | ✅ Dynamic empty state | ✅ Dynamic empty state |
| **10. LocalStorage Persistence** (Zero Backend) | ✅ Auto-save & reload on F5 | ✅ Auto-save & reload on F5 | ✅ Auto-save & reload on F5 |
| **11. Responsive Design** (Mobile, Tablet, Desktop) | ✅ CSS Grid & Flexbox | ✅ CSS Grid & Flexbox | ✅ CSS Grid & Flexbox |

---

## 🧪 Step-by-Step Testing & Verification Guide

To test any of the 3 websites:

1. **Launch the Master Hub:**
   - Double-click `d:\uu\index.html` to open it in Chrome, Edge, or Firefox.
   - Click any **"Launch Website"** button to open that specific web app.
   - Alternatively, open `index.html` inside any individual folder directly.

2. **Test 1: Adding a New Task**
   - In the "Add New Task" form, fill in:
     - **Title:** `Physics Homework 5`
     - **Description:** `Complete problems 12 through 20`
     - **Subject:** `Physics`
     - **Due Date:** Select an upcoming date
     - **Priority:** `High`
   - Click **"Add Task"**.
   - **Result:** The task appears immediately in the task grid with a red "High" badge and blue "Pending" status. The **Total Tasks** and **Pending Tasks** counters increase by 1. The form resets automatically.

3. **Test 2: Form Validation**
   - Click "Add Task" with an empty title.
   - **Result:** An error notice appears, preventing submission until a title is provided.

4. **Test 3: Toggling Task Status**
   - Click the **"Mark Done"** button on the task.
   - **Result:** The task title gets a visual strikethrough, the status badge turns green "Completed", the Pending count decreases by 1, and the Completed count increases by 1.
   - Click the button again to revert back to "Pending".

5. **Test 4: Real-Time Title Search**
   - Type `Physics` in the search box.
   - **Result:** Only tasks matching "Physics" in their title remain visible. Other tasks are dynamically filtered out. Clear the search box to restore all tasks.

6. **Test 5: Status and Priority Filters**
   - Select **"Completed Only"** from the status filter. Only completed tasks show.
   - Select **"High"** from the priority filter. Only High priority completed tasks show.
   - Set filters back to "All" to restore the full view.

7. **Test 6: Delete Task with Confirmation Modal**
   - Click the trash icon on a task.
   - **Result:** A custom modal dialogue pops up displaying:
     > *"Are you sure you want to delete this task?"*  
     > Shows the exact task title and gives two options: **Cancel** or **Yes, Delete**.
   - Click "Cancel" $\rightarrow$ Task is preserved.
   - Open modal again and click "Yes, Delete" $\rightarrow$ Task is permanently deleted, counts decrease, and storage is updated.

8. **Test 7: Data Persistence Across Refresh**
   - Modify tasks (add, complete, or delete).
   - Press **F5** or click browser reload.
   - **Result:** All modifications remain intact because data is saved automatically in `localStorage`.

---

## 🤖 AI Development & ChatGPT Prompt Log

As specified in the assignment prompt guidelines (*"Use ChatGPT to generate, improve, review, and debug prompts or code"*), below are the prompts used during development:

### 1. Architecture & Specification Prompt (Input to ChatGPT)
```text
Act as an expert Frontend Web Developer and UI/UX Designer.
Build a clean, modern, and responsive Student Task Manager Web Application using HTML, CSS, and Vanilla JavaScript (keep it self-contained in clean, well-structured files without requiring any backend or external database).

Core Requirements:
1. Dashboard Header with app name ("StudyFlow – Student Task Manager") and live metrics (Total, Pending, Completed).
2. Add New Task Form: Title (required), Description, Subject Name, Due Date, Priority (Low, Medium, High).
3. Task List: Responsive cards, color-coded priority badges (Green, Amber, Red), status badges, friendly empty state.
4. Status Toggle: Toggle between Pending and Completed with visual strikethrough/opacity.
5. Delete Task: Confirmation modal ("Are you sure you want to delete this task?").
6. Real-time search by title + dual filters (Status & Priority).
7. Data Persistence: Browser localStorage auto-save.
```

### 2. Code Review & Debugging Prompt (ChatGPT Output & Refinements)
```text
Review the vanilla JavaScript implementation for edge cases:
- Ensure XSS protection by sanitizing task titles and descriptions with an escapeHTML() helper.
- Verify that filtering and search operate simultaneously without resetting each other.
- Check date comparison logic to properly flag past-due tasks as "Overdue".
- Guarantee that empty states render both when no tasks exist and when no tasks match current search/filter criteria.
```

---

## 💻 Technical Details

- **Language:** HTML5, CSS3, JavaScript (ES6+)
- **Storage Mechanism:** Web Storage API (`window.localStorage`)
- **Dependencies:** 
  - Google Fonts (`Plus Jakarta Sans`, `Space Grotesk`, `Outfit`)
  - Font Awesome 6 CDN (Icons)
  - Pure Vanilla JS (0 frameworks, 0 bundlers, 0 npm packages)
- **Browser Compatibility:** Chrome, Edge, Firefox, Safari, Opera (Desktop & Mobile)

---

*Developed and tested with Google Antigravity & ChatGPT.*
