// Premium JavaScript for TickHub - Netflix-Style Experience

document.addEventListener('DOMContentLoaded', function() {
    // Initialize all features
    initHeroSlider();
    initNavbarScroll();
    initMobileMenu();
    initSmoothScroll();
    initSearchFunctionality();
    initCardEffects();
    initPageAnimations();
    initMovieInteractions();
    initButtonInteractions();
    initScrollAnimations();
});

// Hero Slider
let currentSlide = 0;
const slides = document.querySelectorAll('.hero-slide');
const dots = document.querySelectorAll('.hero-dot');
let slideInterval;

function initHeroSlider() {
    if (slides.length === 0) return;
    
    // Auto-advance slider
    startSlideShow();
    
    // Pause on hover
    const heroSection = document.querySelector('.hero-section');
    if (heroSection) {
        heroSection.addEventListener('mouseenter', stopSlideShow);
        heroSection.addEventListener('mouseleave', startSlideShow);
    }
}

function showSlide(index) {
    // Hide all slides
    slides.forEach(slide => slide.classList.remove('active'));
    dots.forEach(dot => dot.classList.remove('active'));
    
    // Show current slide
    slides[index].classList.add('active');
    dots[index].classList.add('active');
    
    currentSlide = index;
}

function nextSlide() {
    currentSlide = (currentSlide + 1) % slides.length;
    showSlide(currentSlide);
}

function startSlideShow() {
    slideInterval = setInterval(nextSlide, 5000);
}

function stopSlideShow() {
    clearInterval(slideInterval);
}

// Navbar Scroll Effect
function initNavbarScroll() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;
    
    let lastScrollY = window.scrollY;
    
    window.addEventListener('scroll', () => {
        const currentScrollY = window.scrollY;
        
        if (currentScrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
        
        lastScrollY = currentScrollY;
    });
}

// Mobile Menu
function initMobileMenu() {
    const mobileToggle = document.querySelector('.mobile-menu-toggle');
    const navbarCenter = document.querySelector('.navbar-center');
    const navbarRight = document.querySelector('.navbar-right');
    
    if (!mobileToggle) return;
    
    mobileToggle.addEventListener('click', () => {
        const isCenterActive = navbarCenter.classList.contains('active');
        const isRightActive = navbarRight.classList.contains('active');
        
        if (isCenterActive || isRightActive) {
            navbarCenter.classList.remove('active');
            navbarRight.classList.remove('active');
            mobileToggle.innerHTML = '<i class="fas fa-bars"></i>';
        } else {
            navbarCenter.classList.add('active');
            mobileToggle.innerHTML = '<i class="fas fa-times"></i>';
        }
    });
    
    // Close mobile menu when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.navbar') && 
            (navbarCenter.classList.contains('active') || navbarRight.classList.contains('active'))) {
            navbarCenter.classList.remove('active');
            navbarRight.classList.remove('active');
            mobileToggle.innerHTML = '<i class="fas fa-bars"></i>';
        }
    });
    
    // Handle search input focus to show search menu
    const searchInput = document.querySelector('.search-input');
    if (searchInput) {
        searchInput.addEventListener('focus', () => {
            navbarCenter.classList.add('active');
            navbarRight.classList.remove('active');
            mobileToggle.innerHTML = '<i class="fas fa-times"></i>';
        });
    }
}

// Smooth Scroll
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// Search Functionality
function initSearchFunctionality() {
    const searchInput = document.querySelector('.search-input');
    if (!searchInput) return;
    
    let searchTimeout;
    
    searchInput.addEventListener('input', function() {
        clearTimeout(searchTimeout);
        const query = this.value.trim();
        
        if (query.length > 2) {
            searchTimeout = setTimeout(() => {
                console.log('Searching for:', query);
                // Add search results logic here
            }, 300);
        }
    });
    
    searchInput.addEventListener('focus', function() {
        this.parentElement.style.transform = 'scale(1.02)';
    });
    
    searchInput.addEventListener('blur', function() {
        this.parentElement.style.transform = 'scale(1)';
    });
}

// Card Effects
function initCardEffects() {
    const cards = document.querySelectorAll('.movie-item');
    
    cards.forEach(card => {
        card.addEventListener('mouseenter', function(e) {
            const rect = this.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            this.style.setProperty('--mouse-x', `${x}px`);
            this.style.setProperty('--mouse-y', `${y}px`);
        });
    });
}

// Netflix-Style Movie Scrolling
function scrollMovies(direction) {
    const movieGrid = document.querySelector('.movies-grid');
    if (!movieGrid) return;
    
    const scrollAmount = 300; // Amount to scroll
    const currentScroll = movieGrid.scrollLeft;
    
    if (direction === 'left') {
        movieGrid.scrollTo({
            left: Math.max(0, currentScroll - scrollAmount),
            behavior: 'smooth'
        });
    } else {
        movieGrid.scrollTo({
            left: currentScroll + scrollAmount,
            behavior: 'smooth'
        });
    }
}

// Enhanced Movie Interactions
function initMovieInteractions() {
    const movieItems = document.querySelectorAll('.movie-item');
    
    movieItems.forEach(item => {
        // Add ripple effect to play buttons
        const playBtn = item.querySelector('.play-btn');
        if (playBtn) {
            playBtn.classList.add('ripple');
            createRippleEffect(playBtn);
        }
        
        // Add ripple effect to book buttons
        const bookBtn = item.querySelector('.book-now-btn');
        if (bookBtn) {
            bookBtn.classList.add('ripple');
            createRippleEffect(bookBtn);
        }
    });
}

// Ripple Effect Creator
function createRippleEffect(element) {
    element.addEventListener('click', function(e) {
        const ripple = document.createElement('span');
        const rect = this.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;
        
        ripple.style.width = ripple.style.height = size + 'px';
        ripple.style.left = x + 'px';
        ripple.style.top = y + 'px';
        ripple.classList.add('ripple-effect');
        
        this.appendChild(ripple);
        
        setTimeout(() => {
            ripple.remove();
        }, 600);
    });
}

// Enhanced Button Interactions
function initButtonInteractions() {
    const buttons = document.querySelectorAll('button, .hero-cta, .see-more');
    
    buttons.forEach(button => {
        button.classList.add('ripple');
        createRippleEffect(button);
        
        // Add click animation
        button.addEventListener('click', function() {
            this.style.transform = 'scale(0.95)';
            setTimeout(() => {
                this.style.transform = '';
            }, 100);
        });
    });
}

// Page Animations
function initPageAnimations() {
    // Add ripple styles
    const rippleStyles = `
        .ripple-effect {
            position: absolute;
            border-radius: 50%;
            background: rgba(255, 255, 255, 0.5);
            transform: scale(0);
            animation: ripple-animation 0.6s ease-out;
            pointer-events: none;
        }
        
        @keyframes ripple-animation {
            to {
                transform: scale(4);
                opacity: 0;
            }
        }
    `;

    const styleSheet = document.createElement('style');
    styleSheet.textContent = rippleStyles;
    document.head.appendChild(styleSheet);
}

// Scroll-based Animations
function initScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.animation = 'fadeInUp 0.6s ease forwards';
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Observe sections
    document.querySelectorAll('.section').forEach(section => {
        section.style.opacity = '0';
        observer.observe(section);
    });
    
    // Observe movie items
    document.querySelectorAll('.movie-item').forEach((item, index) => {
        item.style.opacity = '0';
        item.style.animationDelay = `${index * 0.1}s`;
        observer.observe(item);
    });
}

// Keyboard Navigation
document.addEventListener('keydown', function(e) {
    // Press '/' to focus search
    const searchInput = document.querySelector('.search-input');
    if (e.key === '/' && document.activeElement !== searchInput) {
        e.preventDefault();
        searchInput?.focus();
    }
    
    // Press 'Escape' to blur search
    if (e.key === 'Escape' && document.activeElement === searchInput) {
        searchInput?.blur();
    }
    
    // Arrow keys for hero slider
    if (e.key === 'ArrowLeft') {
        const prevSlide = (currentSlide - 1 + slides.length) % slides.length;
        showSlide(prevSlide);
        stopSlideShow();
        startSlideShow();
    }
    
    if (e.key === 'ArrowRight') {
        const nextSlide = (currentSlide + 1) % slides.length;
        showSlide(nextSlide);
        stopSlideShow();
        startSlideShow();
    }
});

// Touch/Swipe Support for Mobile
let touchStartX = 0;
let touchEndX = 0;

const heroSection = document.querySelector('.hero-section');
if (heroSection) {
    heroSection.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
    });
    
    heroSection.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe();
    });
}

function handleSwipe() {
    const swipeThreshold = 50;
    const diff = touchStartX - touchEndX;
    
    if (Math.abs(diff) > swipeThreshold) {
        if (diff > 0) {
            // Swipe left - next slide
            const nextSlide = (currentSlide + 1) % slides.length;
            showSlide(nextSlide);
        } else {
            // Swipe right - previous slide
            const prevSlide = (currentSlide - 1 + slides.length) % slides.length;
            showSlide(prevSlide);
        }
        stopSlideShow();
        startSlideShow();
    }
}

// Performance Optimization
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// Apply throttling to scroll events
window.addEventListener('scroll', throttle(() => {
    // Scroll-based animations can go here
}, 100));

// Utility Functions
function toggleMobileMenu() {
    const mobileToggle = document.querySelector('.mobile-menu-toggle');
    const navbarCenter = document.querySelector('.navbar-center');
    const navbarRight = document.querySelector('.navbar-right');
    
    if (!mobileToggle) return;
    
    const isCenterActive = navbarCenter.classList.contains('active');
    const isRightActive = navbarRight.classList.contains('active');
    
    if (isCenterActive || isRightActive) {
        navbarCenter.classList.remove('active');
        navbarRight.classList.remove('active');
        mobileToggle.innerHTML = '<i class="fas fa-bars"></i>';
    } else {
        navbarCenter.classList.add('active');
        mobileToggle.innerHTML = '<i class="fas fa-times"></i>';
    }
}

console.log('TickHub Premium UI initialized successfully!');
