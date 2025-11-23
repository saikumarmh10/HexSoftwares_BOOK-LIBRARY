/**
 * Personal Library App - Storage Module
 * Author: Gemini
 * Description: Handles all data persistence using IndexedDB (for core data)
 * and localStorage (for app settings).
 * Dependencies: utils.js
 */

import { generateUniqueId } from './utils.js';

const DB_NAME = 'PersonalLibraryDB';
const DB_VERSION = 1;
const STORE_NAME = 'books';
const SETTINGS_KEY = 'libraryAppSettings';

let db;

/**
 * Opens and initializes the IndexedDB database.
 * @returns {Promise<IDBDatabase>} The IndexedDB instance.
 */
const openDB = () => {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            db = event.target.result;
            // Create the object store if it doesn't exist
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                // KeyPath is 'id', autoIncrement is false (we generate the ID)
                const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
                // Create indexes for searching and sorting
                store.createIndex('title', 'title', { unique: false });
                store.createIndex('author', 'author', { unique: false });
                store.createIndex('year', 'year', { unique: false });
                store.createIndex('rating', 'rating', { unique: false });
            }
        };

        request.onsuccess = (event) => {
            db = event.target.result;
            resolve(db);
        };

        request.onerror = (event) => {
            console.error("IndexedDB error:", event.target.error);
            reject(event.target.error);
        };
    });
};

/**
 * Gets a transaction on the object store.
 * @param {string} mode 'readonly' or 'readwrite'.
 * @returns {IDBObjectStore} The object store instance.
 */
const getStore = (mode) => {
    if (!db) throw new Error("Database not initialized. Call openDB first.");
    const transaction = db.transaction(STORE_NAME, mode);
    return transaction.objectStore(STORE_NAME);
};

// --- Core Data (IndexedDB) Operations ---

/**
 * Retrieves all books from IndexedDB.
 * @returns {Promise<Array<Object>>} A promise that resolves with an array of books.
 */
export const getAllBooks = async () => {
    await openDB();
    return new Promise((resolve, reject) => {
        const store = getStore('readonly');
        const request = store.getAll();

        request.onsuccess = () => resolve(request.result);
        request.onerror = (event) => reject(event.target.error);
    });
};

/**
 * Saves a book (either new or existing) to IndexedDB.
 * @param {Object} bookData The book object to save.
 * @returns {Promise<Object>} A promise that resolves with the saved book object.
 */
export const saveBook = async (bookData) => {
    await openDB();
    return new Promise((resolve, reject) => {
        const isNew = !bookData.id;
        const book = { 
            ...bookData,
            id: bookData.id || generateUniqueId(), // Assign ID if new
            history: bookData.history || [] // Ensure history array exists
        };

        const store = getStore('readwrite');
        // If it's an update, we put it. If it's new, we add (though put works for both)
        const request = store.put(book); 

        request.onsuccess = () => resolve(book);
        request.onerror = (event) => reject(event.target.error);
    });
};

/**
 * Deletes a book by its ID from IndexedDB.
 * @param {string} id The ID of the book to delete.
 * @returns {Promise<void>} A promise that resolves on successful deletion.
 */
export const deleteBook = async (id) => {
    await openDB();
    return new Promise((resolve, reject) => {
        const store = getStore('readwrite');
        const request = store.delete(id);

        request.onsuccess = () => resolve();
        request.onerror = (event) => reject(event.target.error);
    });
};

/**
 * Retrieves a single book by ID.
 * @param {string} id The ID of the book.
 * @returns {Promise<Object>} A promise that resolves with the book object.
 */
export const getBookById = async (id) => {
    await openDB();
    return new Promise((resolve, reject) => {
        const store = getStore('readonly');
        const request = store.get(id);

        request.onsuccess = () => resolve(request.result);
        request.onerror = (event) => reject(event.target.error);
    });
};

/**
 * Deletes all data from the books object store.
 * @returns {Promise<void>}
 */
export const clearAllBooks = async () => {
    await openDB();
    return new Promise((resolve, reject) => {
        const store = getStore('readwrite');
        const request = store.clear();

        request.onsuccess = () => resolve();
        request.onerror = (event) => reject(event.target.error);
    });
};


// --- Data Backup (JSON Import/Export) ---

/**
 * Exports all book data to a JSON string.
 * @returns {Promise<string>} JSON string of all books.
 */
export const exportDataToJson = async () => {
    const books = await getAllBooks();
    // Exclude IndexedDB metadata if any, just export the clean book array
    return JSON.stringify(books, null, 2); 
};

/**
 * Imports books from a JSON string, replacing the current catalog.
 * @param {string} jsonString The JSON data to import.
 * @returns {Promise<Array<Object>>} A promise that resolves with the imported books.
 */
export const importDataFromJson = async (jsonString) => {
    await openDB();
    let booksToImport;
    try {
        booksToImport = JSON.parse(jsonString);
        if (!Array.isArray(booksToImport)) {
            throw new Error("Imported JSON must be an array of book objects.");
        }
    } catch (e) {
        console.error("Failed to parse imported JSON:", e);
        throw new Error("Invalid JSON format.");
    }

    // Clear existing data and start a new transaction for import
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        
        const clearRequest = store.clear();
        
        clearRequest.onsuccess = () => {
            const promises = booksToImport.map(book => {
                // Ensure IDs are present or generated for a clean import
                book.id = book.id || generateUniqueId();
                // Put returns an IDBRequest, we track success/error
                return new Promise((res, rej) => {
                    const req = store.put(book);
                    req.onsuccess = () => res(book);
                    req.onerror = (event) => rej(event.target.error);
                });
            });

            // Wait for all puts to complete
            Promise.all(promises)
                .then(() => resolve(booksToImport))
                .catch(reject);
        };
        clearRequest.onerror = (event) => reject(event.target.error);
    });
};


// --- App Settings (localStorage) Operations ---

/**
 * Retrieves application settings from localStorage.
 * @returns {Object} The settings object or defaults.
 */
export const getSettings = () => {
    try {
        const settings = localStorage.getItem(SETTINGS_KEY);
        return settings ? JSON.parse(settings) : { darkMode: false };
    } catch (e) {
        console.error("Error reading settings from localStorage:", e);
        return { darkMode: false }; // Return safe defaults on error
    }
};

/**
 * Saves application settings to localStorage.
 * @param {Object} settings The settings object to save.
 */
export const saveSettings = (settings) => {
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (e) {
        console.error("Error saving settings to localStorage:", e);
    }
};