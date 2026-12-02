const API_URL = "https://fakestoreapi.com/products";
const STORAGE_KEY = "northstar-cart-v1";

const productGrid = document.getElementById("productGrid");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const categoryTabs = document.getElementById("categoryTabs");
const resultsCount = document.getElementById("resultsCount");
const errorBanner = document.getElementById("errorBanner");
const errorMessage = document.getElementById("errorMessage");
const retryButton = document.getElementById("retryButton");

let products = [];
let activeCategory = "all";
let cart = loadCart();

const fallbackProducts = [
  { id: 101, title: "Everyday Wireless Headphones", price: 59.99, category: "electronics", image: "assets/product-electronics.svg", description: "Comfortable sound for everyday listening." },
  { id: 102, title: "Minimalist Smart Watch", price: 89.50, category: "electronics", image: "assets/product-watch.svg", description: "A clean, versatile everyday companion." },
  { id: 103, title: "Classic Gold Pendant", price: 34.00, category: "jewelery", image: "assets/product-jewellery.svg", description: "A simple detail for your daily look." },
  { id: 104, title: "Modern Silver Bracelet", price: 27.50, category: "jewelery", image: "assets/product-jewellery.svg", description: "An understated accessory." },
  { id: 105, title: "Cotton Everyday Shirt", price: 42.00, category: "men's clothing", image: "assets/product-shirt.svg", description: "An easy layer for any day." },
  { id: 106, title: "Relaxed Fit Jacket", price: 74.00, category: "men's clothing", image: "assets/product-shirt.svg", description: "A versatile wardrobe staple." },
  { id: 107, title: "Soft Knit Sweater", price: 51.00, category: "women's clothing", image: "assets/product-shirt.svg", description: "A comfortable piece with a timeless feel." },
  { id: 108, title: "Everyday Canvas Tote", price: 24.00, category: "women's clothing", image: "assets/product-shirt.svg", description: "Room for all the little essentials." }
];

function loadCart() {
  try {
    const savedCart = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(savedCart)) return [];
    return savedCart.filter(item =>
      item && Number.isInteger(Number(item.id)) && Number.isInteger(Number(item.quantity)) &&
      Number(item.quantity) > 0 && Number.isFinite(Number(item.price)) && Number(item.price) >= 0
    ).map(item => ({
      id: Number(item.id), title: String(item.title || "Product"),
      price: Number(item.price), image: String(item.image || ""), quantity: Math.min(99, Number(item.quantity))
    }));
  } catch (error) {
    console.warn("Saved cart data was invalid; starting with an empty cart.", error);
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch (error) {
    console.warn("Cart could not be saved in this browser.", error);
    showStorageNotice();
  }
}

function showStorageNotice() {
  errorBanner.hidden = false;
  errorMessage.textContent = "Your browser could not save cart changes. You can still use the cart during this visit.";
}

function showSkeletons() {
  productGrid.setAttribute("aria-busy", "true");
  productGrid.innerHTML = Array.from({ length: 8 }, () => '<div class="skeleton-card" aria-hidden="true"></div>').join("");
  resultsCount.textContent = "Loading collection…";
}

async function fetchProducts() {
  showSkeletons();
  retryButton.disabled = true;
  try {
    const response = await fetch(API_URL, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`The product service returned HTTP ${response.status}.`);
    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) throw new Error("The product service returned an invalid product list.");

    products = data.filter(item => item && item.id != null && typeof item.title === "string" &&
      Number.isFinite(Number(item.price)) && typeof item.category === "string")
      .map(item => ({
        id: Number(item.id), title: item.title, price: Number(item.price),
        category: item.category, image: typeof item.image === "string" ? item.image : "",
        description: item.description || ""
      }));
    if (!products.length) throw new Error("No valid products were received.");
    errorBanner.hidden = true;
    renderProducts();
  } catch (error) {
    console.error("Product API request failed:", error);
    products = fallbackProducts;
    errorBanner.hidden = false;
    errorMessage.textContent = "Live products are unavailable. You're viewing the built-in sample collection; all filters and cart features still work.";
    renderProducts();
  } finally {
    retryButton.disabled = false;
    productGrid.setAttribute("aria-busy", "false");
  }
}

function getVisibleProducts() {
  const searchTerm = searchInput.value.trim().toLowerCase();
  let visibleProducts = products.filter(product => {
    const matchesCategory = activeCategory === "all" || product.category.toLowerCase() === activeCategory;
    const matchesSearch = product.title.toLowerCase().includes(searchTerm) ||
      product.category.toLowerCase().includes(searchTerm) ||
      String(product.description || "").toLowerCase().includes(searchTerm);
    return matchesCategory && matchesSearch;
  });

  switch (sortSelect.value) {
    case "price-asc": visibleProducts.sort((a, b) => a.price - b.price); break;
    case "price-desc": visibleProducts.sort((a, b) => b.price - a.price); break;
    case "name-asc": visibleProducts.sort((a, b) => a.title.localeCompare(b.title)); break;
  }
  return visibleProducts;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function formatPrice(price) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(price);
}

function renderProducts() {
  const visibleProducts = getVisibleProducts();
  resultsCount.textContent = `${visibleProducts.length} ${visibleProducts.length === 1 ? "product" : "products"} found`;
  if (!visibleProducts.length) {
    productGrid.innerHTML = '<div class="empty-state"><span>⌕</span><h3>No products found</h3><p>Try another search term or choose a different category.</p></div>';
    return;
  }

  productGrid.innerHTML = visibleProducts.map(product => `
    <article class="product-card">
      <div class="product-image-wrap">
        <img class="product-image" src="${escapeHTML(product.image)}" alt="${escapeHTML(product.title)}" loading="lazy"
          onerror="this.hidden=true; this.nextElementSibling.hidden=false;">
        <span class="product-placeholder" hidden aria-hidden="true">✳</span>
      </div>
      <div class="product-info">
        <p class="product-category">${escapeHTML(product.category)}</p>
        <h3 class="product-title">${escapeHTML(product.title)}</h3>
        <div class="product-bottom"><span class="product-price">${formatPrice(product.price)}</span>
          <button class="add-button" data-add="${product.id}" aria-label="Add ${escapeHTML(product.title)} to cart">+</button>
        </div>
      </div>
    </article>`).join("");
}

function addToCart(productId) {
  const product = products.find(item => item.id === productId);
  if (!product) return;
  const existingItem = cart.find(item => item.id === productId);
  if (existingItem) existingItem.quantity = Math.min(99, existingItem.quantity + 1);
  else cart.push({ id: product.id, title: product.title, price: product.price, image: product.image, quantity: 1 });
  saveCart();
  renderCart();
}

function changeQuantity(productId, change) {
  const item = cart.find(cartItem => cartItem.id === productId);
  if (!item) return;
  item.quantity += change;
  if (item.quantity <= 0) cart = cart.filter(cartItem => cartItem.id !== productId);
  else item.quantity = Math.min(99, item.quantity);
  saveCart();
  renderCart();
}

function removeFromCart(productId) {
  cart = cart.filter(item => item.id !== productId);
  saveCart();
  renderCart();
}

function renderCart() {
  const totalQuantity = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
  document.getElementById("cartCount").textContent = totalQuantity;
  document.getElementById("cartItemLabel").textContent = `(${totalQuantity})`;
  document.getElementById("cartSubtotal").textContent = formatPrice(subtotal);
  document.getElementById("checkoutButton").disabled = cart.length === 0;

  const cartItems = document.getElementById("cartItems");
  if (!cart.length) {
    cartItems.innerHTML = '<div class="cart-empty"><span>✳</span><h3>Your cart is taking a breather.</h3><p>Add something you like and it will appear here.</p></div>';
    return;
  }
  cartItems.innerHTML = cart.map(item => `
    <div class="cart-item">
      <img src="${escapeHTML(item.image)}" alt="" onerror="this.style.visibility='hidden'">
      <div><h3 class="cart-item-title">${escapeHTML(item.title)}</h3><span class="cart-item-price">${formatPrice(item.price)} each</span>
        <div class="quantity-controls">
          <button data-quantity="${item.id}" data-change="-1" aria-label="Decrease quantity">−</button>
          <span>${item.quantity}</span>
          <button data-quantity="${item.id}" data-change="1" aria-label="Increase quantity">+</button>
          <button class="remove-button" data-remove="${item.id}">Remove</button>
        </div>
      </div>
      <strong class="cart-item-price">${formatPrice(item.price * item.quantity)}</strong>
    </div>`).join("");
}

function setCartOpen(isOpen) {
  document.body.classList.toggle("cart-open", isOpen);
  document.getElementById("cartToggle").setAttribute("aria-expanded", String(isOpen));
  document.getElementById("cartPanel").setAttribute("aria-hidden", String(!isOpen));
}

searchInput.addEventListener("input", renderProducts);
sortSelect.addEventListener("change", renderProducts);
categoryTabs.addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  categoryTabs.querySelectorAll(".category-tab").forEach(tab => {
    const isActive = tab === button;
    tab.classList.toggle("active", isActive);
    tab.setAttribute("aria-pressed", String(isActive));
  });
  renderProducts();
});
productGrid.addEventListener("click", event => {
  const button = event.target.closest("[data-add]");
  if (button) addToCart(Number(button.dataset.add));
});
document.getElementById("cartItems").addEventListener("click", event => {
  const quantityButton = event.target.closest("[data-quantity]");
  const removeButton = event.target.closest("[data-remove]");
  if (quantityButton) changeQuantity(Number(quantityButton.dataset.quantity), Number(quantityButton.dataset.change));
  if (removeButton) removeFromCart(Number(removeButton.dataset.remove));
});
document.getElementById("cartToggle").addEventListener("click", () => setCartOpen(true));
document.getElementById("closeCart").addEventListener("click", () => setCartOpen(false));
document.getElementById("cartBackdrop").addEventListener("click", () => setCartOpen(false));
retryButton.addEventListener("click", fetchProducts);
document.getElementById("checkoutButton").addEventListener("click", () => {
  if (cart.length) alert("This is a demonstration store. Checkout and payment are not enabled.");
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") setCartOpen(false);
  if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    searchInput.focus();
  }
});

renderCart();
fetchProducts();
