
document.addEventListener('DOMContentLoaded', () => {
  const header = document.querySelector('header');
  const menu = document.querySelector('.menu');
  const nav = document.querySelector('nav');
  const progress = document.querySelector('.progress');
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  // Header compact state and reading progress.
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
  window.addEventListener('scroll', updateHeader, { passive: true });

  // Mobile navigation.
  if (menu && nav) {
    const closeMenu = () => {
      nav.classList.remove('open');
      menu.setAttribute('aria-expanded', 'false');
      menu.textContent = '☰';
    };

    menu.setAttribute('aria-expanded', 'false');

    menu.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(open));
      menu.textContent = open ? '×' : '☰';
    });

    nav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeMenu();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 620) closeMenu();
    }, { passive: true });
  }

  // Reveal animations.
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
    }, { threshold: 0.12 });

    revealItems.forEach(item => {
      item.classList.add('reveal');
      observer.observe(item);
    });
  } else {
    revealItems.forEach(item => item.classList.add('visible'));
  }

  // Skill-card pointer tilt.
  if (!reducedMotion && window.matchMedia('(pointer: fine)').matches) {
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

  // Continuous curved 3D project gallery.
  const carousel = document.querySelector('.projects-carousel');
  const track = document.querySelector('#projects-track');

  if (carousel && track) {
    const originalCards = Array.from(
      track.querySelectorAll('.project-card')
    );

    const prev = carousel.querySelector('.carousel-prev');
    const next = carousel.querySelector('.carousel-next');
    const dots = carousel.querySelector('.carousel-dots');
    const count = carousel.querySelector('.carousel-count');

    if (originalCards.length) {
      let baseWidth = 0;
      let rafId = 0;
      let lastFrame = 0;
      let autoRunning = false;
      let interactionPaused = false;
      let resumeTimer = 0;
      let pointerStart = null;
      let activeIndex = 0;
      let scrollSettleTimer = 0;

      // Duplicate cards for seamless infinite movement.
      originalCards.forEach(card => {
        const clone = card.cloneNode(true);
        clone.classList.add('is-clone');
        clone.setAttribute('aria-hidden', 'true');

        clone.querySelectorAll('a, button, input, [tabindex]').forEach(el => {
          el.setAttribute('tabindex', '-1');
        });

        track.appendChild(clone);
      });

      const allCards = Array.from(
        track.querySelectorAll('.project-card')
      );

      const measure = () => {
        baseWidth = originalCards.reduce((total, card, index) => {
          const style = getComputedStyle(card);

          const margin =
            (parseFloat(style.marginLeft) || 0) +
            (parseFloat(style.marginRight) || 0);

          return total +
            card.getBoundingClientRect().width +
            margin +
            (index < originalCards.length - 1
              ? parseFloat(getComputedStyle(track).gap) || 0
              : 0);
        }, 0);

        baseWidth += parseFloat(getComputedStyle(track).gap) || 0;

        updateCurve();
        updatePagination();
      };

      const normalizeLoop = () => {
        if (baseWidth <= 0) return;

        if (track.scrollLeft >= baseWidth) {
          track.scrollLeft -= baseWidth;
        } else if (track.scrollLeft < 0) {
          track.scrollLeft += baseWidth;
        }
      };

      // Create the 3D curved arrangement.
      const updateCurve = () => {
        const bounds = track.getBoundingClientRect();
        const centerX = bounds.left + bounds.width / 2;
        const halfWidth = Math.max(bounds.width / 2, 1);

        allCards.forEach(card => {
          const rect = card.getBoundingClientRect();
          const cardCenter = rect.left + rect.width / 2;

          const normalized = Math.max(
            -1.35,
            Math.min(1.35, (cardCenter - centerX) / halfWidth)
          );

          const abs = Math.min(1, Math.abs(normalized));

          const rotateY = normalized * -23;
          const translateY = Math.pow(abs, 1.65) * 54;
          const translateZ = -Math.pow(abs, 1.5) * 105;
          const scale = 1 - abs * 0.075;

          card.style.transform =
            `translate3d(0, ${translateY.toFixed(1)}px, ` +
            `${translateZ.toFixed(1)}px) ` +
            `rotateY(${rotateY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

          card.style.zIndex = String(
            100 - Math.round(abs * 50)
          );
        });
      };

      const nearestCardPosition = () => {
        const bounds = track.getBoundingClientRect();
        const center = bounds.left + bounds.width / 2;

        let nearest = 0;
        let distance = Infinity;

        allCards.forEach((card, index) => {
          const rect = card.getBoundingClientRect();
          const d = Math.abs(rect.left + rect.width / 2 - center);

          if (d < distance) {
            distance = d;
            nearest = index;
          }
        });

        return nearest;
      };

      const updatePagination = () => {
        activeIndex =
          nearestCardPosition() % originalCards.length;

        if (dots) {
          dots.querySelectorAll('button').forEach((dot, index) => {
            dot.setAttribute(
              'aria-current',
              String(index === activeIndex)
            );
          });
        }

        if (count) {
          count.textContent =
            `${String(activeIndex + 1).padStart(2, '0')} / ` +
            `${String(originalCards.length).padStart(2, '0')}`;
        }
      };

      // Navigate to the nearest matching card in the infinite loop.
      const scrollToCard = index => {
        const wanted =
          (index + originalCards.length) % originalCards.length;

        const trackRect = track.getBoundingClientRect();
        const center = trackRect.left + trackRect.width / 2;

        let target = null;
        let nearestDistance = Infinity;

        allCards.forEach((card, position) => {
          if (position % originalCards.length !== wanted) return;

          const rect = card.getBoundingClientRect();
          const distance = Math.abs(
            rect.left + rect.width / 2 - center
          );

          if (distance < nearestDistance) {
            nearestDistance = distance;
            target = card;
          }
        });

        if (!target) return;

        const cardRect = target.getBoundingClientRect();
        const delta =
          cardRect.left + cardRect.width / 2 - center;

        track.scrollTo({
          left: track.scrollLeft + delta,
          behavior: reducedMotion ? 'auto' : 'smooth'
        });
      };

      // Pagination dots.
      const buildDots = () => {
        if (!dots) return;

        dots.replaceChildren();

        originalCards.forEach((card, index) => {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.setAttribute('aria-label', `Show project ${index + 1}`);

          dot.addEventListener('click', () => {
            pauseForInteraction();
            scrollToCard(index);
          });

          dots.appendChild(dot);
        });

        updatePagination();
      };

      // Slow continuous movement.
      const speed = 15; // Pixels per second.

      const animate = timestamp => {
        if (!autoRunning) return;

        if (!lastFrame) lastFrame = timestamp;

        const delta = Math.min(timestamp - lastFrame, 40);
        lastFrame = timestamp;

        if (!interactionPaused && !document.hidden) {
          track.scrollLeft += speed * delta / 1000;

          normalizeLoop();
          updateCurve();
          updatePagination();
        }

        rafId = requestAnimationFrame(animate);
      };

      const startAuto = () => {
        if (reducedMotion || autoRunning || document.hidden) return;

        autoRunning = true;
        lastFrame = 0;
        rafId = requestAnimationFrame(animate);
      };

      const stopAuto = () => {
        autoRunning = false;

        if (rafId) cancelAnimationFrame(rafId);

        rafId = 0;
        lastFrame = 0;
      };

      const pauseForInteraction = () => {
        interactionPaused = true;
        window.clearTimeout(resumeTimer);
        resumeTimer = 0;
      };

      const resumeAfterInteraction = () => {
        window.clearTimeout(resumeTimer);

        resumeTimer = window.setTimeout(() => {
          interactionPaused = false;
        }, 1800);
      };

      // Native scrolling and trackpad support.
      track.addEventListener('scroll', () => {
        normalizeLoop();
        updateCurve();

        window.clearTimeout(scrollSettleTimer);

        scrollSettleTimer = window.setTimeout(
          updatePagination,
          90
        );
      }, { passive: true });

      // Previous and next.
      prev?.addEventListener('click', () => {
        pauseForInteraction();
        scrollToCard(activeIndex - 1);
        resumeAfterInteraction();
      });

      next?.addEventListener('click', () => {
        pauseForInteraction();
        scrollToCard(activeIndex + 1);
        resumeAfterInteraction();
      });

      // Keyboard navigation.
      track.addEventListener('keydown', event => {
        if (
          event.key === 'ArrowLeft' ||
          event.key === 'ArrowRight'
        ) {
          event.preventDefault();
          pauseForInteraction();

          scrollToCard(
            activeIndex + (event.key === 'ArrowRight' ? 1 : -1)
          );

          resumeAfterInteraction();

        } else if (event.key === 'Home') {
          event.preventDefault();
          pauseForInteraction();
          scrollToCard(0);
          resumeAfterInteraction();

        } else if (event.key === 'End') {
          event.preventDefault();
          pauseForInteraction();
          scrollToCard(originalCards.length - 1);
          resumeAfterInteraction();
        }
      });

      // Pause while visitors interact.
      carousel.addEventListener('mouseenter', pauseForInteraction);
      carousel.addEventListener('mouseleave', resumeAfterInteraction);
      carousel.addEventListener('focusin', pauseForInteraction);

      carousel.addEventListener('focusout', event => {
        if (!carousel.contains(event.relatedTarget)) {
          resumeAfterInteraction();
        }
      });

      track.addEventListener(
        'touchstart',
        pauseForInteraction,
        { passive: true }
      );

      track.addEventListener(
        'touchend',
        resumeAfterInteraction,
        { passive: true }
      );

      track.addEventListener(
        'touchcancel',
        resumeAfterInteraction,
        { passive: true }
      );

      // Desktop mouse dragging.
      track.addEventListener('pointerdown', event => {
        if (
          event.pointerType !== 'mouse' ||
          event.button !== 0 ||
          event.target.closest('a, button')
        ) return;

        pauseForInteraction();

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

        normalizeLoop();
      });

      const finishDrag = () => {
        if (!pointerStart) return;

        pointerStart = null;
        track.classList.remove('is-dragging');
        resumeAfterInteraction();
      };

      track.addEventListener('pointerup', finishDrag);
      track.addEventListener('pointercancel', finishDrag);
      track.addEventListener('lostpointercapture', finishDrag);

      // Stop animation when the browser tab is hidden.
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          stopAuto();
        } else {
          startAuto();
        }
      });

      // Initialize after layout is ready.
      requestAnimationFrame(() => {
        measure();
        buildDots();
        startAuto();
      });

      window.addEventListener('resize', measure, { passive: true });
    }
  }

  // Current year.
  const year = document.querySelector('#year');

  if (year) {
    year.textContent = new Date().getFullYear();
  }
});
