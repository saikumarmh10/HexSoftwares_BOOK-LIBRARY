/**
 * Personal Library App - Main Application Entry Point
 * Author: Gemini
 * Description: Manages application state, loads data, and orchestrates interactions
 * between UI, Storage, and Search modules.
 * Dependencies: ui.js, storage.js, search.js, borrow.js, utils.js
 */

import * as UI from './ui.js';
import * as Storage from './storage.js';
import { liveSearch } from './search.js';
import { lendBook, returnBook, exportBookHistoryAsCSV } from './borrow.js';
import { debounce } from './utils.js';

// --- Application State ---
let books = [];
let activeGenres = [];
let currentSort = 'title_asc';
let lastDeletedBook = null;
let lastDeletedId = null;

// --- DOM Elements ---
const DOMElements = {
    // Buttons
    addBookBtn: document.getElementById('add-book-btn'),
    darkModeToggle: document.getElementById('dark-mode-toggle'),
    deleteBookBtn: document.getElementById('delete-book-btn'),
    exportJsonBtn: document.getElementById('export-json-btn'),
    importJsonFile: document.getElementById('import-json-file'),
    clearAllDataBtn: document.getElementById('clear-all-data'),
    // Forms/Inputs
    bookForm: document.getElementById('book-form'),
    search: document.getElementById('search-input'),
    sortSelect: document.getElementById('sort-select'),
    // Modals
    modalOverlay: document.getElementById('modal-overlay'),
    // Filter chips are dynamic, handled in UI module
    genreFilterChips: document.getElementById('genre-filter-chips'),
};


// --- Core Data & Rendering ---

/**
 * Filters the book list based on active genres.
 * @param {Array<Object>} list The list of books to filter.
 * @returns {Array<Object>} The filtered list.
 */
const filterBooks = (list) => {
    if (activeGenres.length === 0 || activeGenres.includes('all')) {
        return list;
    }
    return list.filter(book => 
        book.genres && book.genres.some(genre => activeGenres.includes(genre))
    );
};

/**
 * Sorts the book list based on the current sort criteria.
 * @param {Array<Object>} list The list of books to sort.
 * @returns {Array<Object>} The sorted list.
 */
const sortBooks = (list) => {
    const [key, order] = currentSort.split('_');

    return [...list].sort((a, b) => {
        let valA = a[key] || (key === 'year' ? 0 : key === 'rating' ? 0 : '');
        let valB = b[key] || (key === 'year' ? 0 : key === 'rating' ? 0 : '');
        
        // Convert to lowercase for string comparison
        if (typeof valA === 'string') valA = valA.toLowerCase();
        if (typeof valB === 'string') valB = valB.toLowerCase();

        let comparison = 0;
        if (valA > valB) {
            comparison = 1;
        } else if (valA < valB) {
            comparison = -1;
        }

        return order === 'asc' ? comparison : comparison * -1;
    });
};

/**
 * Aggregates all unique genres from the current book list.
 * @returns {Array<string>} Array of unique, sorted genres.
 */
const getUniqueGenres = () => {
    const allGenres = books.flatMap(book => book.genres || []);
    return [...new Set(allGenres)].sort((a, b) => a.localeCompare(b));
};

/**
 * Main function to update the entire UI (dashboard, filters, and book list).
 */
const renderApp = async () => {
    const searchTerm = DOMElements.search.value.trim();
    
    // 1. Search (produces list of matched books with highlighting info)
    const searchResults = liveSearch(books, searchTerm);
    const booksToRender = searchResults.map(r => ({ ...r, id: r.id }));
    
    // 2. Filter
    const filteredBooks = filterBooks(booksToRender);

    // 3. Sort
    const finalBooks = sortBooks(filteredBooks);
    
    // 4. Render
    UI.renderBooks(finalBooks, searchResults); // Pass searchResults to UI for highlighting
    
    // 5. Update controls and stats
    UI.updateDashboard(books);
    UI.renderGenreFilters(getUniqueGenres(), activeGenres, handleGenreFilterClick);
};

/**
 * Loads all data from storage and initiates the first render.
 */
const loadData = async () => {
    try {
        books = await Storage.getAllBooks();
        if (books.length === 0) {
            // Load sample data on first run
            await loadSampleData();
        }
    } catch (error) {
        console.error("Failed to load books from IndexedDB:", error);
        UI.showToast("Failed to load data. See console for details.", null);
    }
    renderApp();
};

/**
 * Loads sample data from JSON and saves it to IndexedDB.
 */
const loadSampleData = async () => {
    try {
        const response = await fetch('data/sample-books.json');
        const sampleBooks = await response.json();
        
        // Import data using the dedicated storage function
        books = await Storage.importDataFromJson(JSON.stringify(sampleBooks));
        UI.showToast(`${sampleBooks.length} sample books loaded!`);
    } catch (e) {
        console.error("Failed to load sample data:", e);
        UI.showToast("Failed to load sample data. IndexedDB likely unavailable or JSON malformed.", null);
    }
};

// --- Event Handlers: Book Management ---

/**
 * Handles the submission of the New/Edit Book Form.
 * @param {Event} e The form submit event.
 */
const handleBookFormSubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);
    
    // Convert form data to a book object structure
    const bookData = {
        title: formData.get('title'),
        author: formData.get('author'),
        isbn: formData.get('isbn') || null,
        year: formData.get('year') ? parseInt(formData.get('year')) : null,
        pages: formData.get('pages') ? parseInt(formData.get('pages')) : null,
        // Split genres by comma, trim whitespace, and filter empty strings
        genres: (formData.get('genres') || '').split(',').map(g => g.trim()).filter(g => g),
        coverUrl: formData.get('cover-url') || null,
        description: formData.get('description') || null,
        rating: formData.get('rating') ? parseFloat(formData.get('rating')) : null,
        status: formData.get('status') || 'To Read',
        isFavorite: false, // Will be preserved if editing an existing book
        history: [], // Will be preserved if editing an existing book
    };

    const bookId = form.getAttribute('data-book-id');
    
    if (bookId) {
        // Edit existing book
        const existingBook = books.find(b => b.id === bookId);
        if (existingBook) {
            const updatedBook = { 
                ...existingBook, 
                ...bookData,
                id: bookId // Ensure ID is preserved
            };
            const savedBook = await Storage.saveBook(updatedBook);
            books = books.map(b => b.id === bookId ? savedBook : b);
            UI.showToast(`Book "${savedBook.title}" updated.`);
        }
    } else {
        // Add new book
        const newBook = await Storage.saveBook(bookData);
        books.push(newBook);
        UI.showToast(`Book "${newBook.title}" added to the library.`);
    }

    UI.hideModal();
    renderApp();
};

/**
 * Handles the deletion of a book.
 */
const handleDeleteBook = async () => {
    const bookId = DOMElements.bookForm.getAttribute('data-book-id');
    if (!bookId || !confirm('Are you sure you want to delete this book? This action can be undone, but is permanent after navigating.')) return;

    // 1. Prepare for Undo
    lastDeletedBook = books.find(b => b.id === bookId);
    lastDeletedId = bookId;
    
    // 2. Perform delete
    await Storage.deleteBook(bookId);
    books = books.filter(b => b.id !== bookId);

    // 3. Update UI and show undo toast
    UI.hideModal();
    renderApp();
    UI.showToast(`Book "${lastDeletedBook.title}" deleted.`, undoDelete);
};

/**
 * Undoes the last book deletion.
 */
const undoDelete = async () => {
    if (!lastDeletedBook) return;

    // The ID is preserved, so we save it back using its original ID.
    const restoredBook = await Storage.saveBook(lastDeletedBook);
    
    // Update the local state
    books.push(restoredBook);
    
    // Clear undo state
    lastDeletedBook = null;
    lastDeletedId = null;
    
    renderApp();
    UI.showToast(`Book "${restoredBook.title}" restored.`);
};

/**
 * Toggles the favorite status of a book.
 * @param {string} bookId The ID of the book.
 */
const toggleFavorite = async (bookId) => {
    const book = books.find(b => b.id === bookId);
    if (!book) return;

    book.isFavorite = !book.isFavorite;
    const savedBook = await Storage.saveBook(book);
    
    // Update local state
    books = books.map(b => b.id === bookId ? savedBook : b);
    
    // Simple re-render needed to update the icon/dashboard without a full list refresh
    renderApp(); 
    
    // Animate the icon if it's visible in the current view
    const cardIcon = document.querySelector(`.book-card[data-id="${bookId}"] .icon-favorite`);
    if (cardIcon) {
        cardIcon.classList.add('animating');
        cardIcon.textContent = savedBook.isFavorite ? '❤️' : '🤍';
        cardIcon.setAttribute('aria-label', savedBook.isFavorite ? 'Remove from Favorites' : 'Add to Favorites');
        setTimeout(() => cardIcon.classList.remove('animating'), 500);
    }
    
    UI.showToast(savedBook.isFavorite ? `"${book.title}" added to favorites.` : `"${book.title}" removed from favorites.`);
};

/**
 * Handles clicks on dynamic book cards for viewing details or managing favorites/borrowing.
 * @param {Event} e The click event.
 */
const handleBookCardClick = (e) => {
    const card = e.target.closest('.book-card');
    if (!card) return;

    const bookId = card.getAttribute('data-id');
    const book = books.find(b => b.id === bookId);
    if (!book) return;

    const actionElement = e.target.closest('[data-action]');
    if (actionElement) {
        e.stopPropagation(); // Prevent the main card click action
        const action = actionElement.getAttribute('data-action');

        if (action === 'favorite') {
            toggleFavorite(bookId);
        } else if (action === 'borrow') {
            handleBorrowManagement(bookId);
        }
    } else {
        // Main card body click -> open detail modal
        UI.renderDetailModal(book, handleBorrowManagement, UI.setupBookModal);
    }
};

// --- Event Handlers: Search, Filter, Sort ---

/**
 * Debounced function for live searching.
 */
const debouncedSearch = debounce(renderApp, 250);

/**
 * Handles the click on a genre filter chip.
 * @param {string} genre The genre name or 'all'.
 */
const handleGenreFilterClick = (genre) => {
    if (genre === 'all') {
        activeGenres = [];
    } else {
        const index = activeGenres.indexOf(genre);
        if (index > -1) {
            activeGenres.splice(index, 1); // Remove
        } else {
            activeGenres.push(genre); // Add
        }
    }
    renderApp();
};

/**
 * Handles the change in the sort dropdown.
 * @param {Event} e The change event.
 */
const handleSortChange = (e) => {
    currentSort = e.target.value;
    renderApp();
};

// --- Event Handlers: Borrowing ---

/**
 * Finds the book and opens the borrowing modal.
 * @param {string} bookId The ID of the book.
 */
const handleBorrowManagement = (bookId) => {
    const book = books.find(b => b.id === bookId);
    if (!book) return;
    UI.setupBorrowModal(book, handleLendSubmit, handleReturnSubmit);
};

/**
 * Handles the submission of the lend form.
 */
const handleLendSubmit = async (bookId, borrowerName, borrowDate, dueDate) => {
    try {
        const updatedBook = await lendBook(bookId, borrowerName, borrowDate, dueDate);
        
        // Update local state with the new book object
        books = books.map(b => b.id === bookId ? updatedBook : b);
        
        UI.hideModal();
        renderApp();
        UI.showToast(`"${updatedBook.title}" lent to ${borrowerName}.`);
    } catch (error) {
        console.error("Lend failed:", error);
        UI.showToast("Failed to record lending.", null);
    }
};

/**
 * Handles the submission of the return action.
 */
const handleReturnSubmit = async (bookId, borrowerName, borrowDate, returnDate) => {
    // We need to store the previous book state for undo
    const originalBook = books.find(b => b.id === bookId);
    const originalHistory = JSON.parse(JSON.stringify(originalBook.history)); // Deep copy

    try {
        const updatedBook = await returnBook(bookId, borrowerName, borrowDate, returnDate);

        // Define the undo function: restore the original history and save
        const undoReturn = async () => {
            originalBook.history = originalHistory;
            const restoredBook = await Storage.saveBook(originalBook);
            books = books.map(b => b.id === bookId ? restoredBook : b);
            renderApp();
            UI.showToast(`Return of "${restoredBook.title}" successfully undone.`);
        };
        
        // Update local state with the new book object
        books = books.map(b => b.id === bookId ? updatedBook : b);
        
        UI.hideModal();
        renderApp();
        UI.showToast(`"${updatedBook.title}" returned by ${borrowerName}.`, undoReturn);
    } catch (error) {
        console.error("Return failed:", error);
        UI.showToast("Failed to record return.", null);
    }
};

// --- Data Management (JSON Import/Export) ---

/**
 * Handles the JSON export click.
 */
const handleExportJson = async () => {
    try {
        const jsonString = await Storage.exportDataToJson();
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `personal-library-data-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        UI.showToast("Data exported successfully.", null);
    } catch (e) {
        console.error("JSON Export failed:", e);
        UI.showToast("Export failed. See console.", null);
    }
};

/**
 * Handles the JSON import file selection.
 */
const handleImportJson = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!confirm('Importing data will replace all existing books. Continue?')) {
        e.target.value = ''; // Clear file input
        return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
        try {
            const importedBooks = await Storage.importDataFromJson(event.target.result);
            books = importedBooks;
            renderApp();
            UI.showToast(`${importedBooks.length} books imported successfully!`);
        } catch (error) {
            console.error("Import failed:", error);
            UI.showToast("Import failed. Invalid JSON or data structure.", null);
        } finally {
            e.target.value = ''; // Clear file input
        }
    };
    reader.onerror = () => {
        UI.showToast("File read error.", null);
        e.target.value = '';
    };
    reader.readAsText(file);
};

/**
 * Handles the "Clear All Data" button click.
 */
const handleClearAllData = async () => {
    if (confirm('DANGER: This will permanently delete ALL books and history from the database! Are you absolutely sure?')) {
        try {
            await Storage.clearAllBooks();
            books = [];
            UI.showToast("All library data has been permanently deleted.", null);
            renderApp();
        } catch (error) {
            console.error("Clear data failed:", error);
            UI.showToast("Failed to clear data.", null);
        }
    }
};

// --- Dark Mode ---

/**
 * Initializes and toggles dark mode.
 */
const initDarkMode = () => {
    const settings = Storage.getSettings();
    UI.setDarkMode(settings.darkMode);

    DOMElements.darkModeToggle.addEventListener('click', () => {
        const currentSettings = Storage.getSettings();
        const newDarkMode = !currentSettings.darkMode;
        UI.setDarkMode(newDarkMode);
        Storage.saveSettings({ ...currentSettings, darkMode: newDarkMode });
    });
};

// --- Accessibility & Keyboard Shortcuts ---

/**
 * Handles global keyboard shortcuts.
 * @param {KeyboardEvent} e The keydown event.
 */
const handleKeyboardShortcuts = (e) => {
    // Escape: Close any open modal
    if (e.key === 'Escape' && UI.getActiveModal()) {
        UI.hideModal();
        return;
    }

    // '/' or Ctrl+F: Focus search bar
    if (e.key === '/' || (e.ctrlKey && e.key === 'f')) {
        e.preventDefault();
        DOMElements.search.focus();
        return;
    }

    // 'n' or 'N': Open New Book Modal
    if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        if (!UI.getActiveModal()) {
            UI.setupBookModal(null);
        }
    }
    
    // Trap focus inside modal for accessibility
    if (UI.getActiveModal() && e.key === 'Tab') {
        const modal = UI.getActiveModal();
        const focusable = modal.querySelectorAll('a[href], area[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), iframe, object, embed, [tabindex="0"], [contenteditable]');
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) { // Shift + Tab
            if (document.activeElement === first) {
                last.focus();
                e.preventDefault();
            }
        } else { // Tab
            if (document.activeElement === last) {
                first.focus();
                e.preventDefault();
            }
        }
    }
};

// --- Initialization ---

/**
 * Sets up all initial event listeners.
 */
const setupEventListeners = () => {
    // Book Management
    DOMElements.addBookBtn.addEventListener('click', () => UI.setupBookModal(null));
    DOMElements.bookForm.addEventListener('submit', handleBookFormSubmit);
    DOMElements.deleteBookBtn.addEventListener('click', handleDeleteBook);
    document.getElementById('book-list').addEventListener('click', handleBookCardClick);
    
    // Modals
    DOMElements.modalOverlay.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal-overlay') || e.target.classList.contains('close-modal-btn')) {
            UI.hideModal();
        }
    });
    
    // Search, Filter, Sort
    DOMElements.search.addEventListener('input', debouncedSearch);
    DOMElements.sortSelect.addEventListener('change', handleSortChange);
    // Dynamic genre filter chips handled in UI.renderGenreFilters
    
    // Data Management
    DOMElements.exportJsonBtn.addEventListener('click', handleExportJson);
    DOMElements.importJsonFile.addEventListener('change', handleImportJson);
    document.getElementById('detail-export-csv-btn')?.addEventListener('click', (e) => {
        const bookId = e.target.getAttribute('data-id');
        const book = books.find(b => b.id === bookId);
        if (book) exportBookHistoryAsCSV(book);
    });
    DOMElements.clearAllDataBtn.addEventListener('click', handleClearAllData);

    // Global Shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
};

/**
 * Initializes the application.
 */
const init = () => {
    initDarkMode();
    setupEventListeners();
    loadData();
};

document.addEventListener('DOMContentLoaded', init);