
document.addEventListener('DOMContentLoaded', () => {
  const header = document.querySelector('header');
  const menu = document.querySelector('.menu');
  const nav = document.querySelector('nav');
  const progress = document.querySelector('.progress');
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  // Header state and reading progress.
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

  // Accessible mobile navigation.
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

  // Reveal sections as they enter the viewport.
  const revealItems = document.querySelectorAll(
    '.section, .contact, .project'
  );

  if ('IntersectionObserver' in window && !reducedMotion) {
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

  // Subtle pointer tilt on skill cards.
  // Disabled for touch devices and reduced motion.
  if (
    !reducedMotion &&
    window.matchMedia('(pointer: fine)').matches
  ) {
    document.querySelectorAll('.skill').forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();

        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;

        card.style.transform =
          `perspective(800px) rotateX(${-y * 5}deg) ` +
          `rotateY(${x * 6}deg) translateY(-3px)`;
      });

      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  // Modern responsive project carousel.
  // Native scrolling provides touch-friendly movement.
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
    let pointerStart = null;

    // Calculate the width of one carousel step.
    const stepSize = () => {
      const first = cards[0];

      if (!first) return 0;

      const styles = getComputedStyle(track);

      const gap = parseFloat(
        styles.columnGap || styles.gap
      ) || 0;

      return first.getBoundingClientRect().width + gap;
    };

    // Show two cards on larger screens and one on mobile.
    const maxIndex = () => {
      const visibleCards = window.innerWidth > 620 ? 2 : 1;

      return Math.max(
        0,
        cards.length - visibleCards
      );
    };

    // Navigate to a selected position.
    const goTo = (index, smooth = true) => {
      activeIndex = Math.max(
        0,
        Math.min(maxIndex(), index)
      );

      track.scrollTo({
        left: activeIndex * stepSize(),
        behavior: smooth && !reducedMotion
          ? 'smooth'
          : 'auto'
      });

      updateControls();
    };

    // Update arrows, pagination and position counter.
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

            dot.setAttribute(
              'aria-label',
              `Go to project position ${index + 1}`
            );
          }
        );
      }
    };

    // Generate pagination dots.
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
          goTo(index);
        });

        dots.appendChild(dot);
      }

      updateControls();
    };

    // Keep pagination synchronized with manual scrolling.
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
    };

    // Previous and next buttons.
    if (prev) {
      prev.addEventListener('click', () => {
        goTo(activeIndex - 1);
      });
    }

    if (next) {
      next.addEventListener('click', () => {
        goTo(activeIndex + 1);
      });
    }

    // Detect swipe and manual scrolling.
    track.addEventListener('scroll', () => {
      window.clearTimeout(scrollTimer);

      scrollTimer = window.setTimeout(
        syncFromScroll,
        70
      );
    }, {
      passive: true
    });

    // Keyboard navigation.
    track.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goTo(activeIndex + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goTo(activeIndex - 1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        goTo(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        goTo(maxIndex());
      }
    });

    // Mouse dragging on desktop.
    // Links and buttons remain clickable.
    track.addEventListener('pointerdown', event => {
      if (
        event.pointerType !== 'mouse' ||
        event.button !== 0 ||
        event.target.closest('a, button')
      ) {
        return;
      }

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

    // Initialize carousel.
    buildDots();

    // Recalculate layout after screen resizing.
    window.addEventListener('resize', () => {
      const previousIndex = activeIndex;

      buildDots();

      goTo(
        Math.min(previousIndex, maxIndex()),
        false
      );
    }, {
      passive: true
    });
  }

  // Automatically update copyright year.
  const year = document.querySelector('#year');

  if (year) {
    year.textContent = new Date().getFullYear();
  }
});
