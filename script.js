// =============================================================
// Juniper & Grain: Menu + Reviews
// =============================================================

const API =
  'https://script.google.com/macros/s/AKfycbwXROpVONbwGyXE_9OggCYznSzMSWdmvajZ4JmQVQFq8ysqLrsloKBpvd4NBo6dZESyzA/exec'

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

let allItems = []

// =============================================================
// MENU
// =============================================================

async function loadMenu () {
  const response = await fetch(API)

  if (!response.ok) {
    throw new Error('HTTP ' + response.status)
  }

  return await response.json()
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
    console.log(error)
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
  const response = await fetch(API + '?type=reviews')
  if (!response.ok) {
    throw new Error('HTTP ' + response.status)
  }
  return await response.json()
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

  let html = ''
  reviews.forEach(function (review) {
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
  reviewsBox.innerHTML = '<p>Loading reviews...</p>'
  try {
    const reviews = await loadReviews()
    showReviews(reviews)
  } catch (error) {
    console.log(error)
    reviewsBox.innerHTML =
      "<p>Sorry, we couldn't load the reviews. Please try again later.</p>"
  }
}

// POST one new review. text/plain keeps the request "simple" so the
// browser doesn't block it with a CORS preflight that Apps Script can't answer.
async function sendReview (review) {
  const response = await fetch(API, {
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

  if (!name || !rating || rating < 1 || rating > 5 || !comment) {
    showMessage('Please enter a name, a 1-5 star rating, and a comment.', 'error')
    return
  }

  submitButton.disabled = true
  showMessage('Posting review...', 'success')

  try {
    const result = await sendReview({ name, rating, comment })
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
startMenu()
startReviews()
reviewForm.addEventListener('submit', postReview)