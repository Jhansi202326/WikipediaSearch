/* =============================================
   Wikipedia Search App - JavaScript (Google-style)
   =============================================
   Features:
   - Google-like home page with centered search
   - Live autocomplete suggestions while typing
   - Results displayed as a list (like Google)
   - Page transitions between home & results
   ============================================= */

// --- DOM References ---
const homePage = document.getElementById('homePage');
const resultsPage = document.getElementById('resultsPage');
const searchFormHome = document.getElementById('searchFormHome');
const searchInputHome = document.getElementById('searchInputHome');
const searchBtnHome = document.getElementById('searchBtnHome');
const luckyBtn = document.getElementById('luckyBtn');
const clearBtnHome = document.getElementById('clearBtnHome');
const validationMsgHome = document.getElementById('validationMsgHome');
const autocompleteDropdown = document.getElementById('autocompleteDropdown');
const suggestionList = document.getElementById('suggestionList');

const searchFormResults = document.getElementById('searchFormResults');
const searchInputResults = document.getElementById('searchInputResults');
const clearBtnResults = document.getElementById('clearBtnResults');
const logoLinkResults = document.getElementById('logoLinkResults');
const resultsList = document.getElementById('resultsList');
const loadingSection = document.getElementById('loadingSection');
const messageSection = document.getElementById('messageSection');
const messageIcon = document.getElementById('messageIcon');
const messageText = document.getElementById('messageText');
const resultsCount = document.getElementById('resultsCount');
const appFooter = document.getElementById('appFooter');

// --- Constants ---
const WIKI_API_BASE = 'https://en.wikipedia.org/w/api.php';
const RESULTS_COUNT = 10;
const AUTOCOMPLETE_COUNT = 6;
const AUTOCOMPLETE_DELAY = 300; // ms debounce

// --- Utility Functions ---

/** Show an element */
function show(el) {
    el.classList.remove('d-none');
}

/** Hide an element */
function hide(el) {
    el.classList.add('d-none');
}

/** Escape HTML to prevent XSS */
function escapeHTML(str) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
}

/** Debounce helper - delays execution until user stops typing */
function debounce(fn, delay) {
    let timer;
    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
    };
}

// --- Page Navigation ---

/** Switch to results page */
function showResultsPage() {
    hide(homePage);
    show(resultsPage);
    show(appFooter);
}

/** Switch back to home page */
function showHomePage() {
    show(homePage);
    hide(resultsPage);
    hide(loadingSection);
    hide(messageSection);
    resultsList.innerHTML = '';
    searchInputHome.value = '';
    searchInputHome.focus();
    hideClearBtn(clearBtnHome);
}

// --- Clear Button Logic ---

function showClearBtn(btn) { show(btn); }
function hideClearBtn(btn) { hide(btn); }

// --- Autocomplete ---

/** Fetch autocomplete suggestions from Wikipedia opensearch */
async function fetchSuggestions(query) {
    if (!query || query.trim().length < 2) {
        hideAutocomplete();
        return;
    }

    const params = new URLSearchParams({
        action: 'opensearch',
        search: query.trim(),
        limit: AUTOCOMPLETE_COUNT,
        namespace: '0',
        format: 'json',
        origin: '*',
    });

    try {
        const response = await fetch(`${WIKI_API_BASE}?${params}`);
        if (!response.ok) return;
        const data = await response.json();

        const titles = data[1] || [];
        const descriptions = data[2] || [];

        if (titles.length === 0) {
            hideAutocomplete();
            return;
        }

        renderAutocomplete(titles, descriptions);
    } catch (err) {
        hideAutocomplete();
    }
}

/** Render autocomplete dropdown */
function renderAutocomplete(titles, descriptions) {
    suggestionList.innerHTML = '';

    titles.forEach((title, i) => {
        const li = document.createElement('li');
        li.setAttribute('role', 'option');
        li.innerHTML = `
            <i class="bi bi-search"></i>
            <span>
                <span class="suggestion-title">${escapeHTML(title)}</span>
                ${descriptions[i] ? `<span class="suggestion-desc"> — ${escapeHTML(descriptions[i])}</span>` : ''}
            </span>
        `;
        li.addEventListener('click', () => {
            searchInputHome.value = title;
            hideAutocomplete();
            performSearch(title);
        });
        suggestionList.appendChild(li);
    });

    show(autocompleteDropdown);
}

/** Hide autocomplete dropdown */
function hideAutocomplete() {
    hide(autocompleteDropdown);
    suggestionList.innerHTML = '';
}

// --- Debounced autocomplete trigger ---
const debouncedAutocomplete = debounce(fetchSuggestions, AUTOCOMPLETE_DELAY);

// --- Search API ---

/** Fetch Wikipedia search results */
async function fetchResults(query) {
    const params = new URLSearchParams({
        action: 'opensearch',
        search: query,
        limit: RESULTS_COUNT,
        namespace: '0',
        format: 'json',
        origin: '*',
    });

    const response = await fetch(`${WIKI_API_BASE}?${params}`);
    if (!response.ok) throw new Error(`API error: ${response.status}`);

    const data = await response.json();
    const titles = data[1] || [];
    const descriptions = data[2] || [];
    const urls = data[3] || [];

    return titles.map((title, i) => ({
        title,
        description: descriptions[i] || 'No description available.',
        url: urls[i] || '#',
    }));
}

// --- Render Google-style Results ---

/** Render results as Google-style list items */
function renderResults(results, query) {
    resultsList.innerHTML = '';
    resultsCount.textContent = `About ${results.length} results for "${escapeHTML(query)}"`;

    results.forEach((result) => {
        const item = document.createElement('div');
        item.className = 'result-item';

        // Build a short display URL from the full URL
        let displayUrl = result.url;
        try {
            const urlObj = new URL(result.url);
            displayUrl = urlObj.hostname + urlObj.pathname;
        } catch (e) { /* keep original */ }

        // Highlight the search query in the snippet
        let snippet = escapeHTML(result.description);
        const queryWords = query.trim().split(/\s+/);
        queryWords.forEach(word => {
            if (word.length > 2) {
                const regex = new RegExp(`(${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
                snippet = snippet.replace(regex, '<b>$1</b>');
            }
        });

        item.innerHTML = `
            <div class="result-url-row">
                <div class="result-favicon">
                    <i class="bi bi-globe2"></i>
                </div>
                <div class="result-url-info">
                    <span class="result-site-name">Wikipedia</span>
                    <span class="result-url">${escapeHTML(displayUrl)}</span>
                </div>
            </div>
            <h3 class="result-title">
                <a href="${result.url}" target="_blank" rel="noopener noreferrer">
                    ${escapeHTML(result.title)}
                </a>
            </h3>
            <p class="result-snippet">${snippet}</p>
        `;

        resultsList.appendChild(item);
    });
}

// --- Loading & Message Helpers ---

function showLoading() {
    show(loadingSection);
    hide(messageSection);
    resultsList.innerHTML = '';
    hide(resultsCount);
}

function hideLoading() {
    hide(loadingSection);
}

function showMessage(text, iconClass = 'bi-info-circle') {
    messageText.textContent = text;
    messageIcon.className = iconClass;
    show(messageSection);
    hide(resultsCount);
}

// --- Main Search Handler ---

async function performSearch(query) {
    if (!query || !query.trim()) {
        show(validationMsgHome);
        searchInputHome.focus();
        return;
    }
    hide(validationMsgHome);
    hideAutocomplete();

    // Navigate to results page
    showResultsPage();
    searchInputResults.value = query;
    showClearBtn(clearBtnResults);

    showLoading();

    try {
        const results = await fetchResults(query);
        hideLoading();

        if (results.length === 0) {
            showMessage(`No results found for "${query}". Try a different keyword.`, 'bi-emoji-frown');
            return;
        }

        show(resultsCount);
        renderResults(results, query);
    } catch (err) {
        console.error('Wikipedia API Error:', err);
        hideLoading();
        showMessage('Something went wrong. Please check your connection and try again.', 'bi-exclamation-triangle');
    }
}

// ==============================
// EVENT LISTENERS
// ==============================

// --- Home Page ---

// Form submit (Enter key)
searchFormHome.addEventListener('submit', (e) => {
    e.preventDefault();
    performSearch(searchInputHome.value);
});

// Search button click
searchBtnHome.addEventListener('click', () => {
    performSearch(searchInputHome.value);
});

// "I'm Feeling Lucky" - opens a random result
luckyBtn.addEventListener('click', async () => {
    const query = searchInputHome.value.trim();
    if (!query) {
        show(validationMsgHome);
        searchInputHome.focus();
        return;
    }
    hide(validationMsgHome);
    try {
        const results = await fetchResults(query);
        if (results.length > 0) {
            window.open(results[0].url, '_blank');
        }
    } catch (err) {
        performSearch(query);
    }
});

// Live autocomplete while typing
searchInputHome.addEventListener('input', () => {
    const val = searchInputHome.value;
    if (val.trim()) {
        showClearBtn(clearBtnHome);
        hide(validationMsgHome);
        debouncedAutocomplete(val);
    } else {
        hideClearBtn(clearBtnHome);
        hideAutocomplete();
    }
});

// Clear home search
clearBtnHome.addEventListener('click', () => {
    searchInputHome.value = '';
    hideClearBtn(clearBtnHome);
    hideAutocomplete();
    searchInputHome.focus();
});

// Close autocomplete on outside click
document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrapper')) {
        hideAutocomplete();
    }
});

// Keyboard navigation in autocomplete
searchInputHome.addEventListener('keydown', (e) => {
    const items = suggestionList.querySelectorAll('li');
    const active = suggestionList.querySelector('li.active');
    let index = Array.from(items).indexOf(active);

    if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (active) active.classList.remove('active');
        index = (index + 1) % items.length;
        items[index]?.classList.add('active');
        searchInputHome.value = items[index]?.querySelector('.suggestion-title')?.textContent || searchInputHome.value;
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (active) active.classList.remove('active');
        index = index <= 0 ? items.length - 1 : index - 1;
        items[index]?.classList.add('active');
        searchInputHome.value = items[index]?.querySelector('.suggestion-title')?.textContent || searchInputHome.value;
    } else if (e.key === 'Escape') {
        hideAutocomplete();
    }
});

// --- Results Page ---

// Results page form submit
searchFormResults.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = searchInputResults.value.trim();
    if (query) performSearch(query);
});

// Clear results search
clearBtnResults.addEventListener('click', () => {
    searchInputResults.value = '';
    hideClearBtn(clearBtnResults);
    searchInputResults.focus();
});

searchInputResults.addEventListener('input', () => {
    if (searchInputResults.value.trim()) {
        showClearBtn(clearBtnResults);
    } else {
        hideClearBtn(clearBtnResults);
    }
});

// Logo link goes back to home
logoLinkResults.addEventListener('click', (e) => {
    e.preventDefault();
    showHomePage();
});

// --- Init ---
window.addEventListener('DOMContentLoaded', () => {
    searchInputHome.focus();
    hide(appFooter);
});
