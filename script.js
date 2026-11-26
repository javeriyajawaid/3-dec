//  header//
$(function () {
      /* ===== Icons: sign-in + bag ===== */
  var CURRENCY = '$';                    // change to 'Rs ' etc.
  var CHECKOUT_URL = 'contact.html';     // page opened by the Checkout button

  function rd(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function wr(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return $('<div>').text(s == null ? '' : s).html(); }
  function money(v) { return CURRENCY + Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function okEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }

  /* open / close panels */
  var $overlay = $('#awcOverlay');
  function closeAll() {
    $('.awc-modal, .awc-drawer').removeClass('show').attr('aria-hidden', 'true');
    $overlay.removeClass('show');
    $('body').removeClass('awc-lock');
  }
  function openPanel(sel) {
    closeAll();
    $overlay.addClass('show');
    $(sel).addClass('show').attr('aria-hidden', 'false');
    $('body').addClass('awc-lock');
  }
  $overlay.on('click', closeAll);
  $(document).on('click', '[data-close]', closeAll);
  $(document).on('keydown', function (e) { if (e.key === 'Escape') closeAll(); });

  /* ---------- Bag / cart (localStorage key: awc_cart) ---------- */
  function getCart() { var c = rd('awc_cart', []); return $.isArray(c) ? c : []; }

  function refreshCart() {
    var c = getCart(), total = 0, count = 0, html = '';
    c.forEach(function (it, i) {
      var q = Math.max(1, parseInt(it.qty, 10) || 1);
      var p = Number(it.price) || 0;
      var name = it.name || it.title || 'Watch';
      count += q; total += p * q;
      html += '<div class="cart-item">' +
        '<div><h4>' + esc(name) + '</h4><p class="ci-price">' + money(p) + '</p></div>' +
        '<div class="ci-total">' + money(p * q) + '</div>' +
        '<div class="ci-controls">' +
          '<div class="ci-qty">' +
            '<button type="button" data-act="minus" data-i="' + i + '" aria-label="Decrease">&minus;</button>' +
            '<span>' + q + '</span>' +
            '<button type="button" data-act="plus" data-i="' + i + '" aria-label="Increase">+</button>' +
          '</div>' +
          '<button type="button" class="ci-remove" data-act="remove" data-i="' + i + '">Remove</button>' +
        '</div></div>';
    });
    if (!c.length) {
      html = '<div class="cart-empty"><i class="bi bi-bag"></i>Your bag is empty.<br><a href="products.html">Shop Collection</a></div>';
    }
    $('#cartItems').html(html);
    $('#cartFoot').toggle(c.length > 0);
    $('#cartTotal').text(money(total));
    $('#cartTitleCount').text('(' + count + ')');
    $('#cartCount').text(count);
    $('#checkoutBtn').attr('href', CHECKOUT_URL);
  }

  function saveCart(c) { wr('awc_cart', c); refreshCart(); }

  $('#cartItems').on('click', '[data-act]', function () {
    var c = getCart(), i = parseInt($(this).data('i'), 10), act = $(this).data('act');
    if (!c[i]) return;
    var q = Math.max(1, parseInt(c[i].qty, 10) || 1);
    if (act === 'plus') c[i].qty = q + 1;
    if (act === 'minus') { if (q > 1) c[i].qty = q - 1; else c.splice(i, 1); }
    if (act === 'remove') c.splice(i, 1);
    saveCart(c);
  });
  $('#clearCart').on('click', function () { saveCart([]); });
  $('#cartBtn').on('click', function () { openPanel('#cartDrawer'); });
  $(window).on('storage', refreshCart);

  /* use this from the Products page: AWC.addToCart({ id: 1, name: 'Vintage Classic', price: 250 }) */
  window.AWC = {
    addToCart: function (item, open) {
      var c = getCart(), id = String(item.id != null ? item.id : item.name), found = false;
      c.forEach(function (it) {
        if (String(it.id != null ? it.id : (it.name || it.title)) === id) {
          it.qty = (parseInt(it.qty, 10) || 1) + (parseInt(item.qty, 10) || 1);
          found = true;
        }
      });
      if (!found) { item.id = id; item.qty = parseInt(item.qty, 10) || 1; c.push(item); }
      saveCart(c);
      if (open !== false) openPanel('#cartDrawer');
    },
    refresh: refreshCart,
    openCart: function () { openPanel('#cartDrawer'); }
  };
  refreshCart();

  /* ---------- Sign in / account (demo, saved in this browser only) ---------- */
  function users() { return rd('awc_users', []); }
  function session() { return rd('awc_session', null); }

  function hash(s) {      // never store the plain password
    if (window.crypto && crypto.subtle && window.TextEncoder) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) {
        return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      });
    }
    var h = 5381, i;
    for (i = 0; i < s.length; i++) { h = ((h << 5) + h + s.charCodeAt(i)) | 0; }
    return $.Deferred().resolve('d' + h).promise();
  }

  function clearErrs() { $('.awc-err').text(''); $('.awc-field input').removeClass('invalid'); }
  function fail(id, msg) { $('.awc-err[data-for="' + id + '"]').text(msg); $('#' + id).addClass('invalid'); return false; }

  function showTab(tab) {
    clearErrs();
    $('.auth-tabs button').removeClass('active').filter('[data-tab="' + tab + '"]').addClass('active');
    $('#loginForm').toggle(tab === 'login');
    $('#registerForm').toggle(tab === 'register');
    setTimeout(function () { $(tab === 'login' ? '#loginEmail' : '#regName').trigger('focus'); }, 60);
  }
  $(document).on('click', '[data-tab]', function (e) { e.preventDefault(); showTab($(this).data('tab')); });

  $('.pass-toggle').on('click', function () {
    var $in = $(this).siblings('input'), show = $in.attr('type') === 'password';
    $in.attr('type', show ? 'text' : 'password');
    $(this).find('i').attr('class', show ? 'bi bi-eye-slash' : 'bi bi-eye');
  });

  function updateUserIcon() {
    var s = session();
    $('#userBtn').toggleClass('is-in', !!s)
      .attr('aria-label', s ? 'Account: ' + s.name : 'Sign in or create account')
      .attr('title', s ? 'Signed in as ' + s.name : 'Sign in');
  }

  function renderAccount(msg) {
    var s = session(); if (!s) return;
    $('#acctName').text(s.name.split(' ')[0]);
    $('#acctEmail').text(s.email);
    $('#acctMsg').text(msg || '');
    var mine = rd('awc_orders', []).filter(function (o) { return o.email && o.email.toLowerCase() === s.email.toLowerCase(); });
    var html = mine.length ? mine.slice(-3).reverse().map(function (o) {
      return '<li><strong>' + esc(o.ref) + '</strong><span>' + esc(o.product) + ' &times; ' + esc(o.qty) + '</span></li>';
    }).join('') : '<li class="none">No orders yet.</li>';
    $('#acctOrders').html(html);
    $('#authForms').hide(); $('#accountView').show();
  }

  function openAuth() {
    openPanel('#authModal');
    if (session()) { renderAccount(); }
    else { $('#accountView').hide(); $('#authForms').show(); showTab('login'); }
  }
  $('#userBtn').on('click', openAuth);

  function signIn(user, msg) {
    wr('awc_session', { name: user.name, email: user.email });
    updateUserIcon();
    renderAccount(msg);
  }

  $('#loginForm').on('submit', function (e) {
    e.preventDefault(); clearErrs();
    var email = $.trim($('#loginEmail').val()).toLowerCase(), pw = $('#loginPass').val();
    if (!okEmail(email)) return fail('loginEmail', 'Please enter a valid email address.');
    if (!pw) return fail('loginPass', 'Please enter your password.');
    var user = users().filter(function (u) { return u.email === email; })[0];
    if (!user) return fail('loginPass', 'Incorrect email or password.');
    hash(pw + ':' + email).then(function (h) {
      if (h !== user.hash) return fail('loginPass', 'Incorrect email or password.');
      this.reset && this.reset();
      signIn(user, 'You are signed in.');
    }.bind(this));
  });

  $('#registerForm').on('submit', function (e) {
    e.preventDefault(); clearErrs();
    var name = $.trim($('#regName').val()),
        email = $.trim($('#regEmail').val()).toLowerCase(),
        pw = $('#regPass').val(), pw2 = $('#regPass2').val();
    if (name.length < 2) return fail('regName', 'Please enter your full name.');
    if (!okEmail(email)) return fail('regEmail', 'Please enter a valid email address.');
    if (users().some(function (u) { return u.email === email; })) return fail('regEmail', 'An account with this email already exists. Please sign in.');
    if (pw.length < 6) return fail('regPass', 'Password must be at least 6 characters.');
    if (pw !== pw2) return fail('regPass2', 'Passwords do not match.');
    hash(pw + ':' + email).then(function (h) {
      var list = users(), user = { name: name, email: email, hash: h };
      list.push(user); wr('awc_users', list);
      this.reset && this.reset();
      signIn(user, 'Your account has been created.');
    }.bind(this));
  });

  $('#signOutBtn').on('click', function () {
    try { localStorage.removeItem('awc_session'); } catch (e) {}
    updateUserIcon();
    closeAll();
  });

  updateUserIcon();

  /* active link (uses <body data-page="...">) */
  var page = $('body').data('page');
  $('.awc-nav a[data-page="' + page + '"]').addClass('active').attr('aria-current', 'page');
  var $act = $('.awc-nav a.active');
  if ($act.length) { $('.awc-nav').scrollLeft($act.parent().position().left - 20); }

  /* visitor counter (demo, localStorage) */
  var count = 1248;
  try {
    count = parseInt(localStorage.getItem('awc_visits'), 10) || 1248;
    if (!sessionStorage.getItem('awc_counted')) {
      count += 1;
      localStorage.setItem('awc_visits', count);
      sessionStorage.setItem('awc_counted', '1');
    }
  } catch (e) {}
  $('#visitorCount').text(count.toLocaleString('en-US'));

  /* bag badge (reads awc_cart from localStorage) */
  var n = 0;
  try {
    var cart = JSON.parse(localStorage.getItem('awc_cart') || '[]');
    n = cart.reduce(function (s, i) { return s + (i.qty || 1); }, 0);
  } catch (e) {}
  $('#cartCount').text(n);

  /* scrolling band text – change the words here */
  var words = ['Alberto Watch Company', 'Timeless Elegance', 'Premium Watch Collection', 'Crafted With Precision'];
  var group = '<div class="awc-marquee-group">';
  for (var r = 0; r < 3; r++) {
    words.forEach(function (w) { group += '<span class="awc-marquee-item">' + w + '</span>'; });
  }
  group += '</div>';
  $('#marqueeTrack').html(group + group);
});


$(function () {

  /* ---------- Visitor counter (demo, localStorage) ---------- */
  try {
    let n = parseInt(localStorage.getItem('alberto_visits') || '1250', 10);
    if (!sessionStorage.getItem('alberto_counted')) {
      n++;
      localStorage.setItem('alberto_visits', n);
      sessionStorage.setItem('alberto_counted', '1');
    }
    $('#visitCount').text(n.toLocaleString());
  } catch (e) { $('#visitCount').text('1,251'); }

  /* ---------- Hero slider: image, heading, text, font and button change together ---------- */
  const $slides = $('.hero-slide'), $dots = $('.dot');
  let cur = 0, timer;
  function go(n) {
    cur = (n + $slides.length) % $slides.length;
    $slides.removeClass('active').eq(cur).addClass('active');
    $dots.removeClass('active').eq(cur).addClass('active');
  }
  function start() { clearInterval(timer); timer = setInterval(() => go(cur + 1), 5000); }
  $('.next').on('click', () => { go(cur + 1); start(); });
  $('.prev').on('click', () => { go(cur - 1); start(); });
  $dots.on('click', function () { go($(this).data('i')); start(); });
  start();

  /* ---------- Live date, time and location ---------- */
  const noLoc = 'Location unavailable – Alberto Watch Company';
  const tickerHTML = '<span><i class="bi bi-calendar3"></i><b class="tk-date fw-normal"></b></span>' +
                     '<span><i class="bi bi-clock"></i><b class="tk-time fw-normal"></b></span>' +
                     '<span><i class="bi bi-geo-alt"></i><b class="tk-loc fw-normal">Locating…</b></span>';
  $('#tickerTrack').html(tickerHTML.repeat(6));

  function tick() {
    const d = new Date();
    $('.tk-date').text(d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    $('.tk-time').text(d.toLocaleTimeString('en-GB'));
  }
  tick(); setInterval(tick, 1000);

  function setLoc(t) { $('.tk-loc').text(t); }
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(p => {
      const la = p.coords.latitude, lo = p.coords.longitude;
      setLoc('Lat ' + la.toFixed(3) + ', Lon ' + lo.toFixed(3));
      fetch('https://nominatim.openstreetmap.org/reverse?format=json&zoom=10&lat=' + la + '&lon=' + lo)
        .then(r => r.json()).then(j => {
          const a = j.address || {};
          const c = a.city || a.town || a.village || a.state || '';
          if (c || a.country) setLoc([c, a.country].filter(Boolean).join(', '));
        }).catch(() => {});
    }, () => setLoc(noLoc), { timeout: 10000 });
  } else { setLoc(noLoc); }

  /* ---------- Sign Up / User (demo auth, browser localStorage only) ---------- */
  const getUsers = () => { try { return JSON.parse(localStorage.getItem('alberto_users') || '[]'); } catch (e) { return []; } };
  const saveUsers = u => localStorage.setItem('alberto_users', JSON.stringify(u));
  const getCurrent = () => {
    const email = localStorage.getItem('alberto_current');
    return getUsers().find(u => u.email === email) || null;
  };
  const modal = id => bootstrap.Modal.getOrCreateInstance(document.getElementById(id));
  const say = ($el, text, ok) => $el.removeClass('msg-ok msg-err').addClass(ok ? 'msg-ok' : 'msg-err').text(text);

  function renderAuth() {
    const u = getCurrent();
    if (u) {
      $('#userLabel').text(u.first);
      $('#signupBtn').addClass('d-none');
      $('#userLogin').addClass('d-none');
      $('#userProfile').removeClass('d-none');
      $('#pAvatar').text((u.first[0] || 'A').toUpperCase());
      $('#pName').text(u.first + ' ' + u.last);
      $('#pEmail').text(u.email);
      $('#pCity').text(u.city || '');
    } else {
      $('#userLabel').text('User');
      $('#signupBtn').removeClass('d-none');
      $('#userLogin').removeClass('d-none');
      $('#userProfile').addClass('d-none');
    }
  }
  renderAuth();

  $('#signupForm').on('submit', function (e) {
    e.preventDefault();
    const $m = $('#suMsg');
    const first = $('#suFirst').val().trim(), last = $('#suLast').val().trim();
    const email = $('#suEmail').val().trim().toLowerCase(), pass = $('#suPass').val();
    if (!first || !last) return say($m, 'Please enter your first and last name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say($m, 'Please enter a valid email address.');
    if (pass.length < 6) return say($m, 'Password must be at least 6 characters.');
    if (pass !== $('#suPass2').val()) return say($m, 'Passwords do not match.');
    if (!$('#suTerms').is(':checked')) return say($m, 'Please accept the terms to continue.');
    const users = getUsers();
    if (users.some(u => u.email === email)) return say($m, 'This email is already registered. Please sign in.');
    users.push({ first, last, email, pass, phone: $('#suPhone').val(), city: $('#suCity').val().trim(), gender: $('#suGender').val() });
    saveUsers(users);
    localStorage.setItem('alberto_current', email);
    say($m, 'Account created. Welcome, ' + first + '.', true);
    renderAuth();
    setTimeout(() => { modal('signupModal').hide(); this.reset(); $m.text(''); }, 1200);
  });

  $('#loginForm').on('submit', function (e) {
    e.preventDefault();
    const $m = $('#liMsg');
    const email = $('#liEmail').val().trim().toLowerCase(), pass = $('#liPass').val();
    const u = getUsers().find(x => x.email === email && x.pass === pass);
    if (!u) return say($m, 'Email or password is incorrect.');
    localStorage.setItem('alberto_current', email);
    say($m, 'Signed in. Welcome back, ' + u.first + '.', true);
    renderAuth();
    setTimeout(() => { modal('userModal').hide(); this.reset(); $m.text(''); }, 900);
  });

  $('#logoutBtn').on('click', function () {
    localStorage.removeItem('alberto_current');
    renderAuth();
    modal('userModal').hide();
  });

  // switch between the two forms
  $('#toSignup').on('click', e => { e.preventDefault(); modal('userModal').hide(); modal('signupModal').show(); });
  $('#toLogin').on('click', e => { e.preventDefault(); modal('signupModal').hide(); modal('userModal').show(); });
});



  document.addEventListener("DOMContentLoaded", function () {
    const cartDrawer = document.getElementById("cartDrawer");
    const cartItemsBox = document.getElementById("cartItems");

    function ensureShopCollectionInDrawer() {
      if (!cartItemsBox) return;
      const hasShopBtn = cartItemsBox.querySelector('a[href="product.html"], .shop-collection-btn');
      if (cartItemsBox.children.length === 0 && !hasShopBtn) {
        const emptyWrap = document.createElement("div");
        emptyWrap.className = "text-center py-4";
        emptyWrap.innerHTML = `
          <p class="text-muted small mb-3">Your shopping bag is currently empty.</p>
          <a href="product.html" class="btn-gold shop-collection-btn">Shop Collection</a>
        `;
        cartItemsBox.appendChild(emptyWrap);
      }
    }

    const cartBtn = document.getElementById("cartBtn");
    if (cartBtn) {
      cartBtn.addEventListener("click", function () {
        setTimeout(ensureShopCollectionInDrawer, 80);
      });
    }

    document.addEventListener("click", function (e) {
      const btn = e.target.closest("a, button");
      if (!btn) return;
      const text = (btn.textContent || "").trim().toLowerCase();
      if (text === "shop collection") {
        e.preventDefault();
        window.location.href = "product.html";
      }
    });

    if (cartDrawer) {
      const observer = new MutationObserver(ensureShopCollectionInDrawer);
      observer.observe(cartItemsBox || cartDrawer, { childList: true, subtree: true });
    }
  });
