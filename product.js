let detailSlideTimer = null;
let currentDetailImages = [];
let currentDetailSlideIdx = 0;
let activeDetailProduct = null;

function getProductIdFromUrl() {
    const params = new URLSearchParams(window.location.search);
    return Number(params.get("id"));
}

function setDetailSlide(idx) {
    if (!currentDetailImages.length) return;
    currentDetailSlideIdx = ((idx % currentDetailImages.length) + currentDetailImages.length) % currentDetailImages.length;
    const mainImg = document.getElementById("detailMainSlideImg");
    if (mainImg) mainImg.src = currentDetailImages[currentDetailSlideIdx];
    document.querySelectorAll(".detail-thumb-img").forEach((thumb, i) => {
        thumb.classList.toggle("active", i === currentDetailSlideIdx);
    });
}

function startDetailAutoSlide() {
    clearInterval(detailSlideTimer);
    if (currentDetailImages.length > 1) {
        detailSlideTimer = setInterval(() => {
            setDetailSlide(currentDetailSlideIdx + 1);
        }, 2600);
    }
}

function renderProductDetailPage() {
    const container = document.getElementById("productDetailContainer");
    if (!container) return;

    const pid = getProductIdFromUrl();
    const matchedProd = pid ? products.find(p => Number(p.id) === pid) : null;

    if (!matchedProd && !isSupabaseCatalogLoaded && pid) {
        container.innerHTML = "<p style='padding:20px; text-align:center; color:#475569;'>প্রোডাক্টের তথ্য লোড হচ্ছে...</p>";
        return;
    }

    const prod = matchedProd || (!pid ? products[0] : null);
    if (!prod) {
        container.innerHTML = "<p>প্রোডাক্ট পাওয়া যায়নি। <a href='index.html'>হোমে ফিরুন</a></p>";
        return;
    }

    activeDetailProduct = prod;
    document.title = `${prod.name} — One Shop Collection`;

    currentDetailImages = Array.isArray(prod.images) && prod.images.length > 0 ? prod.images.slice(0, 10) : [prod.img];
    currentDetailSlideIdx = 0;

    const noSize = isNoSizeValue(prod.size);
    const freeSize = isFreeSizeValue(prod.size);
    const sizeList = (!noSize && !freeSize) ? prod.size.split(",").map(s => s.trim()).filter(Boolean) : [];

    const sizeHtml = sizeList.length > 0
        ? `
            <div class="detail-size-box">
                <label><strong>Select Size:</strong></label>
                <select id="detailSizeSelect" ${prod.isStockOut ? "disabled" : ""}>
                    ${sizeList.map(sz => `<option value="${sz}">${sz}</option>`).join("")}
                </select>
            </div>
        `
        : `<p class="detail-meta-line"><strong>Size Type:</strong> ${freeSize ? "Free Size" : "Standard / No Size"}</p>`;

    const thumbsHtml = currentDetailImages.length > 1
        ? `
            <div class="detail-thumbs-row">
                ${currentDetailImages.map((imgUrl, idx) => `
                    <img src="${imgUrl}" class="detail-thumb-img ${idx === 0 ? "active" : ""}" onclick="setDetailSlide(${idx})" alt="Thumb ${idx + 1}">
                `).join("")}
            </div>
        `
        : "";

    container.innerHTML = `
        <div class="detail-grid">
            <div class="detail-gallery">
                <div class="detail-main-img-wrap">
                    ${prod.isStockOut ? `<span class="detail-stock-badge">Stock Out</span>` : ""}
                    <img id="detailMainSlideImg" src="${currentDetailImages[0]}" alt="${prod.name}">
                </div>
                ${thumbsHtml}
            </div>
            <div class="detail-info">
                <span class="detail-cat-pill">${prod.category}</span>
                <h2>${prod.name}</h2>
                <div class="detail-price">৳${prod.price}</div>
                <p class="detail-desc">${prod.desc || "প্রিমিয়াম কোয়ালিটির প্রোডাক্ট।"}</p>
                <p class="detail-meta-line"><strong>Available Sizes:</strong> ${prod.size || "No Size"}</p>
                ${sizeHtml}
                <div class="detail-actions">
                    <button type="button" class="submit-btn" ${prod.isStockOut ? "disabled" : ""} onclick="detailAddToCart(false)">
                        <i class="fa-solid fa-cart-plus"></i> ${prod.isStockOut ? "Stock Out" : "Add to Cart"}
                    </button>
                    <button type="button" class="detail-order-now-btn" ${prod.isStockOut ? "disabled" : ""} onclick="detailAddToCart(true)">
                        <i class="fa-solid fa-bolt"></i> Order Now
                    </button>
                </div>
            </div>
        </div>
    `;

    startDetailAutoSlide();
    renderProductQuestions(prod.id);
}

function detailAddToCart(openCheckoutImmediately = false) {
    if (!activeDetailProduct) return;
    if (activeDetailProduct.isStockOut) { alert("এই প্রোডাক্টটি বর্তমানে Stock Out রয়েছে।"); return; }
    let chosenSize = "";
    if (!isNoSizeValue(activeDetailProduct.size)) {
        if (isFreeSizeValue(activeDetailProduct.size)) {
            chosenSize = "Free Size";
        } else {
            chosenSize = document.getElementById("detailSizeSelect")?.value || activeDetailProduct.size.split(",")[0]?.trim() || "";
        }
    }
    cart.push({ id: activeDetailProduct.id, name: activeDetailProduct.name, price: activeDetailProduct.price, selectedSize: chosenSize });
    updateHeaderCounters();
    renderCartModal();
    if (openCheckoutImmediately) openModal("cartModal");
    else alert("প্রোডাক্টটি কার্টে যুক্ত হয়েছে!");
}

function renderProductQuestions(productId) {
    const listEl = document.getElementById("productQaList");
    if (!listEl) return;
    const qList = productQuestions.filter(q => Number(q.productId) === Number(productId));
    if (qList.length === 0) {
        listEl.innerHTML = "<p class='qa-empty'>এই প্রোডাক্টে এখনো কোনো প্রশ্ন করা হয়নি।</p>";
        return;
    }
    listEl.innerHTML = qList.map(q => `
        <div class="qa-item-card">
            <div class="qa-q-row">
                <strong><i class="fa-solid fa-circle-question"></i> ${q.userName}:</strong>
                <span>${q.question}</span>
            </div>
            <div class="qa-a-row">
                ${q.reply ? `<strong><i class="fa-solid fa-reply"></i> Admin Reply:</strong> <span>${q.reply}</span>` : `<span class="qa-pending">অ্যাডমিনের উত্তরের অপেক্ষায়...</span>`}
            </div>
        </div>
    `).join("");
}

function handleQuestionSubmit(e) {
    e.preventDefault();
    if (!activeDetailProduct) return;
    const userName = (document.getElementById("qUserName")?.value || "").trim();
    const question = (document.getElementById("qText")?.value || "").trim();
    if (!userName || !question) return;
    productQuestions.unshift({
        id: Date.now(),
        productId: activeDetailProduct.id,
        productName: activeDetailProduct.name,
        userName,
        question,
        reply: "",
        date: new Date().toLocaleDateString()
    });
    safeSaveStorage("store_product_questions", productQuestions);
    renderProductQuestions(activeDetailProduct.id);
    e.target.reset();
    alert("আপনার প্রশ্নটি পাঠানো হয়েছে!");
}

document.addEventListener("DOMContentLoaded", () => {
    renderLogo();
    updateHeaderCounters();
    renderCartModal();
    renderProductDetailPage();
});