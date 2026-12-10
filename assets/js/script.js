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
