/**
 * Personal Library App - Search Module
 * Author: Gemini
 * Description: Implements live search logic with highlighting.
 * Dependencies: None
 */

/**
 * Performs a live search on the book catalog.
 * @param {Array<Object>} books The full array of book objects.
 * @param {string} searchTerm The current search term.
 * @returns {Array<Object>} Array of books that match the search term.
 */
export const liveSearch = (books, searchTerm) => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) {
        // No search term, return all books with an empty matchedFields list
        return books.map(book => ({ ...book, matchedFields: [] }));
    }

    const searchResults = [];

    for (const book of books) {
        const matchedFields = [];
        let isMatch = false;

        // Search in title
        if (book.title && book.title.toLowerCase().includes(term)) {
            matchedFields.push('title');
            isMatch = true;
        }

        // Search in author
        if (book.author && book.author.toLowerCase().includes(term)) {
            matchedFields.push('author');
            isMatch = true;
        }

        // Search in ISBN
        if (book.isbn && book.isbn.toLowerCase().includes(term)) {
            matchedFields.push('isbn');
            isMatch = true;
        }

        // Search in Genres (as a comma-separated string for simplicity in search)
        const genreString = (book.genres || []).join(', ').toLowerCase();
        if (genreString.includes(term)) {
             // We don't need to highlight genres in the card, but we track the match
            isMatch = true;
        }
        
        // Search in Description (optional, but good for completeness)
        if (book.description && book.description.toLowerCase().includes(term)) {
            matchedFields.push('description');
            isMatch = true;
        }


        if (isMatch) {
            searchResults.push({
                ...book,
                matchedFields: matchedFields // Pass back the fields to highlight
            });
        }
    }

    return searchResults;
};