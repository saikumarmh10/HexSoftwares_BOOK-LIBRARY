/**
 * Personal Library App - UI Module
 * Author: Gemini
 * Description: Manages all DOM manipulation, rendering, and UI interactions
 * including modals, toast, and card generation.
 * Dependencies: utils.js, storage.js (for history actions)
 */

import { formatHumanDate, formatDateInput } from './utils.js';
import { deleteBook, saveBook } from './storage.js';

// --- DOM Elements ---
const DOMElements = {
    bookList: document.getElementById('book-list'),
    modalOverlay: document.getElementById('modal-overlay'),
    bookModal: document.getElementById('book-modal'),
    detailModal: document.getElementById('detail-modal'),
    borrowModal: document.getElementById('borrow-modal'),
    bookForm: document.getElementById('book-form'),
    deleteBookBtn: document.getElementById('delete-book-btn'),
    modalTitle: document.getElementById('modal-title'),
    // Dashboard Stats
    statTotal: document.getElementById('stat-total'),
    statReading: document.getElementById('stat-reading'),
    statBorrowed: document.getElementById('stat-borrowed'),
    statFavorites: document.getElementById('stat-favorites'),
    // Filters/Sort
    genreFilterChips: document.getElementById('genre-filter-chips'),
    // Toast
    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toast-message'),
    toastUndoBtn: document.getElementById('toast-undo-btn'),
    // Empty State
    emptyState: document.getElementById('empty-state'),
};

let currentModal = null; // Tracks the currently open modal element
let undoAction = null;   // Stores the function for undo

/**
 * Generates the HTML for a single book card.
 * @param {Object} book The book data object.
 * @param {string[]} matchedFields Array of fields that matched the search (for highlighting).
 * @returns {string} The HTML string for the book card.
 */
export const createBookCard = (book, matchedFields = []) => {
    const isBorrowed = book.history && book.history.some(h => !h.returnDate);
    const statusClass = `status-${book.status.replace(/\s/g, '-')}`;
    
    // Helper to highlight text if the field matched the search
    const highlight = (text, field) => {
        if (!matchedFields.includes(field)) return text;
        const searchInput = document.getElementById('search-input').value.trim();
        if (!searchInput) return text;
        
        // Use a non-capturing group for the search term, and replace globally
        const regex = new RegExp(`(${searchInput})`, 'gi');
        return text.replace(regex, '<span class="highlight">$1</span>');
    };

    const coverUrl = book.coverUrl || 'assets/images/placeholder.jpg';

    return `
        <div class="book-card ${isBorrowed ? 'is-borrowed' : ''} animate-in" data-id="${book.id}" role="article" aria-labelledby="title-${book.id}">
            <div class="card-header">
                <img src="${coverUrl}" alt="Cover image for ${book.title}" class="card-cover" onerror="this.onerror=null;this.src='assets/images/placeholder.jpg';">
                <div class="card-actions-overlay">
                    <span class="icon-favorite ${book.isFavorite ? 'is-favorite' : ''}" data-action="favorite" data-id="${book.id}" aria-label="${book.isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}">
                        ${book.isFavorite ? '❤️' : '🤍'}
                    </span>
                    <span class="icon-borrow ${isBorrowed ? 'is-borrowed-icon' : ''}" data-action="borrow" data-id="${book.id}" aria-label="${isBorrowed ? 'Manage Lending' : 'Lend Book'}">
                        ${isBorrowed ? '📤' : '📥'}
                    </span>
                </div>
            </div>
            <div class="card-body">
                <h3 id="title-${book.id}" class="card-title">${highlight(book.title, 'title')}</h3>
                <p class="card-author">${highlight(book.author, 'author')}</p>
                <div class="card-meta">
                    <span class="card-rating" aria-label="Rating: ${book.rating} out of 10">⭐ ${book.rating || 'N/A'}</span>
                    <span class="card-status ${statusClass}">${book.status}</span>
                </div>
            </div>
        </div>
    `;
};

/**
 * Renders the full list of books to the DOM.
 * @param {Array<Object>} books The array of book objects to render.
 * @param {Array<Object>} searchResults Array containing search results with match details.
 */
export const renderBooks = (books, searchResults = []) => {
    DOMElements.bookList.innerHTML = '';
    
    const searchMap = new Map(searchResults.map(r => [r.id, r.matchedFields]));

    if (books.length === 0) {
        DOMElements.emptyState.classList.remove('hidden');
        return;
    } else {
        DOMElements.emptyState.classList.add('hidden');
    }

    books.forEach((book, index) => {
        const matchedFields = searchMap.get(book.id) || [];
        const cardHtml = createBookCard(book, matchedFields);
        DOMElements.bookList.insertAdjacentHTML('beforeend', cardHtml);
        
        // Apply staggering animation delay
        const card = DOMElements.bookList.lastElementChild;
        card.style.animationDelay = `${index * 0.05}s`;
    });
};

/**
 * Updates the dashboard statistics based on the current book list.
 * @param {Array<Object>} books The array of all book objects.
 */
export const updateDashboard = (books) => {
    const total = books.length;
    const reading = books.filter(b => b.status === 'Reading').length;
    const favorites = books.filter(b => b.isFavorite).length;
    const borrowed = books.filter(b => b.history && b.history.some(h => !h.returnDate)).length;

    DOMElements.statTotal.textContent = total;
    DOMElements.statReading.textContent = reading;
    DOMElements.statFavorites.textContent = favorites;
    DOMElements.statBorrowed.textContent = borrowed;
};

/**
 * Renders the genre filter chips.
 * @param {Array<string>} allGenres An array of all unique genres.
 * @param {Array<string>} activeGenres The array of currently active genres.
 * @param {function} filterHandler The function to call when a chip is clicked.
 */
export const renderGenreFilters = (allGenres, activeGenres, filterHandler) => {
    DOMElements.genreFilterChips.innerHTML = '';

    // 'All Genres' chip
    const allChip = document.createElement('button');
    allChip.className = `filter-chip ${activeGenres.length === 0 ? 'active' : ''}`;
    allChip.textContent = 'All Genres';
    allChip.setAttribute('data-genre', 'all');
    allChip.addEventListener('click', () => filterHandler('all'));
    DOMElements.genreFilterChips.appendChild(allChip);

    // Individual Genre chips
    allGenres.forEach(genre => {
        const chip = document.createElement('button');
        const isActive = activeGenres.includes(genre);
        chip.className = `filter-chip ${isActive ? 'active' : ''}`;
        chip.textContent = genre;
        chip.setAttribute('data-genre', genre);
        chip.addEventListener('click', () => filterHandler(genre));
        DOMElements.genreFilterChips.appendChild(chip);
    });
};

// --- Modal Management ---

/**
 * Shows a modal and manages accessibility.
 * @param {HTMLElement} modalElement The modal to show.
 */
export const showModal = (modalElement) => {
    currentModal = modalElement;
    DOMElements.modalOverlay.classList.remove('hidden');
    DOMElements.modalOverlay.setAttribute('aria-hidden', 'false');
    
    // Animate modal in (CSS transition handles this)
    modalElement.classList.add('visible');
    
    // Focus management for accessibility (trapping focus is handled in app.js)
    const focusableElements = modalElement.querySelectorAll('input, button, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (focusableElements.length > 0) {
        focusableElements[0].focus();
    }
};

/**
 * Hides the current modal and restores focus.
 */
export const hideModal = () => {
    if (!currentModal) return;

    // Animate modal out
    currentModal.classList.remove('visible');

    // Wait for the animation to complete before hiding the overlay
    setTimeout(() => {
        DOMElements.modalOverlay.classList.add('hidden');
        DOMElements.modalOverlay.setAttribute('aria-hidden', 'true');
        
        // Clean up: reset forms and history
        if (currentModal === DOMElements.bookModal) {
            DOMElements.bookForm.reset();
            DOMElements.deleteBookBtn.classList.add('hidden');
        }
        
        // Clear dynamically injected content
        if (currentModal === DOMElements.detailModal) {
            DOMElements.detailModal.innerHTML = '';
        }
        
        if (currentModal === DOMElements.borrowModal) {
            // Reset borrow/return state
            document.getElementById('borrow-form').classList.remove('hidden');
            document.getElementById('return-form').classList.add('hidden');
            document.getElementById('borrow-form').reset();
            document.getElementById('return-form').reset();
        }

        currentModal = null;
    }, 300); // Match CSS transition time
};

/**
 * Prepares and shows the New/Edit Book Modal.
 * @param {Object} book The book object for editing, or null for new book.
 */
export const setupBookModal = (book = null) => {
    if (book) {
        DOMElements.modalTitle.textContent = 'Edit Book';
        // Pre-fill form
        document.getElementById('title').value = book.title || '';
        document.getElementById('author').value = book.author || '';
        document.getElementById('isbn').value = book.isbn || '';
        document.getElementById('year').value = book.year || '';
        document.getElementById('pages').value = book.pages || '';
        document.getElementById('genres').value = book.genres ? book.genres.join(', ') : '';
        document.getElementById('cover-url').value = book.coverUrl || '';
        document.getElementById('description').value = book.description || '';
        document.getElementById('rating').value = book.rating || '';
        document.getElementById('status').value = book.status || 'To Read';
        DOMElements.bookForm.setAttribute('data-book-id', book.id);
        DOMElements.deleteBookBtn.classList.remove('hidden');
    } else {
        DOMElements.modalTitle.textContent = 'Add New Book';
        DOMElements.bookForm.reset();
        DOMElements.bookForm.removeAttribute('data-book-id');
        DOMElements.deleteBookBtn.classList.add('hidden');
    }

    showModal(DOMElements.bookModal);
};

/**
 * Renders the detail view for a book into the detail modal.
 * @param {Object} book The book object.
 * @param {Function} borrowHandler Function to handle borrow button click.
 * @param {Function} editHandler Function to handle edit button click.
 */
export const renderDetailModal = (book, borrowHandler, editHandler) => {
    const isBorrowed = book.history && book.history.some(h => !h.returnDate);
    const coverUrl = book.coverUrl || 'assets/images/placeholder.jpg';
    
    // History List HTML
    const historyListHTML = book.history && book.history.length > 0
        ? book.history.map(h => {
            const returned = h.returnDate ? 'returned' : 'currently out';
            const returnDate = h.returnDate ? formatHumanDate(h.returnDate) : 'N/A';
            const statusClass = h.returnDate ? 'returned' : 'borrowed';
            return `
                <li class="history-item ${statusClass}">
                    <strong>${h.borrowerName}</strong>
                    <span>Borrowed: ${formatHumanDate(h.borrowDate)}</span>
                    <span>Due: ${formatHumanDate(h.dueDate)}</span>
                    <span>Returned: ${returnDate}</span>
                </li>
            `;
        }).join('')
        : '<p>No lending history recorded.</p>';

    DOMElements.detailModal.innerHTML = `
        <h2 id="detail-title" class="modal-title">${book.title}</h2>
        <div class="detail-content-grid">
            <div class="detail-image">
                <img src="${coverUrl}" alt="Cover image for ${book.title}" class="detail-cover" onerror="this.onerror=null;this.src='assets/images/placeholder.jpg';">
                <p class="card-status detail-status ${`status-${book.status.replace(/\s/g, '-')}`}" style="text-align:center; margin-top:1rem;">${book.status}</p>
            </div>
            <div class="detail-info">
                <p class="card-author" style="font-size:1.2rem; margin-bottom:1.5rem;">by **${book.author}**</p>
                
                <p>${book.description || 'No description provided.'}</p>
                
                <div class="detail-meta">
                    <span>**Rating:** ${book.rating || 'N/A'} / 10</span>
                    <span>**Year:** ${book.year || 'N/A'}</span>
                    <span>**Pages:** ${book.pages || 'N/A'}</span>
                    <span>**ISBN:** ${book.isbn || 'N/A'}</span>
                    <span>**Genres:** ${book.genres && book.genres.length > 0 ? book.genres.join(', ') : 'N/A'}</span>
                </div>
            </div>

            <div class="history-section">
                <h3>Lending History</h3>
                <div class="modal-actions" style="justify-content: flex-start; border-top:none; margin-top:0;">
                    <button id="detail-borrow-btn" class="primary-btn" data-id="${book.id}">
                        ${isBorrowed ? 'Manage Lending' : 'Lend Book'}
                    </button>
                    <button id="detail-export-csv-btn" class="secondary-btn" data-id="${book.id}">Export History (CSV)</button>
                    <button id="detail-edit-btn" class="secondary-btn" data-id="${book.id}">Edit Book</button>
                </div>
                <ul class="history-list">
                    ${historyListHTML}
                </ul>
            </div>
        </div>
        <div class="modal-actions">
            <button type="button" class="primary-btn close-modal-btn">Close</button>
        </div>
    `;

    // Attach handlers
    document.getElementById('detail-borrow-btn').addEventListener('click', () => {
        hideModal();
        borrowHandler(book.id);
    });
    document.getElementById('detail-export-csv-btn').addEventListener('click', (e) => {
        // Find the book from the global state (handled in app.js)
        // This is where you might trigger a custom event or call a global function
    });
    document.getElementById('detail-edit-btn').addEventListener('click', () => {
        hideModal();
        editHandler(book);
    });

    showModal(DOMElements.detailModal);
};

/**
 * Prepares and shows the Borrow/Return Modal.
 * @param {Object} book The book object.
 * @param {Function} lendHandler Function to handle lending submission.
 * @param {Function} returnHandler Function to handle return submission.
 */
export const setupBorrowModal = (book, lendHandler, returnHandler) => {
    const borrowForm = document.getElementById('borrow-form');
    const returnForm = document.getElementById('return-form');
    const returnBookBtn = document.getElementById('return-book-btn');
    const today = formatDateInput(new Date());

    document.getElementById('borrow-book-id').value = book.id;
    document.getElementById('borrow-date').value = today;
    document.getElementById('return-date').value = today;

    const currentBorrow = book.history && book.history.find(h => !h.returnDate);

    if (currentBorrow) {
        // Return View
        document.getElementById('current-borrower-name').textContent = currentBorrow.borrowerName;
        borrowForm.classList.add('hidden');
        returnForm.classList.remove('hidden');

        // Remove old handler to prevent duplicates
        returnBookBtn.replaceWith(returnBookBtn.cloneNode(true));
        document.getElementById('return-book-btn').addEventListener('click', () => {
            const returnDate = document.getElementById('return-date').value;
            if (returnDate) {
                returnHandler(book.id, currentBorrow.borrowerName, currentBorrow.borrowDate, returnDate);
            } else {
                alert('Please provide a return date.');
            }
        });
    } else {
        // Lend View
        borrowForm.classList.remove('hidden');
        returnForm.classList.add('hidden');

        // Remove old handler to prevent duplicates
        borrowForm.replaceWith(borrowForm.cloneNode(true));
        document.getElementById('borrow-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const data = Object.fromEntries(formData.entries());
            lendHandler(book.id, data['borrower-name'], data['borrow-date'], data['due-date']);
        });
    }

    showModal(DOMElements.borrowModal);
};


// --- Toast Notification ---

/**
 * Shows a toast notification, optionally with an undo action.
 * @param {string} message The message to display.
 * @param {function} undoCallback The function to execute on undo click (optional).
 */
export const showToast = (message, undoCallback = null) => {
    // Clear previous timeout and undo action
    clearTimeout(window.toastTimeout);
    undoAction = undoCallback;

    DOMElements.toastMessage.textContent = message;
    DOMElements.toastUndoBtn.classList.add('hidden');

    if (undoCallback) {
        DOMElements.toastUndoBtn.classList.remove('hidden');
        
        // Remove old handler to prevent duplicates
        DOMElements.toastUndoBtn.replaceWith(DOMElements.toastUndoBtn.cloneNode(true));
        DOMElements.toastUndoBtn = document.getElementById('toast-undo-btn');
        
        DOMElements.toastUndoBtn.addEventListener('click', () => {
            if (undoAction) {
                undoAction();
                hideToast();
            }
        });
    }

    DOMElements.toast.classList.add('visible');
    
    // Auto-hide after 5 seconds if not interacting
    window.toastTimeout = setTimeout(hideToast, 5000);
};

/**
 * Hides the toast notification.
 */
export const hideToast = () => {
    DOMElements.toast.classList.remove('visible');
    clearTimeout(window.toastTimeout);
};

// --- Accessibility & Dark Mode ---

/**
 * Toggles the dark mode class on the body.
 * @param {boolean} isDark True to activate dark mode, false for light.
 */
export const setDarkMode = (isDark) => {
    document.body.classList.toggle('dark-mode', isDark);
    const toggleIcon = document.querySelector('#dark-mode-toggle .icon-sun-moon');
    if (isDark) {
        toggleIcon.textContent = '☀️';
        document.getElementById('dark-mode-toggle').setAttribute('aria-label', 'Toggle Light Mode');
    } else {
        toggleIcon.textContent = '🌙';
        document.getElementById('dark-mode-toggle').setAttribute('aria-label', 'Toggle Dark Mode');
    }
};

/**
 * Clears the content and resets styles of the book list container.
 */
export const clearBookList = () => {
    DOMElements.bookList.innerHTML = '';
};

/**
 * Gets the currently active modal element (for focus trapping).
 * @returns {HTMLElement|null} The active modal element.
 */
export const getActiveModal = () => currentModal;