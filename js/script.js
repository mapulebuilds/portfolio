/* ==========================================================================
   Brightness Mapule Masilela — Portfolio interactions
   Vanilla JavaScript, no dependencies. Everything here is progressive:
   the site remains readable and navigable if a feature is unavailable.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var prefersReduced = function () { return reduceMotion.matches; };

  /* ----------------------------------------------------------------------
     Embedded documents (single-file build)
     ----------------------------------------------------------------------
     The standalone index.html embeds the CV and certificate PDFs as base64
     so that View / Download links work even when the page is opened on its
     own. Multi-file builds simply skip this block and use the relative PDF
     URLs already present in the markup.
     ---------------------------------------------------------------------- */
  var embeddedDocsEl = doc.getElementById('embedded-docs');
  if (embeddedDocsEl) {
    try {
      var embeddedDocs = JSON.parse(embeddedDocsEl.textContent || '{}');
      var docUrls = {};

      Object.keys(embeddedDocs).forEach(function (key) {
        var binary = window.atob(embeddedDocs[key]);
        var bytes = new Uint8Array(binary.length);
        for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        docUrls[key] = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      });

      Array.prototype.forEach.call(doc.querySelectorAll('a[data-doc]'), function (link) {
        var url = docUrls[link.getAttribute('data-doc')];
        if (url) link.setAttribute('href', url);
      });
    } catch (error) {
      // If anything goes wrong, the original relative links remain in place.
    }
  }

  /* ----------------------------------------------------------------------
     Header state + active navigation link
     ---------------------------------------------------------------------- */
  var header = doc.getElementById('site-header');
  var navLinks = Array.prototype.slice.call(doc.querySelectorAll('[data-nav-link]'));
  var sections = ['about', 'experience', 'skills', 'projects', 'certificates', 'contact']
    .map(function (id) { return doc.getElementById(id); })
    .filter(Boolean);

  var ticking = false;

  function updateScrollState() {
    ticking = false;

    if (header) {
      header.classList.toggle('is-scrolled', window.scrollY > 24);
    }

    var marker = window.scrollY + window.innerHeight * 0.34;
    var currentId = '';

    sections.forEach(function (section) {
      var top = section.getBoundingClientRect().top + window.scrollY;
      if (marker >= top) currentId = section.id;
    });

    // If the contact section is shorter than the viewport, make sure it
    // still becomes active when the page is scrolled to the very bottom.
    if (window.innerHeight + window.scrollY >= doc.documentElement.scrollHeight - 4) {
      currentId = 'contact';
    }

    navLinks.forEach(function (link) {
      var isActive = link.getAttribute('href') === '#' + currentId;
      link.classList.toggle('is-active', isActive);
      if (isActive) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function requestScrollUpdate() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateScrollState);
    }
  }

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate, { passive: true });
  updateScrollState();

  /* ----------------------------------------------------------------------
     Mobile navigation
     ---------------------------------------------------------------------- */
  var navToggle = doc.querySelector('.nav-toggle');
  var mobileNav = doc.getElementById('mobile-nav');
  var navOpen = false;
  var lastFocused = null;

  function setNavState(open, returnFocus) {
    if (!navToggle || !mobileNav) return;

    if (!open && mobileNav.contains(doc.activeElement)) {
      // Move focus out before hiding the menu from assistive technology,
      // otherwise the focused link sits inside an aria-hidden subtree.
      var focusTarget = (returnFocus && lastFocused && doc.contains(lastFocused) && lastFocused.offsetParent !== null)
        ? lastFocused
        : navToggle;
      if (focusTarget.offsetParent !== null) {
        focusTarget.focus({ preventScroll: true });
      } else if (doc.activeElement && typeof doc.activeElement.blur === 'function') {
        doc.activeElement.blur();
      }
    }

    navOpen = open;

    var toggleLabel = navToggle.querySelector('.nav-toggle__label');
    if (toggleLabel) toggleLabel.textContent = open ? 'Close' : 'Menu';
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    mobileNav.classList.toggle('is-open', open);
    mobileNav.setAttribute('aria-hidden', String(!open));
    if ('inert' in mobileNav) mobileNav.inert = !open;
    doc.body.classList.toggle('nav-open', open);

    if (open) {
      lastFocused = doc.activeElement;
      var firstLink = mobileNav.querySelector('a[href]');
      if (firstLink) {
        var focusFirst = function () {
          if (navOpen) firstLink.focus({ preventScroll: true });
        };
        // Wait for the opening transition to make the overlay focusable,
        // with a delayed retry for busy devices that paint slowly.
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(focusFirst);
        });
        window.setTimeout(focusFirst, 260);
      }
    } else if (returnFocus && lastFocused && doc.activeElement !== lastFocused) {
      if (lastFocused.offsetParent !== null) lastFocused.focus({ preventScroll: true });
    }
  }

  if (navToggle && mobileNav) {
    navToggle.addEventListener('click', function () {
      setNavState(!navOpen, true);
    });

    doc.addEventListener('keydown', function (event) {
      if (!navOpen) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        setNavState(false, true);
        return;
      }

      if (event.key !== 'Tab') return;

      // Keep keyboard focus inside the open menu + its toggle button.
      var focusable = Array.prototype.slice.call(
        mobileNav.querySelectorAll('a[href], button:not([disabled])')
      );
      focusable.unshift(navToggle);

      var first = focusable[0];
      var last = focusable[focusable.length - 1];

      if (event.shiftKey && doc.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && doc.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (navOpen && window.innerWidth > 1060) setNavState(false, false);
    }, { passive: true });
  }

  /* ----------------------------------------------------------------------
     Anchor navigation (smooth scroll, closes the mobile menu first)
     ---------------------------------------------------------------------- */
  doc.addEventListener('click', function (event) {
    var link = event.target.closest ? event.target.closest('a[href^="#"]') : null;
    if (!link) return;

    var hash = link.getAttribute('href');
    if (!hash || hash === '#') return;

    var target = doc.getElementById(hash.slice(1));
    if (!target) return;

    event.preventDefault();

    if (navOpen) setNavState(false, false);

    var scroll = function () {
      target.scrollIntoView({
        behavior: prefersReduced() ? 'auto' : 'smooth',
        block: 'start'
      });
    };

    // Let the menu begin closing before scrolling on small screens.
    if (navOpen) {
      window.setTimeout(scroll, 60);
    } else {
      scroll();
    }

    if (history.replaceState) {
      history.replaceState(null, '', hash);
    }
  });

  /* ----------------------------------------------------------------------
     Scroll reveals with a gentle stagger inside each group
     ---------------------------------------------------------------------- */
  var revealEls = Array.prototype.slice.call(doc.querySelectorAll('.reveal'));

  function showAllReveals() {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  if (revealEls.length) {
    if (prefersReduced() || !('IntersectionObserver' in window)) {
      showAllReveals();
    } else {
      revealEls.forEach(function (el) {
        var siblings = el.parentElement
          ? Array.prototype.filter.call(el.parentElement.children, function (child) {
              return child.classList.contains('reveal');
            })
          : [];
        var index = Math.max(0, siblings.indexOf(el));
        el.style.setProperty('--reveal-delay', Math.min(index * 85, 340) + 'ms');
      });

      var revealObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      }, {
        threshold: 0.1,
        rootMargin: '0px 0px -7% 0px'
      });

      revealEls.forEach(function (el) { revealObserver.observe(el); });
    }
  }

  /* ----------------------------------------------------------------------
     Soft pointer spotlight on the skill cards
     ---------------------------------------------------------------------- */
  var spotCards = Array.prototype.slice.call(doc.querySelectorAll('[data-spot]'));

  spotCards.forEach(function (card) {
    card.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch') return;
      var rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((event.clientX - rect.left) / rect.width * 100).toFixed(1) + '%');
      card.style.setProperty('--my', ((event.clientY - rect.top) / rect.height * 100).toFixed(1) + '%');
    }, { passive: true });
  });

  /* ----------------------------------------------------------------------
     Contact form
     ----------------------------------------------------------------------
     Two honest modes:
       1. If the form has a non-empty data-endpoint (for example a Formspree
          endpoint), the message is POSTed there as JSON.
       2. Otherwise the form composes a pre-filled email in the visitor's
          email app. No message is ever pretended to have been sent.
     ---------------------------------------------------------------------- */
  var form = doc.getElementById('contact-form');
  if (form) {
    var submitBtn = form.querySelector('.form__submit');
    var submitLabel = form.querySelector('.form__submit-label');
    var statusEl = doc.getElementById('contact-status');
    var endpoint = (form.getAttribute('data-endpoint') || '').trim();
    var defaultLabel = submitLabel ? submitLabel.textContent : 'Send message';

    var fields = {
      name: {
        input: doc.getElementById('contact-name'),
        error: doc.getElementById('contact-name-error'),
        validate: function (value) {
          if (value.trim().length < 2) return 'Please enter your name.';
          return '';
        }
      },
      email: {
        input: doc.getElementById('contact-email'),
        error: doc.getElementById('contact-email-error'),
        validate: function (value) {
          if (!value.trim()) return 'Please enter your email address.';
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())) return 'Please enter a valid email address.';
          return '';
        }
      },
      message: {
        input: doc.getElementById('contact-message'),
        error: doc.getElementById('contact-message-error'),
        validate: function (value) {
          if (value.trim().length < 10) return 'Please add a short message (at least 10 characters).';
          return '';
        }
      }
    };

    var fieldKeys = Object.keys(fields);

    function validateField(key) {
      var field = fields[key];
      var message = field.validate(field.input.value);
      field.error.textContent = message;
      if (message) {
        field.input.setAttribute('aria-invalid', 'true');
      } else {
        field.input.removeAttribute('aria-invalid');
      }
      return !message;
    }

    fieldKeys.forEach(function (key) {
      var field = fields[key];
      field.input.addEventListener('blur', function () {
        if (field.input.value.trim() !== '' || field.input.getAttribute('aria-invalid') === 'true') {
          validateField(key);
        }
      });
      field.input.addEventListener('input', function () {
        if (field.input.getAttribute('aria-invalid') === 'true' && field.validate(field.input.value) === '') {
          field.error.textContent = '';
          field.input.removeAttribute('aria-invalid');
        }
      });
    });

    function setStatus(message, type) {
      if (!statusEl) return;
      statusEl.textContent = message || '';
      statusEl.classList.remove('is-success', 'is-error');
      if (type) statusEl.classList.add('is-' + type);
    }

    function setSending(sending) {
      if (submitBtn) submitBtn.disabled = sending;
      if (submitLabel) submitLabel.textContent = sending ? 'Sending…' : defaultLabel;
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      // Honeypot: quietly ignore bots that fill the hidden field.
      var gotcha = form.querySelector('[name="_gotcha"]');
      if (gotcha && gotcha.value.trim() !== '') return;

      var valid = true;
      var firstInvalid = null;

      fieldKeys.forEach(function (key) {
        var ok = validateField(key);
        if (!ok) {
          valid = false;
          if (!firstInvalid) firstInvalid = fields[key].input;
        }
      });

      if (!valid) {
        setStatus('Please check the highlighted fields and try again.', 'error');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      var name = fields.name.input.value.trim();
      var email = fields.email.input.value.trim();
      var message = fields.message.input.value.trim();

      // Mode 1: configured endpoint (e.g. Formspree)
      if (endpoint) {
        setSending(true);
        setStatus('Sending your message…', '');

        fetch(endpoint, {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: name,
            email: email,
            message: message,
            _subject: 'Portfolio enquiry from ' + name,
            _gotcha: ''
          })
        }).then(function (response) {
          if (!response.ok) throw new Error('Request failed');
          form.reset();
          fieldKeys.forEach(function (key) {
            fields[key].error.textContent = '';
            fields[key].input.removeAttribute('aria-invalid');
          });
          setStatus('Thank you, ' + name + '. Your message has been sent — I\'ll be in touch soon.', 'success');
        }).catch(function () {
          setStatus('Something went wrong while sending. Please email brightnessmapule996@gmail.com directly.', 'error');
        }).then(function () {
          setSending(false);
        });
        return;
      }

      // Mode 2: no endpoint configured — open a pre-filled email honestly.
      var subject = 'Portfolio enquiry from ' + name;
      var body = 'Hi Brightness,\n\n' + message + '\n\n—\n' + name + '\n' + email;
      var mailto = 'mailto:brightnessmapule996@gmail.com'
        + '?subject=' + encodeURIComponent(subject)
        + '&body=' + encodeURIComponent(body);

      setStatus('Opening your email app with the message ready to send…', '');
      window.location.href = mailto;
      window.setTimeout(function () {
        setStatus('If your email app did not open, email brightnessmapule996@gmail.com directly.', '');
      }, 1600);
    });
  }

  /* ----------------------------------------------------------------------
     Keep things tidy if the user changes their motion preference
     ---------------------------------------------------------------------- */
  if (typeof reduceMotion.addEventListener === 'function') {
    reduceMotion.addEventListener('change', function () {
      if (reduceMotion.matches) showAllReveals();
    });
  }
})();
