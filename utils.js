/**
 * Personal Library App - Utility Functions
 * Author: Gemini
 * Description: Provides reusable helper functions like debouncing.
 * Dependencies: None
 */

/**
 * Creates a debounced function that delays invoking func until after wait milliseconds
 * have elapsed since the last time the debounced function was invoked.
 * @param {function} func The function to debounce.
 * @param {number} wait The number of milliseconds to delay.
 * @returns {function} The new debounced function.
 */
export const debounce = (func, wait) => {
    let timeout;
    return function(...args) {
        const context = this;
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(context, args), wait);
    };
};

/**
 * Utility to format a Date object or ISO string into a YYYY-MM-DD string.
 * @param {string | Date} dateInput The date string or object.
 * @returns {string} The formatted date string (YYYY-MM-DD).
 */
export const formatDateInput = (dateInput) => {
    if (!dateInput) return '';
    const date = new Date(dateInput);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

/**
 * Converts a date string or object to a human-readable format.
 * @param {string | Date} dateInput The date string or object.
 * @returns {string} The formatted date string (e.g., Nov 23, 2025).
 */
export const formatHumanDate = (dateInput) => {
    if (!dateInput) return 'N/A';
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateInput).toLocaleDateString(undefined, options);
};

/**
 * Generates a unique ID (based on current timestamp and random number).
 * @returns {string} A unique ID.
 */
export const generateUniqueId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
};