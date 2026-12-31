const productForm = document.querySelector("#productForm");
const renderProductsElmt = document.querySelector("#renderProducts");
const titleElmt = document.querySelector("#productTitle");
const categoryElmt = document.querySelector("#productCategory");
const priceElmt = document.querySelector("#productPrice");
const quantityElmt = document.querySelector("#productQuantity");
const submitBtn = document.querySelector("#submitBtn");

let editId = null;

const defaultProducts = [
  { id: "1", title: "Mobile", price: 12345, quantity: 10, category: "Electronics" },
  { id: "2", title: "Headphone", price: 345, quantity: 15, category: "Electronics" },
  { id: "3", title: "T-shirt", price: 957, quantity: 20, category: "Clothing" }
];

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function getProducts() {
  const stored = readStorage("products", null);
  if (Array.isArray(stored)) return stored;
  localStorage.setItem("products", JSON.stringify(defaultProducts));
  return [...defaultProducts];
}

function saveProducts() {
  localStorage.setItem("products", JSON.stringify(products));
}

function getCartFromLocal() {
  const stored = readStorage("cart", []);
  return Array.isArray(stored) ? stored : [];
}

function saveCartToLocal(cart) {
  localStorage.setItem("cart", JSON.stringify(cart));
}

let products = getProducts();

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function renderProducts() {
  renderProductsElmt.innerHTML = products.map(product => `
    <div class="col-sm-6 col-lg-4 mb-3">
      <div class="card shadow-sm h-100">
        <div class="card-body">
          <h5 class="card-title">${escapeHTML(product.title)}</h5>
          <p>Price: ₹${Number(product.price).toLocaleString("en-IN")}</p>
          <p>Quantity: ${product.quantity}</p>
          <p>Category: ${escapeHTML(product.category)}</p>
          <button class="btn btn-success btn-sm" onclick="editProduct('${product.id}')">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteProduct('${product.id}')">Delete</button>
          <button class="btn btn-primary btn-sm" onclick="addToCart('${product.id}')" ${product.quantity < 1 ? "disabled" : ""}>Add To Cart</button>
        </div>
      </div>
    </div>
  `).join("");
}

function clearForm() {
  productForm.reset();
  editId = null;
  submitBtn.innerHTML = '<i class="bi bi-plus-lg"></i> Add Product';
}

function addAndUpdate(event) {
  event.preventDefault();

  const title = titleElmt.value.trim();
  const category = categoryElmt.value;
  const price = Number(priceElmt.value);
  const quantity = Number(quantityElmt.value);

  if (!title || !category || !Number.isFinite(price) || price < 1 ||
      !Number.isInteger(quantity) || quantity < 0) {
    alert("Please enter valid product details.");
    return;
  }

  const newProduct = {
    id: editId || Date.now().toString(),
    title,
    category,
    price,
    quantity
  };

  const index = products.findIndex(product => product.id === editId);
  if (index >= 0) products[index] = newProduct;
  else products.push(newProduct);

  // Keep any matching cart item in sync with the updated product and stock.
  const cart = getCartFromLocal().map(item => {
    if (item.prod_id !== newProduct.id) return item;
    return {
      ...item,
      prod_title: newProduct.title,
      prod_price: newProduct.price,
      prod_quantity: Math.min(item.prod_quantity, newProduct.quantity)
    };
  }).filter(item => item.prod_quantity > 0);

  saveProducts();
  saveCartToLocal(cart);
  clearForm();
  renderProducts();
  renderCartCount();
}

productForm.addEventListener("submit", addAndUpdate);

function editProduct(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;

  editId = id;
  titleElmt.value = product.title;
  categoryElmt.value = product.category;
  priceElmt.value = product.price;
  quantityElmt.value = product.quantity;
  submitBtn.textContent = "Update Product";
  productForm.scrollIntoView({ behavior: "smooth", block: "center" });
}

function deleteProduct(id) {
  const product = products.find(item => item.id === id);
  if (!product || !confirm(`Delete "${product.title}"?`)) return;

  products = products.filter(item => item.id !== id);
  const cart = getCartFromLocal().filter(item => item.prod_id !== id);
  saveProducts();
  saveCartToLocal(cart);

  if (editId === id) clearForm();
  renderProducts();
  renderCartCount();
}

function addToCart(id) {
  const product = products.find(item => item.id === id);
  if (!product) {
    alert("Product not found.");
    return;
  }
  if (product.quantity < 1) {
    alert("Product is not available.");
    return;
  }

  const cart = getCartFromLocal();
  const cartItem = cart.find(item => item.prod_id === id);

  if (cartItem) {
    if (cartItem.prod_quantity >= product.quantity) {
      alert("Available stock limit reached.");
      return;
    }
    cartItem.prod_quantity += 1;
  } else {
    cart.push({
      prod_id: product.id,
      prod_title: product.title,
      prod_price: product.price,
      prod_quantity: 1
    });
  }

  saveCartToLocal(cart);
  renderCartCount();
  alert("Product added to cart!");
}

function renderCartCount() {
  const cart = getCartFromLocal();
  const totalItems = cart.reduce((total, item) => total + Number(item.prod_quantity || 0), 0);
  const countElement = document.querySelector("#cartCount");
  if (countElement) countElement.textContent = totalItems;
}

document.querySelector("#clearBtn").addEventListener("click", () => {
  editId = null;
  submitBtn.innerHTML = '<i class="bi bi-plus-lg"></i> Add Product';
});

renderProducts();
renderCartCount();
