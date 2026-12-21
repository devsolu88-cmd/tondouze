/**
 * ==========================================
 * XL-005 Landing Page - Configuration
 * ==========================================
 * عدّل هاد القيم (الإعدادات المهمة فوق Google Script)
 */
const PRODUCT_PRICE = 120;    // سعر وحدة واحدة (درهم)
const OLD_PRICE = 0;          // الثمن القديم للعرض (اختياري، خلي 0 باش يختفي)
const DELIVERY_PRICE = 0;     // ثمن التوصيل (درهم). 0 = مجاني
const WHATSAPP_NUMBER = "212600000000"; // رقم الواتساب بلا +
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxf4O5O5Nqeyc-JBsSnRBSIUPgKHunGkhmOdITDl1EAk86i9WMORbU_BtTRJsILGH3CzQ/exec";
const PRODUCT_NAME = "XL-005 Hair Remover";
const DEFAULT_COLOR = "بنفسجي";

const COLOR_CONFIG = {
  "وردي": {
    image: "https://i.ibb.co/cXN0PVJc/Gemini-Generated-Image-1.jpg",
    fallbackImage: "https://i.ibb.co/Mx81cSff/Gemini-Generated-Image.jpg",
    alt: "جهاز XL-005 Hair Remover باللون الوردي"
  },
  "بنفسجي": {
    image: "https://i.ibb.co/Mx81cSff/Gemini-Generated-Image.jpg",
    fallbackImage: "https://i.ibb.co/PGhGfHkR/Gemini-Generated-Image-2.jpg",
    alt: "جهاز XL-005 Hair Remover باللون البنفسجي"
  }
};

const COLOR_CODES = {
  "وردي": "pink",
  "بنفسجي": "purple"
};

const OFFERS = {
  1: { quantity: 1, label: "ماكينة وحدة", unitPrice: 120, subtotal: 120, savings: 0 },
  2: { quantity: 2, label: "جوج ماكينات", unitPrice: 100, subtotal: 200, savings: 40 }
};
const MAX_QUANTITY = 2;

/**
 * ==========================================
 * Helpers
 * ==========================================
 */
const $ = (id) => document.getElementById(id);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

function formatPrice(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "-- درهم";
  if (num === 0) return "مجاني";
  return num + " درهم";
}

function formatMoney(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "-- درهم";
  return num + " درهم";
}

function formatPriceNumber(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return num;
}

function getSelectedColor() {
  const checked = document.querySelector('input[name="color-choice"]:checked');
  if (checked && COLOR_CONFIG[checked.value]) return checked.value;

  const select = $("color");
  if (select && COLOR_CONFIG[select.value]) return select.value;

  return DEFAULT_COLOR;
}

function getOffer(quantity) {
  const qty = quantity === 2 ? 2 : 1;
  return OFFERS[qty];
}

function getQuantity() {
  const qtyInput = document.getElementById('quantity');
  const val = parseInt(qtyInput ? qtyInput.value : '1', 10);
  return val === 2 ? 2 : 1;
}

function getProductSubtotal(quantity) {
  return getOffer(quantity).subtotal;
}

function calculateTotal(quantity) {
  const qty = quantity || getQuantity();
  return getProductSubtotal(qty) + formatPriceNumber(DELIVERY_PRICE);
}

function buildWhatsAppLink(message) {
  const text = encodeURIComponent(message || "سلام، بغيت نستفسر على XL-005 Hair Remover");
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`;
}

function sanitizePhone(value) {
  return String(value || "")
    .trim()
    .replace(/[\s\-\.\(\)]/g, "")
    .replace(/^00/, "+");
}

function isValidMoroccanPhone(value) {
  const phone = sanitizePhone(value);
  // Accept: 06XXXXXXXX, 07XXXXXXXX, +2126XXXXXXXX, +2127XXXXXXXX, 00212...
  const patterns = [
    /^0[67]\d{8}$/,
    /^\+212[67]\d{8}$/
  ];
  return patterns.some((p) => p.test(phone));
}

function normalizeMoroccanPhone(value) {
  let phone = sanitizePhone(value);
  if (phone.startsWith("+212")) {
    phone = "0" + phone.slice(4);
  }
  return phone;
}

function generateClientRef() {
  // Fallback/client reference (server generates the official Order ID)
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `XL-${ts}-${rand}`;
}

function setText(id, value) {
  const el = $(id);
  if (el) el.textContent = value;
}

function showError(id, message) {
  const el = $(id);
  if (el) el.textContent = message || "";
}

function clearErrors() {
  $$(".field-error").forEach((el) => { el.textContent = ""; });
  const box = $("form-error");
  box.textContent = "";
  box.classList.remove("show");
}

function showFormError(message) {
  const box = $("form-error");
  box.textContent = message;
  box.classList.add("show");
  box.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
/**
 * ==========================================
 * UI Updates
 * ==========================================
 */
function updatePriceUI() {
  const qty = getQuantity();
  const offer = getOffer(qty);
  const delivery = formatPriceNumber(DELIVERY_PRICE);
  const subtotal = offer.subtotal;
  const total = subtotal + delivery;

  setText("hero-price", formatMoney(offer.subtotal));
  setText("mobile-sticky-price", formatMoney(offer.subtotal));
  setText("offer-delivery-price", formatPrice(delivery));
  setText("summary-offer", offer.label);
  setText("summary-qty", String(qty));
  setText("summary-unit", formatMoney(subtotal));
  setText("summary-delivery", formatPrice(delivery));
  setText("summary-total", formatMoney(total));

  const savingsEl = $("summary-savings");
  const savingsRow = savingsEl ? savingsEl.closest(".summary-line") : null;
  if (offer.savings > 0) {
    setText("summary-savings", formatMoney(offer.savings));
    if (savingsRow) savingsRow.style.display = "";
  } else {
    setText("summary-savings", "0 درهم");
    if (savingsRow) savingsRow.style.display = "none";
  }

  const oldPriceEl = $("hero-old-price");
  if (OLD_PRICE && Number(OLD_PRICE) > subtotal) {
    oldPriceEl.textContent = formatMoney(OLD_PRICE);
    oldPriceEl.style.display = "inline";
  } else {
    oldPriceEl.textContent = "";
    oldPriceEl.style.display = "none";
  }
}


function fadeSwapImage(img, nextSrc, nextAlt, fallbackSrc) {
  if (!img) return;
  if (img.getAttribute("src") === nextSrc) {
    img.alt = nextAlt;
    return;
  }

  if (img.dataset.swapPending === nextSrc) return;
  img.dataset.swapPending = nextSrc;

  const swap = () => {
    img.alt = nextAlt;
    img.onload = () => {
      requestAnimationFrame(() => { img.style.opacity = "1"; });
      img.onload = null;
      img.onerror = null;
      delete img.dataset.swapPending;
      delete img.dataset.fallbackTried;
    };
    img.onerror = () => {
      if (fallbackSrc && img.dataset.fallbackTried !== "1") {
        img.dataset.fallbackTried = "1";
        img.dataset.swapPending = fallbackSrc;
        img.src = fallbackSrc;
        return;
      }
      img.style.opacity = "1";
      img.onload = null;
      img.onerror = null;
      delete img.dataset.swapPending;
    };
    img.src = nextSrc;

    // If cached image is already available
    if (img.complete && img.naturalWidth > 0) {
      requestAnimationFrame(() => { img.style.opacity = "1"; });
      delete img.dataset.swapPending;
    }
  };

  img.style.opacity = "0";
  setTimeout(swap, 120);
}

function updateColorUI(color) {
  const chosen = COLOR_CONFIG[color] ? color : getSelectedColor();
  const config = COLOR_CONFIG[chosen] || COLOR_CONFIG[DEFAULT_COLOR];

  setText("summary-color", chosen);
  setText("color-image-tag", `اللون المختار: ${chosen}`);

  // Sync radios <-> select
  const radios = $$('input[name="color-choice"]');
  radios.forEach((r) => { r.checked = r.value === chosen; });

  const select = $("color");
  if (select && select.value !== chosen) {
    select.value = chosen;
  }

  const mainImg = $("color-product-image");
  const summaryImg = $("summary-product-image");
  [mainImg, summaryImg].forEach((img) => fadeSwapImage(img, config.image, config.alt, config.fallbackImage));
}

function updateWhatsAppLinks() {
  const offer = getOffer(getQuantity());
  const baseMsg = "سلام، بغيت نطلب " + PRODUCT_NAME + " (" + offer.label + " - " + formatMoney(offer.subtotal) + ")";
  const link = buildWhatsAppLink(baseMsg);
  const ids = ["floating-whatsapp", "faq-whatsapp", "footer-whatsapp"];
  ids.forEach((id) => {
    const el = $(id);
    if (el) el.href = link;
  });
}

function updateSummary() {
  updatePriceUI();
  updateColorUI();
  updateWhatsAppLinks();
}

/**
 * ==========================================
 * Navigation & Mobile Menu
 * ==========================================
 */
function initMobileMenu() {
  const toggle = $("menu-toggle");
  const nav = $("main-nav");
  if (!toggle || !nav) return;

  toggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    toggle.classList.toggle("active", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
  });

  // Close menu when clicking a nav link
  $$(".nav-link, .nav-cta", nav).forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
      toggle.classList.remove("active");
      toggle.setAttribute("aria-expanded", "false");
    });
  });

  // Close when clicking outside
  document.addEventListener("click", (e) => {
    if (!nav.classList.contains("open")) return;
    if (nav.contains(e.target) || toggle.contains(e.target)) return;
    nav.classList.remove("open");
    toggle.classList.remove("active");
    toggle.setAttribute("aria-expanded", "false");
  });
}

function initSmoothScroll() {
  // Native smooth scroll is enabled via CSS; this ensures offset for sticky header on anchor clicks
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const targetId = link.getAttribute("href");
    if (!targetId || targetId === "#") return;
    const target = document.querySelector(targetId);
    if (!target) return;

    e.preventDefault();
    const header = $("site-header");
    const headerH = header ? header.offsetHeight : 0;
    const top = target.getBoundingClientRect().top + window.scrollY - headerH - 16;
    window.scrollTo({ top: Math.max(top, 0), behavior: "smooth" });

    // Close mobile menu if open
    const nav = $("main-nav");
    const toggle = $("menu-toggle");
    if (nav && nav.classList.contains("open")) {
      nav.classList.remove("open");
      toggle.classList.remove("active");
      toggle.setAttribute("aria-expanded", "false");
    }
  });
}
/**
 * ==========================================
 * Sticky Mobile CTA visibility
 * ==========================================
 */
function initStickyCTA() {
  const sticky = $("mobile-sticky-cta");
  const orderSection = $("order");
  const hero = $("hero");
  if (!sticky || !orderSection || !hero) return;

  const update = () => {
    const heroRect = hero.getBoundingClientRect();
    const orderRect = orderSection.getBoundingClientRect();
    const heroGone = heroRect.bottom < 120;
    const orderVisible = orderRect.top < window.innerHeight && orderRect.bottom > 120;
    const shouldShow = heroGone && !orderVisible && window.innerWidth < 900;
    sticky.classList.toggle("visible", shouldShow);
  };

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}

/**
 * ==========================================
 * FAQ Accordion
 * ==========================================
 */
function initFAQ() {
  const items = $$(".faq-item");
  items.forEach((item) => {
    const btn = item.querySelector(".faq-question");
    const answer = item.querySelector(".faq-answer");
    if (!btn || !answer) return;

    btn.addEventListener("click", () => {
      const isOpen = item.classList.contains("active");

      // close others
      items.forEach((other) => {
        if (other === item) return;
        const otherBtn = other.querySelector(".faq-question");
        const otherAns = other.querySelector(".faq-answer");
        other.classList.remove("active");
        if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
        if (otherAns) otherAns.style.maxHeight = "0px";
      });

      // toggle current
      item.classList.toggle("active", !isOpen);
      btn.setAttribute("aria-expanded", String(!isOpen));
      answer.style.maxHeight = !isOpen ? answer.scrollHeight + "px" : "0px";
    });
  });

  // Open first by default for UX
  const first = items[0];
  if (first) {
    const btn = first.querySelector(".faq-question");
    const answer = first.querySelector(".faq-answer");
    first.classList.add("active");
    if (btn) btn.setAttribute("aria-expanded", "true");
    if (answer) answer.style.maxHeight = answer.scrollHeight + "px";
  }
}

/**
 * ==========================================
 * Lightbox
 * ==========================================
 */
function initLightbox() {
  const lightbox = $("lightbox");
  const lightboxImg = $("lightbox-image");
  const closeBtn = $("lightbox-close");
  const triggers = $$(".gallery-trigger");
  if (!lightbox || !lightboxImg || !closeBtn) return;

  const open = (src, alt) => {
    lightboxImg.src = src;
    lightboxImg.alt = alt || "صورة المنتج";
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  const close = () => {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    lightboxImg.src = "";
    document.body.style.overflow = "";
  };

  triggers.forEach((btn) => {
    btn.addEventListener("click", () => {
      const src = btn.getAttribute("data-lightbox");
      const alt = btn.getAttribute("data-alt") || "";
      if (src) open(src, alt);
    });
  });

  closeBtn.addEventListener("click", close);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox.classList.contains("open")) close();
  });
}

/**
 * ==========================================
 * Reveal on scroll
 * ==========================================
 */
function initReveal() {
  const items = $$(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("visible"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -30px 0px" });

  items.forEach((el) => observer.observe(el));
}

/**
 * ==========================================
 * Color & Quantity interactions
 * ==========================================
 */
function initColorSelection() {
  const radios = $$('input[name="color-choice"]');
  const select = $("color");

  radios.forEach((radio) => {
    radio.addEventListener("change", () => {
      if (radio.checked) {
        updateColorUI(radio.value);
      }
    });
  });

  if (select) {
    select.addEventListener("change", () => {
      updateColorUI(select.value);
    });
  }
}

function initOfferSelection() {
  const radios = $$('input[name="offer-choice"]');
  const select = $("quantity");

  const sync = (qty) => {
    const safeQty = qty === 2 ? 2 : 1;
    radios.forEach((r) => { r.checked = Number(r.value) === safeQty; });
    if (select) select.value = String(safeQty);
    updatePriceUI();
    updateWhatsAppLinks();
  };

  radios.forEach((radio) => {
    radio.addEventListener("change", () => {
      if (radio.checked) sync(Number(radio.value));
    });
  });

  if (select) {
    Array.from(select.options).forEach((opt) => {
      if (!["1", "2"].includes(opt.value)) opt.remove();
    });
    select.addEventListener("change", () => sync(Number(select.value)));
  }

  sync(getQuantity());
}

/**
 * ==========================================
 * Form Validation
 * ==========================================
 */
function markField(id, message) {
  const input = $(id);
  const wrap = input ? input.closest(".input-wrap, .quantity-control") : null;
  if (wrap) wrap.classList.add("has-error");
  showError(`error-${id}`, message);
}

function unmarkField(id) {
  const input = $(id);
  const wrap = input ? input.closest(".input-wrap, .quantity-control") : null;
  if (wrap) wrap.classList.remove("has-error");
  showError(`error-${id}`, "");
}

function validateForm() {
  clearErrors();

  const name = $("fullName").value.trim();
  const phone = $("phone").value.trim();
  const city = $("city").value.trim();
  const address = $("address").value.trim();
  const color = $("color").value;
  const qtyRaw = $("quantity").value;
  const qty = parseInt(qtyRaw, 10);
  const website = $("website") ? $("website").value : "";

  let firstInvalid = null;

  if (website && website.trim() !== "") {
    showFormError("وقع مشكل غير متوقع. عافاك جرب مرة أخرى.");
    return null;
  }

  if (name.length < 3) {
    markField("fullName", "عافاك دخل الاسم الكامل (3 حروف على الأقل).");
    firstInvalid = firstInvalid || $("fullName");
  }

  if (!isValidMoroccanPhone(phone)) {
    markField("phone", "عافاك دخل رقم هاتف مغربي صحيح (مثال: 06XXXXXXXX).");
    firstInvalid = firstInvalid || $("phone");
  }

  if (city.length < 2) {
    markField("city", "عافاك دخل المدينة.");
    firstInvalid = firstInvalid || $("city");
  }

  if (address.length < 5) {
    markField("address", "عافاك دخل العنوان بالتفصيل (5 حروف على الأقل).");
    firstInvalid = firstInvalid || $("address");
  }

  if (!color || !["وردي", "بنفسجي"].includes(color)) {
    markField("color", "اختاري اللون من الاختيارات.");
    firstInvalid = firstInvalid || $("color");
  }

  if (qty !== 1 && qty !== 2) {
    markField("quantity", "الكمية خاصها تكون 1 أو 2.");
    firstInvalid = firstInvalid || $("quantity");
  }

  if (firstInvalid) {
    firstInvalid.focus({ preventScroll: true });
    firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
    return null;
  }

  const offer = getOffer(qty);
  return {
    name: name,
    phone: normalizeMoroccanPhone(phone),
    city: city,
    address: address,
    color: color,
    quantity: qty,
    notes: $("notes").value.trim(),
    customerName: name,
    fullAddress: address,
    offerLabel: offer.label,
    unitPrice: formatPriceNumber(PRODUCT_PRICE),
    productSubtotal: offer.subtotal,
    deliveryPrice: formatPriceNumber(DELIVERY_PRICE),
    totalPrice: calculateTotal(qty),
    product: PRODUCT_NAME,
    clientRef: generateClientRef()
  };
}

/**
 * ==========================================
 * Form Submit
 * ==========================================
 */
let isSubmitting = false;
let lastSubmissionSignature = "";
let pendingSubmissionSignature = "";

function setLoading(loading) {
  const btn = $("submit-btn");
  if (!btn) return;
  isSubmitting = loading;
  btn.disabled = loading;
  btn.classList.toggle("loading", loading);
  btn.setAttribute("aria-busy", String(loading));
}

function isConfigured() {
  if (!GOOGLE_SCRIPT_URL) return false;
  if (/PASTE_|YOUR_|HERE/i.test(GOOGLE_SCRIPT_URL)) return false;
  return /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec(?:[?#].*)?$/.test(GOOGLE_SCRIPT_URL);
}

function friendlyBackendError(detail) {
  const raw = String(detail || "");
  const lower = raw.toLowerCase();
  if (/timeout|abort|request timeout/.test(lower)) {
    return "انتهت مهلة الاتصال. تحقق من الإنترنت وحاول مرة أخرى.";
  }
  if (/network|cors|fetch|failed to fetch/.test(lower)) {
    return "تعذر الاتصال بالسيرفر. تحقق من الإنترنت ثم أعد المحاولة.";
  }
  if (/spreadsheet_id|sheet id|spreadsheet|paste_|not configured|openbyid|google sheet/i.test(raw) || /جدول|شيت|spreadsheet/i.test(raw)) {
    return "مشكلة في إعداد Google Sheet. تأكد من Spreadsheet ID الصحيح وصلاحيات السكريبت ثم أعد النشر.";
  }
  if (/setupsheet|headers|أعمدة|الشيت/i.test(raw)) {
    return "إعداد جدول الطلبات غير مكتمل. شغّل setupSheet في Apps Script ثم جرّب من جديد.";
  }
  if (/couleur|color/.test(lower) || /لون/.test(raw)) {
    return "حدث خطأ في اختيار اللون. المرجو إعادة اختيار اللون والمحاولة.";
  }
  if (/manquante|missing|required/.test(lower) || /معلومات ناقصة|مطلوب/.test(raw)) {
    return "بعض المعلومات ناقصة. تأكد من تعبئة جميع الخانات.";
  }
  if (/dup|duplicate/.test(lower) || /سبق/.test(raw)) {
    return "هذا الطلب تم إرساله قبل قليل. انتظر قليلاً ثم حاول من جديد إذا لزم الأمر.";
  }
  if (/quantity|quantit/.test(lower) || /كمية/.test(raw)) {
    return "الكمية غير صحيحة. المرجو اختيار 1 أو 2.";
  }
  if (/prix|price|total/.test(lower) || /سعر|ثمن/.test(raw)) {
    return "حدث خطأ في السعر. المرجو إعادة تحميل الصفحة والمحاولة.";
  }
  return "تعذر إرسال الطلب الآن. حاول مرة أخرى أو تواصل معنا عبر واتساب.";
}
function backendError(detail, fromServer) {
  const raw = String(detail || "").trim();
  const message = fromServer && raw ? raw : friendlyBackendError(raw);
  const err = new Error(message);
  err.detail = raw;
  err.fromServer = Boolean(fromServer);
  return err;
}

async function submitOrder(payload) {
  if (!isConfigured()) {
    throw backendError("GOOGLE_SCRIPT_URL is not a deployed /exec Web App URL");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  const body = new URLSearchParams();
  Object.keys(payload).forEach((key) => {
    let value = payload[key];
    if (key === "color") value = COLOR_CODES[payload.color] || payload.color;
    body.append(key, value == null ? "" : String(value));
  });
  body.append("colorLabel", payload.color || "");

  try {
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      redirect: "follow",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
      },
      body: body.toString(),
      signal: controller.signal
    });

    const text = await response.text();
    let result = null;
    try {
      result = JSON.parse(text);
    } catch (err) {
      if (!response.ok) {
        throw backendError("HTTP " + response.status);
      }
      throw backendError("Non-JSON response from Web App");
    }

    if (!response.ok) {
      const detail = result && (result.error || result.message || result.detail);
      throw backendError(detail || "HTTP " + response.status, Boolean(detail));
    }

    if (!result || result.success !== true || !result.orderId) {
      const detail = result && (result.error || result.message || result.detail);
      throw backendError(detail || "Backend did not confirm storage", Boolean(detail));
    }

    return result;
  } catch (err) {
    if (err.name === "AbortError") {
      throw backendError("Request timeout");
    }
    if (err instanceof TypeError) {
      throw backendError("Network/CORS error while reading Web App response");
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

function showSuccess(result) {
  const form = $("order-form");
  const success = $("success-message");
  if (form) form.style.display = "none";
  if (success) success.classList.add("show");

  setText("success-order-id", result.orderId || "-");
  setText("success-color", (result.color || getSelectedColor()) + " / " + (getOffer(getQuantity()).label));
  setText("success-total", result.totalPriceFormatted || formatMoney(result.totalPrice || calculateTotal()));

  success.scrollIntoView({ behavior: "smooth", block: "center" });
}

function initForm() {
  const form = $("order-form");
  if (!form) return;

  // live validation cleanup
  ["fullName", "phone", "city", "address", "color", "quantity"].forEach((id) => {
    const el = $(id);
    if (!el) return;
    const handler = () => unmarkField(id);
    el.addEventListener("input", handler);
    el.addEventListener("change", handler);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const payload = validateForm();
    if (!payload) return;

    const signature = JSON.stringify([
      payload.phone,
      payload.customerName,
      payload.color,
      payload.quantity,
      payload.totalPrice
    ]);
    if (signature === lastSubmissionSignature || signature === pendingSubmissionSignature) {
      showFormError("هذا الطلب تسجل من قبل. إلا بغيتي تزيدي طلب جديد، بدّلي المعلومات.");
      return;
    }

    pendingSubmissionSignature = signature;
    setLoading(true);
    clearErrors();

    try {
      const result = await submitOrder(payload);
      lastSubmissionSignature = signature;
      showSuccess(result);
    } catch (err) {
      console.error("Order submission error:", err && err.message, err && err.detail ? err.detail : "");
      const msg = err && err.message
        ? err.message
        : "ما قدرناش نحفظو الطلب دابا. عاودي المحاولة من بعد.";
      showFormError(msg);
      // Form data is intentionally preserved on failure.
    } finally {
      pendingSubmissionSignature = "";
      setLoading(false);
    }
  });

  const newBtn = $("new-order-btn");
  if (newBtn) {
    newBtn.addEventListener("click", () => {
      const success = $("success-message");
      const form = $("order-form");
      success.classList.remove("show");
      form.style.display = "block";
      form.reset();
      $("color").value = DEFAULT_COLOR;
      const qtyReset = $("quantity");
      if (qtyReset) qtyReset.value = "1";
      lastSubmissionSignature = "";
      pendingSubmissionSignature = "";
      updateSummary();
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
}

/**
 * ==========================================
 * Init
 * ==========================================
 */
document.addEventListener("DOMContentLoaded", () => {
  const yearEl = $("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  updateWhatsAppLinks();
  const qtyEl = $("quantity");
  if (qtyEl) qtyEl.value = "1";
  updateSummary();
  initMobileMenu();
  initSmoothScroll();
  initStickyCTA();
  initFAQ();
  initLightbox();
  initReveal();
  initColorSelection();
  initOfferSelection();
  initForm();
});

