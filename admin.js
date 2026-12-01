function checkAdminSession() {
    const loggedIn = sessionStorage.getItem("oneshop_admin_auth") === "1";
    const loginScreen = document.getElementById("adminLoginScreen");
    const dashScreen = document.getElementById("adminDashboardScreen");
    if (loggedIn) {
        if (loginScreen) loginScreen.style.display = "none";
        if (dashScreen) dashScreen.style.display = "block";
        injectAddProductSizePicker();
        forceFixSaveProductButton();
        renderAdminProductList();
        renderAdminCategoriesList();
        renderAdminQuestionsList();
        renderAdminReviewsList();
        renderAdminBannerList();
        renderAdminOrdersList();
        renderAdminAnalytics();
        if (typeof syncOrdersAcrossDevices === "function") {
            syncOrdersAcrossDevices();
        }
    } else {
        if (loginScreen) loginScreen.style.display = "flex";
        if (dashScreen) dashScreen.style.display = "none";
    }
}

function handleAdminPageLogin(e) {
    e.preventDefault();
    const pin = (document.getElementById("adminPagePinInput")?.value || "").trim();
    if (pin === "239855") {
        sessionStorage.setItem("oneshop_admin_auth", "1");
        checkAdminSession();
    } else {
        alert("Incorrect Admin Password!");
    }
}

function logoutAdminPage() {
    sessionStorage.removeItem("oneshop_admin_auth");
    checkAdminSession();
}

function switchAdminPageTab(tabId, ev) {
    document.querySelectorAll(".admin-tab-content").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".admin-tabs button").forEach(b => b.classList.remove("active"));
    const targetTab = document.getElementById("admin" + tabId.charAt(0).toUpperCase() + tabId.slice(1));
    if (targetTab) targetTab.classList.add("active");
    if (ev && ev.target) ev.target.classList.add("active");

    if (tabId === "addProduct") {
        injectAddProductSizePicker();
        forceFixSaveProductButton();
    } else if (tabId === "categories") {
        renderAdminCategoriesList();
    } else if (tabId === "questions") {
        renderAdminQuestionsList();
    } else if (tabId === "reviews") {
        renderAdminReviewsList();
    } else if (tabId === "manageOrders" && typeof syncOrdersAcrossDevices === "function") {
        syncOrdersAcrossDevices();
    }
}

function handleAddCategory(e) {
    e.preventDefault();
    const input = document.getElementById("newCategoryName");
    const val = (input?.value || "").trim();
    if (!val) return;
    if (categoriesList.some(c => c.toLowerCase() === val.toLowerCase())) {
        alert("এই ক্যাটাগরিটি আগেই আছে।");
        return;
    }
    categoriesList.push(val);
    saveCategoriesToStorage();
    renderCategories();
    renderAdminCategoriesList();
    if (input) input.value = "";
    alert("নতুন ক্যাটাগরি যুক্ত হয়েছে!");
}

function deleteCategoryItem(catName) {
    if (!confirm(`"${catName}" ক্যাটাগরিটি ডিলিট করতে চান?`)) return;
    const idx = categoriesList.findIndex(c => c === catName);
    if (idx !== -1) {
        categoriesList.splice(idx, 1);
        saveCategoriesToStorage();
        renderCategories();
        renderAdminCategoriesList();
    }
}

function renderAdminCategoriesList() {
    const container = document.getElementById("adminCategoryManagerList");
    if (!container) return;
    container.innerHTML = categoriesList.map(cat => `
        <div class="cat-manage-chip">
            <span>${cat}</span>
            <button type="button" onclick="deleteCategoryItem('${cat.replace(/'/g, "\\'")}')">&times;</button>
        </div>
    `).join("");
}

function renderAdminQuestionsList() {
    const container = document.getElementById("adminQuestionsList");
    if (!container) return;
    productQuestions = readQuestionsFromStorage();
    if (productQuestions.length === 0) {
        container.innerHTML = "<p style='color:#777;'>কোনো কাস্টমার প্রশ্ন এখনো আসেনি।</p>";
        return;
    }
    container.innerHTML = productQuestions.map(q => `
        <div class="admin-qa-box">
            <div class="admin-qa-meta">
                <strong>Product:</strong> ${q.productName} | <strong>Customer:</strong> ${q.userName} (${q.date || ""})
            </div>
            <p class="admin-qa-question"><strong>Q:</strong> ${q.question}</p>
            <div class="admin-qa-reply-row">
                <input type="text" id="replyInput_${q.id}" value="${(q.reply || "").replace(/"/g, "&quot;")}" placeholder="অ্যাডমিনের উত্তর লিখুন...">
                <button type="button" class="submit-btn" onclick="saveAdminQuestionReply(${q.id})">Save Reply</button>
            </div>
        </div>
    `).join("");
}

function saveAdminQuestionReply(qId) {
    const input = document.getElementById(`replyInput_${qId}`);
    const replyText = (input?.value || "").trim();
    const target = productQuestions.find(q => Number(q.id) === Number(qId));
    if (!target) return;
    target.reply = replyText;
    safeSaveStorage("store_product_questions", productQuestions);
    renderAdminQuestionsList();
    alert("উত্তর সেভ হয়েছে!");
}

function renderAdminReviewsList() {
    const container = document.getElementById("adminReviewsList");
    if (!container) return;
    if (!reviews || reviews.length === 0) {
        container.innerHTML = "<p style='color:#777;'>কোনো রিভিউ নেই।</p>";
        return;
    }
    container.innerHTML = reviews.map((r, idx) => `
        <div class="admin-rev-row">
            <div>
                <strong>${r.name}</strong> <span class="fit-tag">${r.fit || ""}</span>
                <p style="font-size:13px; color:#475569; margin-top:4px;">${r.comment}</p>
            </div>
            <button type="button" class="bulk-btn delete-btn" onclick="deleteReviewByAdmin(${idx})">Delete Review</button>
        </div>
    `).join("");
}

function deleteReviewByAdmin(index) {
    if (!confirm("এই রিভিউটি ডিলিট করতে চান?")) return;
    reviews.splice(index, 1);
    safeSaveStorage("store_reviews", reviews);
    renderAdminReviewsList();
    renderAdminAnalytics();
    alert("রিভিউ ডিলিট করা হয়েছে।");
}

document.addEventListener("DOMContentLoaded", () => {
    checkAdminSession();
});