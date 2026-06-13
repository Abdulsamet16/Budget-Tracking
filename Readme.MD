# 📊 Interactive Budget & Expense Tracker

A web-based personal finance management application built with **Vanilla JavaScript**, **HTML5**, **Modern CSS (Grid/Flexbox)**, and **Chart.js** to track income, expenses, and visualize spending habits.

This project goes beyond basic DOM manipulation to master JavaScript data structures, advanced array methods (`filter`, `map`, `reduce`), and third-party data visualization libraries.

---

## **[Live Demo / Canlı Önizleme](https://budgettrackings.netlify.app/)**

## 🚀 Features

- **Dynamic Financial Overview:** Live-updated cards showing Total Income, Total Expense, and Net Balance. (The Net Balance card dynamically changes color to green or red based on the budget status).
- **Advanced Transaction Management:** Easily add or delete transactions with custom names, amounts, types (Income/Expense), and categories (Food, Entertainment, Bills, Salary, Other).
- **Data Visualization with Chart.js:** An interactive **Doughnut Chart** that groups and displays your expenses by category. The chart updates dynamically in real-time whenever a transaction is added or removed.
- **Persistent Data (LocalStorage):** No data loss on page refresh. All transactions are securely stored within the browser's local storage.
- **Fully Responsive UI:** A modern, minimalist, and mobile-friendly interface designed using advanced CSS Layouts.

---

## 🛠️ Technologies Used

- **Frontend:** HTML5, CSS3 (Modern Flexbox & Grid architecture)
- **Scripting:** Vanilla JavaScript (ES6+)
- **Charts Library:** [Chart.js](https://www.chartjs.org/) (Integrated via CDN)
- **Storage:** Web Storage API (LocalStorage)

---

## 🧠 Technical Highlights (What I Learned)

- **Advanced Array Methods:** Utilized `.filter()`, `.map()`, and especially `.reduce()` to group complex transaction arrays into aggregated data suitable for rendering charts.
- **Chart Lifecycle Management:** Implemented the `chart.update()` method to efficiently re-render the Chart.js instance without bugs, overlapping canvas errors, or memory leaks.
- **State & UI Syncing:** Mastered the concept of a "Single Source of Truth" by maintaining the state in a centralized array and writing modular functions to keep the UI, LocalStorage, and Chart synchronized.

---

## 💻 Installation & Setup

Since this is a Vanilla JS project, it requires no package managers (npm/yarn) or complex setup. You can run it directly in your browser:

1. Clone this repository or download the ZIP:
```bash
   git clone [https://github.com/your-username/budget-tracker-chart.git](https://github.com/your-username/budget-tracker-chart.git)
