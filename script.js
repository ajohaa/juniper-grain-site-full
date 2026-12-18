// =============================================================
// Juniper & Grain: Menu + Reviews
// =============================================================

const MENU_API =
  'https://script.google.com/macros/s/AKfycbwXROpVONbwGyXE_9OggCYznSzMSWdmvajZ4JmQVQFq8ysqLrsloKBpvd4NBo6dZESyzA/exec'
const REVIEWS_API =
  'https://script.google.com/macros/s/AKfycbzedOs63-zFCC-eED_FbozJoXQ-PFBDcYdy86-i9rpN49flOTLQIJY8kvvTH9MOPCVH/exec'

// ---- Menu elements ----
const statusMessage = document.getElementById('status')
const menuContainer = document.getElementById('menu')
const filterContainer = document.getElementById('filters')

// ---- Review elements ----
const reviewForm = document.getElementById('review-form')
const submitButton = document.getElementById('submit-button')
const reviewMessage = document.getElementById('message')
const reviewsBox = document.getElementById('reviews')
const reviewSummary = document.getElementById('summary')
const reviewSort = document.getElementById('review-sort')
let loadedReviews = []
const ratingPicker = document.querySelector('.rating-picker')
const ratingInput = document.getElementById('rating')
const howHeardSelect = document.getElementById('how-heard')
const otherHeardField = document.getElementById('other-heard-field')
const otherHeardInput = document.getElementById('other-heard')

if (howHeardSelect && otherHeardField && otherHeardInput) {
  howHeardSelect.addEventListener('change', function () {
    const showOther = howHeardSelect.value === 'Other'
    otherHeardField.hidden = !showOther
    otherHeardInput.required = showOther
    if (!showOther) otherHeardInput.value = ''
  })
}

const ratingMeanings = {
  1: "Didn't like it",
  2: 'Not great',
  3: 'It was OK',
  4: 'Really good',
  5: 'Loved it'
}

function selectRating (value) {
  if (!ratingPicker || !ratingInput) return
  const rating = Number(value)
  ratingInput.value = String(rating)
  ratingPicker.style.setProperty('--rating-position', ((rating - 0.5) * 20) + '%')
  ratingPicker.querySelectorAll('.rating-star').forEach(function (star) {
    const starRating = Number(star.dataset.rating)
    const selected = starRating === rating
    star.classList.toggle('is-lit', starRating <= rating)
    star.classList.toggle('is-selected', selected)
    star.setAttribute('aria-checked', String(selected))
  })
  const meaning = ratingPicker.querySelector('#rating-meaning')
  meaning.textContent = ratingMeanings[rating]
  meaning.classList.remove('is-animating')
  void meaning.offsetWidth
  meaning.classList.add('is-animating')
}

function resetRating () {
  if (!ratingPicker || !ratingInput) return
  ratingInput.value = ''
  ratingPicker.style.setProperty('--rating-position', '50%')
  ratingPicker.querySelectorAll('.rating-star').forEach(function (star) {
    star.classList.remove('is-lit', 'is-selected')
    star.setAttribute('aria-checked', 'false')
  })
  const meaning = ratingPicker.querySelector('#rating-meaning')
  meaning.textContent = 'Choose a star to rate your visit.'
  meaning.classList.remove('is-animating')
}

if (ratingPicker) {
  ratingPicker.querySelectorAll('.rating-star').forEach(function (star) {
    star.addEventListener('click', function () {
      selectRating(star.dataset.rating)
    })
    star.addEventListener('keydown', function (event) {
      const current = Number(star.dataset.rating)
      let next = current
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = Math.min(5, current + 1)
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = Math.max(1, current - 1)
      else return
      event.preventDefault()
      selectRating(next)
      ratingPicker.querySelector('[data-rating="' + next + '"]').focus()
    })
  })
}

let allItems = []

// =============================================================
// MENU
// =============================================================

async function loadMenu () {
  const response = await fetch(MENU_API)

  if (!response.ok) {
    throw new Error('HTTP ' + response.status)
  }

  const items = await response.json()
  if (!Array.isArray(items) || items.some(function (item) {
    return !item || typeof item.category !== 'string' ||
      typeof item.name !== 'string' || typeof item.description !== 'string' ||
      !Number.isFinite(Number(item.price))
  })) {
    throw new Error('The menu endpoint did not return menu items. Check the Apps Script deployment.')
  }
  return items.map(function (item) {
    return {
      ...item,
      price: Number(item.price),
      tags: Array.isArray(item.tags) ? item.tags : [],
      popular: item.popular === true || item.popular === 'TRUE',
      soldOut: item.soldOut === true || item.soldOut === 'TRUE'
    }
  })
}

async function startMenu () {
  statusMessage.textContent = 'Loading the Menu.....'

  try {
    allItems = await loadMenu()
    buildFilters()
    showMenu('All')
    statusMessage.textContent = ''
  } catch (error) {
    statusMessage.textContent =
      "Sorry, the menu didn't load. Please call us at (732) 555-0187."
    console.error('Menu load failed:', error)
  }
}

function getCategories () {
  let categories = []

  allItems.forEach(function (item) {
    if (!categories.includes(item.category)) {
      categories.push(item.category)
    }
  })
  return categories
}

function makeCard (item) {
  let cardClass = 'card'
  let badge = ''
  let soldText = ''
  let tagsHTML = ''

  if (item.popular) {
    badge = `<span class="badge">Popular</span>`
  }
  if (item.soldOut) {
    cardClass = 'card is-sold'
    soldText = `<p class="sold">Sold out</p>`
  }

  item.tags.forEach(function (tag) {
    tagsHTML += `<li>${tag}</li>`
  })

  return `
    <article class="${cardClass}">
      <img src="${item.image}" alt="${item.name}">
      <div class="card-body">
        <h3>${item.name} ${badge}</h3>
        <p>${item.description}</p>
        <ul class="tags">${tagsHTML}</ul>
        <p class="price">$${item.price.toFixed(2)}</p>
        ${soldText}
      </div>
    </article>`
}

function showMenu (chosen) {
  let menuHTML = ''

  getCategories().forEach(function (category) {
    if (chosen === 'All' || chosen === category) {
      let cardsHTML = ''

      allItems.forEach(function (item) {
        if (item.category === category) {
          cardsHTML += makeCard(item)
        }
      })
      menuHTML += `<h2>${category}</h2><div class="grid">${cardsHTML}</div>`
    }
  })
  menuContainer.innerHTML = menuHTML
}

function buildFilters () {
  let buttonsHTML = `<button class="active">All</button>`

  getCategories().forEach(function (category) {
    buttonsHTML += `<button>${category}</button>`
  })

  filterContainer.innerHTML = buttonsHTML
  const buttons = filterContainer.querySelectorAll('button')

  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      buttons.forEach(function (otherButton) {
        otherButton.classList.remove('active')
      })
      button.classList.add('active')

      showMenu(button.textContent)
    })
  })
}

// =============================================================
// REVIEWS
// =============================================================

// Anyone can type anything into the form, even HTML tags.
// clean() turns & < > into plain text so tags can't run on our page.
function clean (text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

// 4 becomes "★★★★☆"
function stars (rating) {
  const count = Math.min(5, Math.max(0, Math.round(rating) || 0))
  return '★'.repeat(count) + '☆'.repeat(5 - count)
}

function showMessage (text, type) {
  reviewMessage.textContent = text
  reviewMessage.className = 'message ' + type // "success" or "error"
}

// GET the reviews. "?type=reviews" tells Code.gs to send the
// Reviews tab instead of the Menu tab.
async function loadReviews () {
  const response = await fetch(REVIEWS_API + '?type=reviews')
  if (!response.ok) {
    throw new Error('HTTP ' + response.status)
  }
  const reviews = await response.json()
  // Catch a misrouted response (such as menu rows) before rendering it as reviews.
  if (!Array.isArray(reviews) || reviews.some(function (review) {
    return !review || !('name' in review) || !('rating' in review) || !('comment' in review)
  })) {
    throw new Error('The reviews endpoint returned data in an unexpected format.')
  }
  return reviews
}

function showReviews (reviews) {
  if (reviews.length === 0) {
    reviewSummary.textContent = ''
    reviewsBox.innerHTML = '<p>No reviews yet. Leave us one!</p>'
    return
  }

  let total = 0
  reviews.forEach(function (review) {
    total = total + review.rating
  })

  const average = (total / reviews.length).toFixed(1)
  reviewSummary.textContent =
    average + ' out of 5 | ' + reviews.length + ' reviews'

  const sortOrder = reviewSort ? reviewSort.value : 'date-desc'
  const sortedReviews = reviews.map(function (review, index) {
    return { review, index }
  }).sort(function (first, second) {
    let comparison = 0
    if (sortOrder === 'rating-asc' || sortOrder === 'rating-desc') {
      comparison = first.review.rating - second.review.rating
      if (sortOrder === 'rating-desc') comparison *= -1
    } else {
      const firstDate = Date.parse(first.review.date)
      const secondDate = Date.parse(second.review.date)
      if (Number.isNaN(firstDate)) return Number.isNaN(secondDate) ? first.index - second.index : 1
      if (Number.isNaN(secondDate)) return -1
      comparison = firstDate - secondDate
      if (sortOrder === 'date-desc') comparison *= -1
    }
    return comparison || first.index - second.index
  }).map(function (entry) {
    return entry.review
  })

  let html = ''
  sortedReviews.forEach(function (review) {
    html += `
  <article class="review">
    <h4>${clean(review.name)} <span class="stars">${stars(review.rating)}</span></h4>
    <p>${clean(review.comment)}</p>
    <p class="date">${clean(review.date)}</p>
  </article>`
  })
  reviewsBox.innerHTML = html
}

async function startReviews () {
  loadedReviews = []
  reviewsBox.innerHTML = '<p>Loading reviews...</p>'
  try {
    loadedReviews = await loadReviews()
    showReviews(loadedReviews)
  } catch (error) {
    console.log(error)
    reviewsBox.innerHTML =
      "<p>Sorry, we couldn't load the reviews. Please try again later.</p>"
  }
}

// POST one new review. text/plain keeps the request "simple" so the
// browser doesn't block it with a CORS preflight that Apps Script can't answer.
async function sendReview (review) {
  const response = await fetch(REVIEWS_API, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(review)
  })

  if (!response.ok) {
    throw new Error('HTTP ' + response.status)
  }

  return await response.json()
}

async function postReview (event) {
  event.preventDefault()

  const name = document.getElementById('name').value.trim()
  const rating = Number(document.getElementById('rating').value)
  const comment = document.getElementById('comment').value.trim()
  const heardChoice = howHeardSelect ? howHeardSelect.value : ''
  const howHeard = heardChoice === 'Other'
    ? (otherHeardInput ? otherHeardInput.value.trim() : '')
    : heardChoice

  if (!name || !rating || rating < 1 || rating > 5 || !comment || !howHeard) {
    showMessage('Please enter your name, rating, how you heard about us, and a review.', 'error')
    return
  }

  submitButton.disabled = true
  showMessage('Posting review...', 'success')

  try {
    const result = await sendReview({ name, rating, comment, howHeard })
    if (result.result !== 'success') {
      throw new Error(result.message || 'Could not post review.')
    }

    reviewForm.reset()
    showMessage('Thanks, ' + name + '! Your review was posted.', 'success')
    await startReviews()
  } catch (error) {
    console.error(error)
    showMessage('Error posting review: ' + error.message, 'error')
  } finally {
    submitButton.disabled = false
  }
}

// =============================================================
// Start everything when the page opens
// =============================================================
if (statusMessage && menuContainer && filterContainer) {
  startMenu()
}
if (reviewsBox && reviewSummary) {
  startReviews()
}
if (reviewSort) {
  reviewSort.addEventListener('change', function () {
    showReviews(loadedReviews)
  })
}
if (reviewForm) {
  reviewForm.addEventListener('submit', postReview)
  reviewForm.addEventListener('reset', resetRating)
  reviewForm.addEventListener('reset', function () {
    if (otherHeardField) otherHeardField.hidden = true
    if (otherHeardInput) otherHeardInput.required = false
  })
}
