# 🍽️ MESS MATE @ UH

> **Know What's on Your Plate.**

**MESS MATE @ UH** is a modern, mobile-first mess menu platform built for **United Homes (UH)**, the off-site hostel of **Karnavati University**.

It helps students quickly find **what is actually being served**, while clearly distinguishing between the planned monthly menu and the confirmed menu for the day.

---

## ✨ Features

### 👨‍🎓 For Students

* **Today's Live Menu** — See what's being served right now, what's coming up, and what's already ended.
* **Calendar View** — Browse the current month's menus with a horizontally scrollable date selector.
* **Planned vs Confirmed Menu** — Easily identify whether a menu is planned or officially confirmed.
* **Meal Timings** — Quickly check breakfast, lunch, snacks, and dinner timings.
* **Last Updated** — See when the menu was most recently updated.
* **Dark Mode** — Switch between light and dark themes.
* **PWA / Home Screen** — Install MESS MATE directly on your phone's home screen for quick access.
* **Share with Friends** — Share the menu with its image card from the footer.
* **Share Menu** — Create a shareable menu card from the Today view.

### 👨‍🍳 For Mess Administration

* **Excel Menu Upload** — Upload an Excel sheet to update the menu.
* **Sample Excel Workbook** — [Download the Week 1 and Week 3 menu](outputs/messmate-menu-import-sample/Mess_Menu_Week1_Week3.xlsx).
* **Quick Menu Updates** — Update the current day's menu in seconds.
* **Real-Time Sync** — Changes are reflected instantly for students.
* **Menu Status** — Mark meals as Planned or Confirmed.
* **Menu Editing** — Modify food items whenever the actual menu changes.
* **Upcoming Menu** — Prepare menus for upcoming days.

---

## 🎯 The Problem

Hostel messes usually provide a monthly menu in the form of an image or printed schedule.

The problem is that the **actual menu often doesn't follow the planned menu exactly**.

Students therefore don't always know what food is actually being served until they reach the mess.

### MESS MATE solves this by separating:

**📅 Planned Menu**
What was originally scheduled.

**🟢 Confirmed Menu**
What the mess has actually confirmed and will serve.

This makes the information more reliable and useful for students.

---

## 🧠 How It Works

```text
Monthly Planned Menu
        ↓
Mess Administration
        ↓
Confirm / Update Today's Menu
        ↓
MESS MATE
        ↓
Students
        ↓
See What's Being Served
```

---

## 🎨 Design

MESS MATE follows a modern product-oriented design philosophy inspired by:

* Google Material 3
* Modern food applications
* Apple-style simplicity
* Mobile-first design systems

### Design Principles

* Clean and minimal interface
* Strong visual hierarchy
* Mobile-first experience
* Rounded cards
* Clear meal status indicators
* Light & dark themes
* Fast navigation
* Accessible typography
* Responsive layouts

---

## 🛠️ Tech Stack

| Technology       | Purpose                       |
| ---------------- | ----------------------------- |
| **React**        | Frontend                      |
| **Vite**         | Development & build tooling   |
| **CSS**          | Responsive styling and themes |
| **PWA**          | Installable mobile experience |
| **Vercel**       | Deployment                    |

---

## 📱 Core Screens

### Home

Shows:

* Current meal
* Current serving status
* Food items
* Meal timing
* Upcoming meal
* Last updated time

### Weekly Menu

Browse menus by date:

```text
MON   TUE   WED   THU   FRI   SAT   SUN
 ↓
Breakfast
Lunch
Snacks
Dinner
```

### Admin Dashboard

Mess administration can:

* Update meals
* Confirm menus
* Change food items
* Publish updates
* Manage upcoming menus

---

## 🚀 Getting Started

Clone the repository:

```bash
git clone https://github.com/souryajeet10/MessMate.git
```

Navigate into the project:

```bash
cd MessMate
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

The application will be available at the local development URL shown in your terminal.

---

## 📂 Project Structure

```text
MESSMATE/
├── public/
├── src/
│   ├── components/
│   ├── pages/
│   ├── hooks/
│   ├── services/
│   ├── assets/
│   ├── App.jsx
│   └── main.jsx
├── .gitignore
├── package.json
└── README.md
```

---

## 🤝 Contributing

Ideas, suggestions, and improvements are welcome.

Feel free to open an issue or submit a pull request.

---

## 👨‍💻 Developer

**Souryajeet Singh**

Built for the students of **United Homes, Karnavati University**.

---

## ⭐ Support

If you find MESS MATE useful, consider giving the repository a ⭐ on GitHub.

---

### MESS MATE @ UH

**Know What's on Your Plate.** 🍽️
