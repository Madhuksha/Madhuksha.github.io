document.addEventListener('DOMContentLoaded', () => {
  const header = document.querySelector('header');
  const menu = document.querySelector('.menu');
  const nav = document.querySelector('nav');
  const progress = document.querySelector('.progress');

  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  // ==========================================
  // HEADER AND SCROLL PROGRESS
  // ==========================================

  const updateHeader = () => {
    const maxScroll =
      document.documentElement.scrollHeight - window.innerHeight;

    if (progress) {
      progress.style.width =
        `${maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0}%`;
    }

    if (header) {
      header.classList.toggle('compact', window.scrollY > 35);
    }
  };

  updateHeader();

  window.addEventListener('scroll', updateHeader, {
    passive: true
  });


  // ==========================================
  // RESPONSIVE MOBILE NAVIGATION
  // ==========================================

  if (menu && nav) {
    const closeMenu = () => {
      nav.classList.remove('open');
      menu.setAttribute('aria-expanded', 'false');
      menu.textContent = '☰';
    };

    menu.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('open');

      menu.setAttribute('aria-expanded', String(isOpen));
      menu.textContent = isOpen ? '×' : '☰';
    });

    nav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        closeMenu();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 620) {
        closeMenu();
      }
    });
  }


  // ==========================================
  // SCROLL REVEAL ANIMATIONS
  // ==========================================

  const revealItems = document.querySelectorAll(
    '.section, .contact, .project'
  );

  if (
    'IntersectionObserver' in window &&
    !reducedMotion
  ) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12
    });

    revealItems.forEach(item => {
      item.classList.add('reveal');
      observer.observe(item);
    });

  } else {
    revealItems.forEach(item => {
      item.classList.add('visible');
    });
  }


  // ==========================================
  // SKILL CARD POINTER EFFECT
  // ==========================================

  if (
    !reducedMotion &&
    window.matchMedia('(pointer: fine)').matches
  ) {
    document.querySelectorAll('.skill').forEach(card => {

      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();

        const x =
          (event.clientX - rect.left) / rect.width - 0.5;

        const y =
          (event.clientY - rect.top) / rect.height - 0.5;

        card.style.transform =
          `perspective(800px) rotateX(${-y * 5}deg) ` +
          `rotateY(${x * 6}deg) translateY(-3px)`;
      });

      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });

    });
  }


  // ==========================================
  // CURVED PROJECT CAROUSEL
  // ==========================================

  const track = document.querySelector('#projects-track');
  const carousel = document.querySelector('.projects-carousel');

  if (track && carousel) {

    const cards = Array.from(
      track.querySelectorAll('.project-card')
    );

    const prev = carousel.querySelector('.carousel-prev');
    const next = carousel.querySelector('.carousel-next');
    const dots = carousel.querySelector('.carousel-dots');
    const count = carousel.querySelector('.carousel-count');

    let activeIndex = 0;
    let scrollTimer = 0;
    let autoplayTimer = 0;
    let pointerStart = null;
    let interactionPaused = false;


    // ------------------------------------------
    // RESPONSIVE VISIBLE CARD COUNT
    // ------------------------------------------

    const visibleCards = () => {
      return window.innerWidth > 620 ? 2 : 1;
    };

    const maxIndex = () => {
      return Math.max(
        0,
        cards.length - visibleCards()
      );
    };


    // ------------------------------------------
    // CAROUSEL CARD WIDTH
    // ------------------------------------------

    const stepSize = () => {
      if (!cards[0]) return 0;

      const styles = getComputedStyle(track);

      const gap =
        parseFloat(styles.columnGap || styles.gap) || 0;

      return (
        cards[0].getBoundingClientRect().width + gap
      );
    };


    // ------------------------------------------
    // CURVED CARD POSITIONING
    // ------------------------------------------

    const updateCurve = () => {

      const trackRect = track.getBoundingClientRect();

      const center =
        trackRect.left + trackRect.width / 2;

      const radius = Math.max(
        trackRect.width / 2,
        1
      );

      cards.forEach(card => {

        const rect = card.getBoundingClientRect();

        const cardCenter =
          rect.left + rect.width / 2;

        const distance = Math.max(
          -1,
          Math.min(
            1,
            (cardCenter - center) / radius
          )
        );

        const curve = Math.abs(distance);

        // Outer cards move slightly downward.
        const verticalOffset = curve * 22;

        // Slight rotation creates the curved gallery effect.
        const rotation = distance * -2.6;

        // Very subtle scale adjustment.
        const scale = 1 - curve * 0.018;

        card.style.setProperty(
          '--curve-y',
          `${verticalOffset.toFixed(2)}px`
        );

        card.style.setProperty(
          '--curve-rotate',
          `${rotation.toFixed(2)}deg`
        );

        card.style.setProperty(
          '--curve-scale',
          scale.toFixed(3)
        );

      });
    };


    // ------------------------------------------
    // UPDATE NAVIGATION AND PAGINATION
    // ------------------------------------------

    const updateControls = () => {

      const max = maxIndex();

      if (prev) {
        prev.disabled = activeIndex <= 0;
      }

      if (next) {
        next.disabled = activeIndex >= max;
      }

      if (count) {
        count.textContent =
          `${String(activeIndex + 1).padStart(2, '0')} / ` +
          `${String(max + 1).padStart(2, '0')}`;
      }

      if (dots) {
        dots.querySelectorAll('button').forEach(
          (dot, index) => {

            dot.setAttribute(
              'aria-current',
              String(index === activeIndex)
            );

          }
        );
      }
    };


    // ------------------------------------------
    // MOVE TO SELECTED PROJECT POSITION
    // ------------------------------------------

    const goTo = (index, smooth = true) => {

      activeIndex = Math.max(
        0,
        Math.min(maxIndex(), index)
      );

      track.scrollTo({
        left: activeIndex * stepSize(),

        behavior:
          smooth && !reducedMotion
            ? 'smooth'
            : 'auto'
      });

      updateControls();
      updateCurve();
    };


    // ------------------------------------------
    // GENERATE PAGINATION DOTS
    // ------------------------------------------

    const buildDots = () => {

      if (!dots) return;

      dots.replaceChildren();

      for (
        let index = 0;
        index <= maxIndex();
        index += 1
      ) {

        const dot = document.createElement('button');

        dot.type = 'button';

        dot.setAttribute(
          'aria-label',
          `Go to project position ${index + 1}`
        );

        dot.addEventListener('click', () => {
          pauseAutoplay();
          goTo(index);
        });

        dots.appendChild(dot);
      }

      updateControls();
    };


    // ------------------------------------------
    // SYNCHRONIZE MANUAL SCROLLING
    // ------------------------------------------

    const syncFromScroll = () => {

      const step = stepSize();

      if (!step) return;

      activeIndex = Math.max(
        0,
        Math.min(
          maxIndex(),
          Math.round(track.scrollLeft / step)
        )
      );

      updateControls();
      updateCurve();
    };


    // ------------------------------------------
    // AUTOPLAY CONTROLS
    // ------------------------------------------

    const pauseAutoplay = () => {

      interactionPaused = true;

      window.clearInterval(autoplayTimer);

      autoplayTimer = 0;
    };


    const startAutoplay = () => {

      window.clearInterval(autoplayTimer);

      if (
        reducedMotion ||
        document.hidden ||
        interactionPaused ||
        cards.length < 2
      ) {
        return;
      }

      // Move to the next position every 6.5 seconds.
      autoplayTimer = window.setInterval(() => {

        if (activeIndex >= maxIndex()) {

          // Return to the first position smoothly.
          goTo(0, false);

        } else {

          goTo(activeIndex + 1, true);

        }

      }, 6500);
    };


    const resumeAutoplay = () => {

      interactionPaused = false;

      startAutoplay();
    };


    // ------------------------------------------
    // PREVIOUS AND NEXT BUTTONS
    // ------------------------------------------

    if (prev) {
      prev.addEventListener('click', () => {

        pauseAutoplay();

        goTo(activeIndex - 1);

      });
    }

    if (next) {
      next.addEventListener('click', () => {

        pauseAutoplay();

        goTo(activeIndex + 1);

      });
    }


    // ------------------------------------------
    // TRACK SCROLL EVENT
    // ------------------------------------------

    track.addEventListener('scroll', () => {

      window.clearTimeout(scrollTimer);

      scrollTimer = window.setTimeout(
        syncFromScroll,
        65
      );

      updateCurve();

    }, {
      passive: true
    });


    // ------------------------------------------
    // KEYBOARD NAVIGATION
    // ------------------------------------------

    track.addEventListener('keydown', event => {

      if (event.key === 'ArrowRight') {

        event.preventDefault();

        pauseAutoplay();

        goTo(activeIndex + 1);

      } else if (event.key === 'ArrowLeft') {

        event.preventDefault();

        pauseAutoplay();

        goTo(activeIndex - 1);

      } else if (event.key === 'Home') {

        event.preventDefault();

        pauseAutoplay();

        goTo(0);

      } else if (event.key === 'End') {

        event.preventDefault();

        pauseAutoplay();

        goTo(maxIndex());

      }

    });


    // ------------------------------------------
    // PAUSE WHEN VISITORS INTERACT
    // ------------------------------------------

    carousel.addEventListener(
      'mouseenter',
      pauseAutoplay
    );

    carousel.addEventListener(
      'mouseleave',
      resumeAutoplay
    );

    carousel.addEventListener(
      'focusin',
      pauseAutoplay
    );

    carousel.addEventListener('focusout', event => {

      if (!carousel.contains(event.relatedTarget)) {
        resumeAutoplay();
      }

    });

    track.addEventListener(
      'touchstart',
      pauseAutoplay,
      { passive: true }
    );

    track.addEventListener(
      'touchend',
      resumeAutoplay,
      { passive: true }
    );

    track.addEventListener(
      'touchcancel',
      resumeAutoplay,
      { passive: true }
    );


    // ------------------------------------------
    // DESKTOP MOUSE DRAG
    // ------------------------------------------

    track.addEventListener('pointerdown', event => {

      if (
        event.pointerType !== 'mouse' ||
        event.button !== 0 ||
        event.target.closest('a, button')
      ) {
        return;
      }

      pauseAutoplay();

      pointerStart = {
        x: event.clientX,
        scrollLeft: track.scrollLeft
      };

      track.classList.add('is-dragging');

      track.setPointerCapture(event.pointerId);

    });


    track.addEventListener('pointermove', event => {

      if (!pointerStart) return;

      track.scrollLeft =
        pointerStart.scrollLeft -
        (event.clientX - pointerStart.x);

    });


    const endDrag = () => {

      if (!pointerStart) return;

      pointerStart = null;

      track.classList.remove('is-dragging');

      syncFromScroll();

    };


    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    track.addEventListener('lostpointercapture', endDrag);


    // ------------------------------------------
    // PAUSE WHEN TAB IS NOT VISIBLE
    // ------------------------------------------

    document.addEventListener(
      'visibilitychange',
      () => {

        if (document.hidden) {

          window.clearInterval(autoplayTimer);

          autoplayTimer = 0;

        } else {

          startAutoplay();

        }

      }
    );


    // ------------------------------------------
    // INITIALIZE CAROUSEL
    // ------------------------------------------

    buildDots();

    updateCurve();

    startAutoplay();


    // ------------------------------------------
    // HANDLE SCREEN RESIZING
    // ------------------------------------------

    window.addEventListener('resize', () => {

      const previousIndex = activeIndex;

      buildDots();

      goTo(
        Math.min(previousIndex, maxIndex()),
        false
      );

      updateCurve();

    }, {
      passive: true
    });

  }


  // ==========================================
  // AUTOMATIC COPYRIGHT YEAR
  // ==========================================

  const year = document.querySelector('#year');

  if (year) {
    year.textContent = new Date().getFullYear();
  }

});
