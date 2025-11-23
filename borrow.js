/**
 * Personal Library App - Borrowing Module
 * Author: Gemini
 * Description: Manages the lending history and CSV export functionality.
 * Dependencies: storage.js
 */

import { saveBook, getBookById } from './storage.js';

/**
 * Handles the lending of a book.
 * @param {string} bookId The ID of the book.
 * @param {string} borrowerName The name of the borrower.
 * @param {string} borrowDate The date the book was borrowed (YYYY-MM-DD).
 * @param {string} dueDate The date the book is due (YYYY-MM-DD).
 * @returns {Promise<Object>} The updated book object.
 */
export const lendBook = async (bookId, borrowerName, borrowDate, dueDate) => {
    const book = await getBookById(bookId);

    if (!book) throw new Error("Book not found for lending.");

    const newHistoryEntry = {
        id: Date.now(),
        borrowerName,
        borrowDate: new Date(borrowDate).toISOString(),
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        returnDate: null,
    };

    book.history = [...(book.history || []), newHistoryEntry];

    // Optionally update status to 'Borrowed' or similar if logic dictates
    // book.status = 'Borrowed'; 

    return await saveBook(book);
};

/**
 * Handles the returning of a borrowed book.
 * @param {string} bookId The ID of the book.
 * @param {string} borrowerName The borrower name (used to find the active loan).
 * @param {string} borrowDate The borrow date (used to find the active loan).
 * @param {string} returnDate The date the book was returned (YYYY-MM-DD).
 * @returns {Promise<Object>} The updated book object.
 */
export const returnBook = async (bookId, borrowerName, borrowDate, returnDate) => {
    const book = await getBookById(bookId);

    if (!book) throw new Error("Book not found for returning.");

    // Find the currently active loan (no returnDate) matching borrower/borrowDate
    const activeLoanIndex = book.history.findIndex(h => 
        !h.returnDate && 
        h.borrowerName === borrowerName && 
        h.borrowDate === borrowDate // Match ISO string dates
    );

    if (activeLoanIndex !== -1) {
        book.history[activeLoanIndex].returnDate = new Date(returnDate).toISOString();
        // book.status = 'Read'; // Example: automatically update status upon return
    } else {
        throw new Error("Active loan record not found for this book/borrower.");
    }

    return await saveBook(book);
};

/**
 * Exports the lending history of a single book as a CSV file.
 * @param {Object} book The book object.
 */
export const exportBookHistoryAsCSV = (book) => {
    const history = book.history || [];
    if (history.length === 0) {
        alert(`No lending history to export for "${book.title}".`);
        return;
    }
    
    const csvRows = [];
    const headers = ['Title', 'Author', 'BorrowerName', 'BorrowDate', 'DueDate', 'ReturnDate'];
    csvRows.push(headers.join(','));

    history.forEach(h => {
        const row = [
            `"${book.title.replace(/"/g, '""')}"`, // Handle quotes
            `"${book.author.replace(/"/g, '""')}"`,
            `"${h.borrowerName.replace(/"/g, '""')}"`,
            `"${new Date(h.borrowDate).toLocaleDateString()}"`,
            `"${h.dueDate ? new Date(h.dueDate).toLocaleDateString() : 'N/A'}"`,
            `"${h.returnDate ? new Date(h.returnDate).toLocaleDateString() : 'OUT'}"`
        ];
        csvRows.push(row.join(','));
    });

    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });

    // Create a temporary link element to trigger the download
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `${book.title.replace(/[^a-z0-9]/gi, '_')}_history.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};