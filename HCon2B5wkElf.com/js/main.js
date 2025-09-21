/**
 * AdobeStocksy - Main JavaScript File
 * Handles client-side functionality for the application
 */

// Global loading state management
const loading = {
  show: function(message = 'Processing your request...') {
    const loadingOverlay = document.getElementById('globalLoading');
    if (loadingOverlay) {
      const loadingText = loadingOverlay.querySelector('.loading-text');
      if (loadingText) {
        loadingText.textContent = message;
      }
      loadingOverlay.classList.add('active');
    }
    document.body.style.overflow = 'hidden';
  },
  
  hide: function() {
    const loadingOverlay = document.getElementById('globalLoading');
    if (loadingOverlay) {
      loadingOverlay.classList.remove('active');
    }
    document.body.style.overflow = '';
  }
};

document.addEventListener('DOMContentLoaded', function() {
  // Initialize Bootstrap tooltips
  const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
  tooltipTriggerList.map(function (tooltipTriggerEl) {
    return new bootstrap.Tooltip(tooltipTriggerEl);
  });
  
  // Initialize popovers
  const popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
  popoverTriggerList.map(function (popoverTriggerEl) {
    return new bootstrap.Popover(popoverTriggerEl);
  });
  
  // Flash message auto-hide
  const flashMessages = document.querySelectorAll('.alert:not(.alert-permanent)');
  flashMessages.forEach(function(message) {
    setTimeout(function() {
      message.classList.add('fade');
      setTimeout(function() {
        message.remove();
      }, 500);
    }, 5000);
  });
  
  // Handle image modal functionality
  const imageCards = document.querySelectorAll('.image-card');
  imageCards.forEach(function(card) {
    card.addEventListener('click', function() {
      const imageId = this.getAttribute('data-image-id');
      const imageTitle = this.getAttribute('data-image-title');
      const imageUrl = this.getAttribute('data-image-url');
      
      // Populate modal
      const modal = document.getElementById('imageDetailModal');
      if (modal) {
        modal.querySelector('.modal-title').textContent = imageTitle;
        modal.querySelector('.modal-image').src = imageUrl;
        modal.querySelector('.image-details-id').textContent = imageId;
        
        // Show modal
        const imageModal = new bootstrap.Modal(modal);
        imageModal.show();
      }
    });
  });
  
  // Handle search history toggles
  const historyToggles = document.querySelectorAll('.history-toggle');
  historyToggles.forEach(function(toggle) {
    toggle.addEventListener('click', function() {
      const historyList = document.getElementById('searchHistoryList');
      if (historyList) {
        historyList.classList.toggle('d-none');
        
        // Change icon
        const icon = this.querySelector('i');
        if (icon) {
          if (icon.classList.contains('fa-chevron-down')) {
            icon.classList.remove('fa-chevron-down');
            icon.classList.add('fa-chevron-up');
          } else {
            icon.classList.remove('fa-chevron-up');
            icon.classList.add('fa-chevron-down');
          }
        }
      }
    });
  });
  
  // Handle search form submissions
  const searchForm = document.getElementById('searchForm');
  if (searchForm) {
    searchForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      
      const searchInput = document.getElementById('searchQuery');
      if (!searchInput || !searchInput.value.trim()) return;
      
      const query = searchInput.value.trim();
      const searchResults = document.getElementById('searchResults');
      
      // Show loading states
      loading.show('Searching for images...');
      
      // Add loading class to search results container
      if (searchResults) {
        searchResults.classList.add('search-loading');
        searchResults.innerHTML = ''; // Clear previous results
      }
      
      try {
        // Add a small delay to show loading state (minimum 500ms for better UX)
        const [response] = await Promise.all([
          fetch(`/api/search?q=${encodeURIComponent(query)}`),
          new Promise(resolve => setTimeout(resolve, 500)) // Minimum loading time
        ]);
        
        const data = await response.json();
        console.log('API Response:', data); // Debug log
        
        // Handle error responses
        if (!response.ok || (data && data.success === false)) {
          // If we have a specific error message from the API, use it
          const errorMessage = data.message || 'Search failed. Please try again.';
          
          if (response.status === 401) {
            // Unauthorized - redirect to login
            window.location.href = '/login';
            return;
          }
          
          if (response.status === 403 || data.error === 'Insufficient search credits') {
            // Out of searches
            searchResults.innerHTML = `
              <div class="col-12 text-center">
                <div class="alert alert-warning">
                  <h4><i class="fas fa-exclamation-triangle"></i> No Searches Left</h4>
                  <p>${errorMessage} ${data.isPremium ? '' : 'Upgrade to premium for more searches!'}</p>
                  ${data.isPremium ? '' : '<a href="/dashboard" class="btn btn-warning">Upgrade Now</a>'}
                </div>
              </div>
            `;
            return;
          }
          
          // Other errors
          searchResults.innerHTML = `
            <div class="col-12 text-center">
              <div class="alert alert-danger">
                <h4><i class="fas fa-exclamation-circle"></i> Search Error</h4>
                <p>${data.error || 'An unexpected error occurred.'}</p>
              </div>
            </div>
          `;
          return;
        }
        
        // Handle the response data
        let results = [];
        let remainingSearches = 0;
        
        // Extract results and remaining searches from the response
        if (data && data.success && Array.isArray(data.results)) {
          results = data.results;
          remainingSearches = data.remainingSearches || 0;
        } else if (Array.isArray(data)) {
          // Fallback if response is directly an array
          results = data;
        } else if (data && data.files) {
          // Fallback for files property
          results = data.files;
        }
        
        // Debug log the results
        console.log('Search results:', results);
        
        // Display the results
        if (results && results.length > 0) {
          try {
            displaySearchResults(results, searchResults);
          } catch (error) {
            console.error('Error displaying search results:', error);
            searchResults.innerHTML = `
              <div class="col-12 text-center">
                <div class="alert alert-danger">
                  <i class="fas fa-exclamation-triangle"></i> Error displaying results. Please try again.
                </div>
              </div>`;
          }
        } else {
          searchResults.innerHTML = `
            <div class="col-12 text-center">
              <div class="alert alert-info">
                <i class="fas fa-info-circle"></i> No results found ${query ? 'for "' + query + '"' : ''}. Try a different search term.
              </div>
            </div>`;
        }
        
        // Update remaining searches display
        if (remainingSearches !== undefined) {
          updateRemainingSearches(remainingSearches);
        }
        
        // Remove loading state and class
        loading.hide();
        if (searchResults) {
          searchResults.classList.remove('search-loading');
        }
        
      } catch (error) {
        console.error('Search error:', error);
        loading.hide();
        
        if (searchResults) {
          searchResults.classList.remove('search-loading');
          searchResults.innerHTML = `
            <div class="col-12 text-center">
              <div class="alert alert-danger">
                <h4><i class="fas fa-exclamation-circle"></i> Search Error</h4>
                <p>${error.message || 'An unexpected error occurred. Please try again later.'}</p>
                <button class="btn btn-outline-primary btn-sm mt-2" onclick="window.location.reload()">
                  <i class="fas fa-sync-alt me-1"></i> Try Again
                </button>
              </div>
            </div>
          `;
        }
      }
    });
  }
});

/**
 * Display search results in the specified container
 * 
 * @param {Array} results - Array of search result objects
 * @param {HTMLElement} container - Container element to display results in
 */
function displaySearchResults(results, container) {
  if (!container) {
    console.error('No container element provided to displaySearchResults');
    return;
  }
  
  // Clear container
  container.innerHTML = '';
  
  // Ensure results is an array and has items
  if (!Array.isArray(results) || results.length === 0) {
    container.innerHTML = `
      <div class="col-12 text-center">
        <div class="alert alert-info">
          <i class="fas fa-info-circle"></i> No results found. Try a different search term.
        </div>
      </div>`;
    return;
  }
  
  // Create result grid
  results.forEach(image => {
    // Ensure image has required properties
    if (!image || !image.thumbnail) {
      console.warn('Skipping invalid image:', image);
      return;
    }
    
    try {
      const col = document.createElement('div');
      col.className = 'col-md-4 col-lg-3 mb-4';
      
      // Sanitize and escape HTML in strings
      const safeTitle = String(image.title || '').replace(/[&<>"']/g, 
        tag => ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        }[tag] || tag));
      
      const safeCategory = String(image.category || 'Uncategorized').replace(/[&<>"']/g, 
        tag => ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        }[tag] || tag));
      
      const safeCreator = String(image.creator_name || 'Unknown').replace(/[&<>"']/g, 
        tag => ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        }[tag] || tag));
      
      col.innerHTML = `
        <div class="card h-100 image-card" 
             data-image-id="${String(image.id || '').replace(/"/g, '&quot;')}"
             data-image-title="${safeTitle}"
             data-image-url="${String(image.thumbnail || '').replace(/"/g, '&quot;')}">
          <img src="${String(image.thumbnail || '').replace(/"/g, '&quot;')}" 
               class="card-img-top" 
               alt="${safeTitle}" 
               loading="lazy"
               onerror="this.onerror=null;this.src='/images/placeholder.jpg';">
          <div class="card-body">
            <h5 class="card-title text-truncate">${safeTitle}</h5>
            <p class="card-text small">
              <i class="fas fa-download"></i> ${(image.nb_downloads || 0).toLocaleString()} downloads<br>
              <i class="fas fa-tag"></i> ${safeCategory}
            </p>
          </div>
          <div class="card-footer bg-white">
            <small class="text-muted">By: ${safeCreator}</small>
          </div>
        </div>
      `;
    
    container.appendChild(col);
  });
  
  // Re-initialize image modals for newly created cards
  const imageCards = document.querySelectorAll('.image-card');
  imageCards.forEach(function(card) {
    card.addEventListener('click', function() {
      const imageId = this.getAttribute('data-image-id');
      const imageTitle = this.getAttribute('data-image-title') || 'Image';
      const imageUrl = this.getAttribute('data-image-url');
      
      if (!imageUrl) return; // Don't open modal if no image URL
      
      // Populate modal
      const modal = document.getElementById('imageDetailModal');
      if (modal) {
        const modalTitle = modal.querySelector('.modal-title');
        if (modalTitle) modalTitle.textContent = imageTitle;
        modal.querySelector('.modal-image').src = imageUrl;
        modal.querySelector('.image-details-id').textContent = imageId;
        
        // Show modal
        const imageModal = new bootstrap.Modal(modal);
        imageModal.show();
      }
    });
  });
}

/**
 * Update the remaining searches count in the UI
 * @param {number} [count] - Optional count to update to directly
 */
function updateRemainingSearches(count) {
  const remainingSearchesEl = document.getElementById('remainingSearches');
  const searchCounter = document.getElementById('searchCounter');
  
  if (count !== undefined) {
    // Update the count directly if provided
    if (remainingSearchesEl) {
      remainingSearchesEl.textContent = count;
    }
    if (searchCounter) {
      searchCounter.textContent = `Searches left: ${count}`;
    }
  } else {
    // Otherwise, fetch from server
    fetch('/api/user/remaining-searches')
      .then(response => response.json())
      .then(data => {
        if (data.remainingSearches !== undefined) {
          if (remainingSearchesEl) {
            remainingSearchesEl.textContent = data.remainingSearches;
          }
          if (searchCounter) {
            searchCounter.textContent = `Searches left: ${data.remainingSearches}`;
          }
        }
      })
      .catch(error => {
        console.error('Error fetching remaining searches:', error);
      });
  }
}
