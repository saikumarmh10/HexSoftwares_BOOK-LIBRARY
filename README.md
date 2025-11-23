# 📚 Personal Book Library Web App

A complete, production-quality, responsive, and accessible personal book library web application built with **HTML5, CSS3, and Vanilla JavaScript (ES6 Modules)**.

## ✨ Features

* **Book Management:** Add, Edit, Delete books.
* **Robust Data:** Fields for Title, Author, ISBN, Genres, Cover Image (URL), Description, Year, Pages, and Rating.
* **Live Search:** Instant, debounced search with matched text highlighting.
* **Filtering & Sorting:** Multi-select genre filters and sorting by Title, Author, Year, and Rating.
* **Borrowing History:** Track lending with borrower name, dates, and CSV export.
* **Persistence:** Uses **IndexedDB** for robust data storage and `localStorage` for settings. Includes JSON Import/Export for backup.
* **Responsive & Accessible:** Semantic HTML, ARIA attributes, keyboard navigation, and a mobile-first responsive layout (Grid/Flexbox).
* **Modern UI:** Dark Mode, CSS Variables, subtle shadows, animated modals, and smooth hover effects.
* **UX Enhancements:** Dashboard stats, Favorites/Reading Status, and an Undo/Toast notification system.

## 🚀 Setup and Run Instructions

1.  **Clone or Download:** Download the project ZIP or clone the repository.
2.  **Open in Browser:** Open the `index.html` file directly in your web browser.
3.  **Local Server (Recommended):** Due to the use of ES6 modules and file system access (e.g., for JSON import/export and IndexedDB), it's highly recommended to run this project using a local development server (e.g., VS Code's Live Server extension, `http-server` via npm, or Python's built-in server: `python -m http.server`).

    ```bash
    # Example using Python
    cd personal-library
    python -m http.server 8000
    # Then open http://localhost:8000 in your browser
    ```

## ⌨️ Keyboard Shortcuts

| Shortcut | Action | Context |
| :--- | :--- | :--- |
| **N** | Open New Book Modal | Global |
| **/** | Focus Search Bar | Global |
| **Esc** | Close any active Modal | When Modal is Open |

## 🎨 UI/Design Screenshots (Conceptual)

* ``
* ``
* ``

## ⚙️ Deployment to GitHub Pages

1.  **Initialize Git:**
    ```bash
    git init
    git add .
    git commit -m "Initial commit: Complete Personal Library App"
    ```
2.  **Create Repository:** Create a new repository on GitHub.
3.  **Push Code:** Push your local repository to GitHub.
    ```bash
    git remote add origin <your-repo-url>
    git branch -M main
    git push -u origin main
    ```
4.  **Enable GitHub Pages:**
    * Go to your repository settings on GitHub.
    * Navigate to **Pages**.
    * Set the **Source** to **Deploy from a branch** and select the `main` branch.
    * The site will be live at `https://<your-username>.github.io/<your-repo-name>/`.