async function initializeWebsite() {

  // Load shared website components
  async function loadComponent(selector, file) {
    const target = document.querySelector(selector);
    if (!target) return;

    try {
      const response = await fetch(file);
      if (!response.ok) throw new Error(`Unable to load ${file}`);
      target.innerHTML = await response.text();
    } catch (error) {
      console.error(`Component loading failed: ${file}`, error);
    }
  }

  await Promise.all([
    loadComponent("#globalHeader", "/components/header.html"),
    loadComponent("#globalFooter", "/components/footer.html")
  ]);


  // SB Industries form submission popup
  function setupFormPopup() {
    const forms = document.querySelectorAll("#contactForm, #quoteForm");
    if (!forms.length) return;

    const modal = document.createElement("div");
    modal.id = "sbFormModal";
    modal.innerHTML = `
      <div class="sb-modal-backdrop"></div>
      <section class="sb-modal-card" role="dialog" aria-modal="true"
        aria-labelledby="sbModalTitle" aria-describedby="sbModalMessage">
        <button type="button" class="sb-modal-close" aria-label="Close">&times;</button>
        <div class="sb-modal-icon" aria-hidden="true">✓</div>
        <h2 id="sbModalTitle">Thank you!</h2>
        <p id="sbModalMessage">Your enquiry has been received.</p>
        <button type="button" class="sb-modal-done">Close</button>
      </section>
    `;

    const style = document.createElement("style");
    style.textContent = `
      #sbFormModal { position:fixed; inset:0; z-index:99999; display:none;
        align-items:center; justify-content:center; padding:20px; }
      #sbFormModal.is-open { display:flex; }
      .sb-modal-backdrop { position:absolute; inset:0; background:rgba(9,29,49,.68);
        backdrop-filter:blur(4px); }
      .sb-modal-card { position:relative; width:min(100%,440px); background:#fff;
        color:#252d36; padding:42px 34px 34px; border-radius:16px;
        text-align:center; box-shadow:0 24px 80px rgba(0,0,0,.22);
        animation:sbModalIn .22s ease-out; }
      .sb-modal-close { position:absolute; top:13px; right:16px; border:0;
        background:transparent; color:#536170; font-size:30px; line-height:1;
        cursor:pointer; padding:4px 8px; }
      .sb-modal-icon { width:54px; height:54px; display:grid; place-items:center;
        margin:0 auto 18px; border-radius:50%; background:#e8f3ed;
        color:#176b45; font-size:28px; font-weight:700; }
      .sb-modal-card h2 { margin:0 0 12px; color:#102b46; font-size:27px; }
      .sb-modal-card p { margin:0 0 25px; color:#596572; line-height:1.65; }
      .sb-modal-done { border:0; border-radius:6px; padding:13px 28px;
        background:#102b46; color:#fff; font:inherit; cursor:pointer; }
      .sb-modal-done:hover { background:#477da9; }
      @keyframes sbModalIn { from { opacity:0; transform:translateY(12px) scale(.98); }
        to { opacity:1; transform:translateY(0) scale(1); } }
      @media (max-width:480px) { .sb-modal-card { padding:38px 24px 26px; } }
    `;

    document.head.appendChild(style);
    document.body.appendChild(modal);

    const title = modal.querySelector("#sbModalTitle");
    const message = modal.querySelector("#sbModalMessage");
    const close = () => {
      modal.classList.remove("is-open");
      document.body.style.overflow = "";
    };

    modal.querySelectorAll(".sb-modal-close, .sb-modal-done, .sb-modal-backdrop")
      .forEach(button => button.addEventListener("click", close));

    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && modal.classList.contains("is-open")) close();
    });

    forms.forEach(form => {
      form.addEventListener("submit", async event => {
        event.preventDefault();

        const submitButton = form.querySelector('[type="submit"]');
        const originalText = submitButton ? submitButton.textContent : "";

        if (submitButton) {
          submitButton.disabled = true;
          submitButton.textContent = "Sending...";
        }

        try {
          const response = await fetch(form.action, {
            method: "POST",
            body: new FormData(form),
            headers: { "Accept": "application/json" }
          });

          const responseText = await response.text();
let result;

try {
  result = JSON.parse(responseText);
} catch {
  throw new Error("The server returned an unexpected response.");
}

          title.textContent = result.success ? "Thank you!" : "Unable to submit";
          message.textContent = result.message ||
            "Something went wrong. Please try again.";

          modal.querySelector(".sb-modal-icon").textContent = result.success ? "✓" : "!";
          modal.querySelector(".sb-modal-icon").style.background = result.success ? "#e8f3ed" : "#f9eaea";
          modal.querySelector(".sb-modal-icon").style.color = result.success ? "#176b45" : "#a12b2b";

          if (result.success) form.reset();

          modal.classList.add("is-open");
          document.body.style.overflow = "hidden";
        } catch (error) {
          title.textContent = "Unable to submit";
          message.textContent = "We couldn't connect to the enquiry service. Please try again.";
          modal.querySelector(".sb-modal-icon").textContent = "!";
          modal.classList.add("is-open");
          document.body.style.overflow = "hidden";
          console.error("Form submission error:", error);
        } finally {
          if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = originalText;
          }
        }
      });
    });
  }

  setupFormPopup();

  // Highlight current page
  const currentPage = window.location.pathname.split("/").pop() || "index.html";

  document.querySelectorAll(".main-nav a").forEach(link => {
    const linkPage = link.getAttribute("href");
    link.classList.toggle("active", linkPage === currentPage);
  });

  // Mobile navigation
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");

  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("open");
      menuToggle.classList.toggle("active", isOpen);
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    mainNav.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("open");
        menuToggle.classList.remove("active");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 760) {
        mainNav.classList.remove("open");
        menuToggle.classList.remove("active");
        menuToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // Footer year
  const year = document.getElementById("currentYear");
  if (year) year.textContent = new Date().getFullYear();

  // Scroll reveal animations
  const revealSelectors = [
    ".section-kicker",
    ".intro-grid",
    ".intro-visual",
    ".section-heading",
    ".product-card",
    ".feature-heading",
    ".feature-list article",
    ".applications-heading",
    ".applications-visual",
    ".catalogue-inner",
    ".contact-content"
  ];

  const revealElements = document.querySelectorAll(revealSelectors.join(", "));

  revealElements.forEach((element, index) => {
    element.classList.add("reveal");

    if (element.classList.contains("product-card")) {
      element.style.setProperty("--reveal-delay", `${(index % 3) * 100}ms`);
    }
  });

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealElements.forEach(element => element.classList.add("visible"));
  } else {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: "0px 0px -35px 0px"
    });

    revealElements.forEach(element => observer.observe(element));
  }

  // Parallax movement
  if (!reducedMotion) {
    const movingImages = document.querySelectorAll(
      ".intro-visual-image, .application-image"
    );

    let ticking = false;

    window.addEventListener("scroll", () => {
      if (ticking) return;
      ticking = true;

      window.requestAnimationFrame(() => {
        movingImages.forEach(image => {
          const section = image.parentElement;
          const rect = section.getBoundingClientRect();
          const inView = rect.bottom > 0 && rect.top < window.innerHeight;

          if (inView) {
            const movement = (window.innerHeight - rect.top) * 0.025;
            image.style.backgroundPosition = `center calc(50% + ${movement}px)`;
          }
        });

        ticking = false;
      });
    }, { passive: true });
  }
}

// Run whether DOMContentLoaded has fired or not
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeWebsite, { once: true });
} else {
  initializeWebsite();
}
