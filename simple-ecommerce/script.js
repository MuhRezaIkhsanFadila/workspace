const products = [
  {
    id: "kopi",
    name: "Kopi Gayo Natural",
    category: "Minuman",
    price: 89000,
    weight: "250 gr",
    image: "https://images.unsplash.com/photo-1459257868276-5e65389e2722?auto=format&fit=crop&w=400&q=80"
  },
  {
    id: "keripik",
    name: "Keripik Ubi Pedas",
    category: "Camilan",
    price: 42000,
    weight: "200 gr",
    image: "https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?auto=format&fit=crop&w=400&q=80"
  },
  {
    id: "madu",
    name: "Madu Hutan Organik",
    category: "Ruang & Dekor",
    price: 105000,
    weight: "150 ml",
    image: "https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&w=400&q=80"
  },
  {
    id: "totebag",
    name: "Totebag Kanvas Premium",
    category: "Fesyen",
    price: 68000,
    weight: "45 x 35 cm",
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=400&q=80"
  },
  {
    id: "lilin",
    name: "Lilin Aromaterapi Citrus",
    category: "Ruang & Dekor",
    price: 59000,
    weight: "120 gr",
    image: "https://images.unsplash.com/photo-1505575972943-1c569e91a941?auto=format&fit=crop&w=400&q=80"
  },
  {
    id: "granola",
    name: "Granola Kurma & Almond",
    category: "Camilan",
    price: 99000,
    weight: "350 gr",
    image: "https://images.unsplash.com/photo-1505250469679-203ad9ced0cb?auto=format&fit=crop&w=400&q=80"
  }
];

const rupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(value);

const cartState = new Map();
let currentUser = null;

const productGrid = document.querySelector(".product-grid");
const cartButton = document.getElementById("cartButton");
const cartDrawer = document.getElementById("cartDrawer");
const closeCart = document.getElementById("closeCart");
const cartBackdrop = document.getElementById("cartBackdrop");
const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");
const cartCount = document.getElementById("cartCount");

const authTrigger = document.getElementById("authTrigger");
const authModal = document.getElementById("authModal");
const authBackdrop = document.getElementById("authBackdrop");
const closeAuth = document.getElementById("closeAuth");
const authTabs = document.querySelectorAll(".auth-tab");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const authFeedback = document.getElementById("authFeedback");
const userChip = document.getElementById("userChip");
const userBadge = document.getElementById("userBadge");
const logoutButton = document.getElementById("logoutButton");

function renderProducts() {
  const fragment = document.createDocumentFragment();

  products.forEach((product) => {
    const card = document.createElement("article");
    card.className = "product-card";
    card.innerHTML = `
      <img src="${product.image}" alt="${product.name}">
      <p class="badge">${product.category}</p>
      <h3>${product.name}</h3>
      <small>${product.weight}</small>
      <p class="price">${rupiah(product.price)}</p>
      <button data-product="${product.id}">Tambah</button>
    `;
    fragment.appendChild(card);
  });

  productGrid.appendChild(fragment);
}

function updateCartUI() {
  cartItems.innerHTML = "";

  if (!cartState.size) {
    cartItems.innerHTML = "<p>Keranjang masih kosong.</p>";
    cartTotal.textContent = rupiah(0);
    cartCount.textContent = 0;
    return;
  }

  let total = 0;
  let totalQty = 0;

  cartState.forEach((item) => {
    total += item.price * item.qty;
    totalQty += item.qty;

    const div = document.createElement("div");
    div.className = "cart-item";
    div.innerHTML = `
      <div>
        <strong>${item.name}</strong>
        <small>${item.qty} × ${rupiah(item.price)}</small>
      </div>
      <div>
        <button data-action="dec" data-product="${item.id}">−</button>
        <button data-action="inc" data-product="${item.id}">+</button>
      </div>
    `;
    cartItems.appendChild(div);
  });

  cartTotal.textContent = rupiah(total);
  cartCount.textContent = totalQty;
}

function toggleCart(open) {
  const shouldOpen = open ?? !cartDrawer.classList.contains("open");
  cartDrawer.classList.toggle("open", shouldOpen);
  cartBackdrop.hidden = !shouldOpen;
  cartDrawer.setAttribute("aria-hidden", !shouldOpen);
}

function toggleAuthModal(open, targetTab = "login") {
  const shouldOpen = open ?? !authModal.classList.contains("open");
  authModal.classList.toggle("open", shouldOpen);
  authBackdrop.hidden = !shouldOpen;
  authModal.setAttribute("aria-hidden", !shouldOpen);
  setAuthTab(targetTab);
  if (!shouldOpen) {
    authFeedback.textContent = "";
    authFeedback.className = "auth-feedback";
    loginForm.reset();
    registerForm.reset();
  }
}

function setAuthTab(tab) {
  authTabs.forEach((button) => {
    const isActive = button.dataset.tab === tab;
    button.classList.toggle("active", isActive);
  });

  [loginForm, registerForm].forEach((form) => {
    form.classList.toggle("active", form.id === `${tab}Form`);
  });
}

function showAuthFeedback(msg, type = "info") {
  authFeedback.textContent = msg;
  authFeedback.className = `auth-feedback ${type}`;
}

async function authRequest(endpoint, payload = {}) {
  const response = await fetch(`backend/${endpoint}.php`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    credentials: "include",
    body: JSON.stringify(payload)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.message || "Terjadi kesalahan";
    throw new Error(message);
  }
  return data;
}

function updateUserUI(user) {
  currentUser = user ?? null;
  if (currentUser) {
    userBadge.textContent = currentUser.name;
    userChip.hidden = false;
    authTrigger.hidden = true;
  } else {
    userChip.hidden = true;
    authTrigger.hidden = false;
    userBadge.textContent = "";
  }
}

async function fetchCurrentUser() {
  try {
    const response = await fetch("backend/session.php", {
      credentials: "include"
    });
    if (!response.ok) throw new Error("No session");
    const data = await response.json();
    updateUserUI(data.user);
  } catch (error) {
    updateUserUI(null);
  }
}

async function handleAuthSubmit(event, mode) {
  event.preventDefault();
  const formData = Object.fromEntries(new FormData(event.target));

  try {
    showAuthFeedback("Memproses...", "info");
    const data = await authRequest(mode, formData);
    updateUserUI(data.user);
    showAuthFeedback(`Berhasil ${mode === "login" ? "masuk" : "daftar"}!`, "success");
    setTimeout(() => toggleAuthModal(false), 700);
  } catch (error) {
    showAuthFeedback(error.message, "error");
  }
}

async function handleLogout() {
  try {
    await authRequest("logout");
  } catch (error) {
    console.error(error);
  } finally {
    updateUserUI(null);
  }
}

productGrid.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-product]");
  if (!button) return;

  const product = products.find((p) => p.id === button.dataset.product);
  if (!product) return;

  const existing = cartState.get(product.id) ?? { ...product, qty: 0 };
  cartState.set(product.id, { ...existing, qty: existing.qty + 1 });
  updateCartUI();
});

cartItems.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-product]");
  if (!button) return;

  const { product: id, action } = button.dataset;
  const item = cartState.get(id);
  if (!item) return;

  if (action === "inc") {
    cartState.set(id, { ...item, qty: item.qty + 1 });
  } else if (action === "dec") {
    if (item.qty <= 1) {
      cartState.delete(id);
    } else {
      cartState.set(id, { ...item, qty: item.qty - 1 });
    }
  }
  updateCartUI();
});

cartButton.addEventListener("click", () => toggleCart(true));
closeCart.addEventListener("click", () => toggleCart(false));
cartBackdrop.addEventListener("click", () => toggleCart(false));

authTrigger?.addEventListener("click", () => toggleAuthModal(true, "login"));
closeAuth?.addEventListener("click", () => toggleAuthModal(false));
authBackdrop?.addEventListener("click", () => toggleAuthModal(false));
authTabs.forEach((tab) =>
  tab.addEventListener("click", () => setAuthTab(tab.dataset.tab))
);

loginForm?.addEventListener("submit", (event) => handleAuthSubmit(event, "login"));
registerForm?.addEventListener("submit", (event) => handleAuthSubmit(event, "register"));
logoutButton?.addEventListener("click", handleLogout);

document.getElementById("checkoutButton").addEventListener("click", () => {
  if (!cartState.size) return alert("Keranjang kosong.");
  if (!currentUser) {
    toggleAuthModal(true, "login");
    return alert("Masuk terlebih dahulu untuk checkout.");
  }
  alert("Mock checkout – integrasikan ke payment gateway pilihan kamu.");
});

renderProducts();
updateCartUI();
fetchCurrentUser();
