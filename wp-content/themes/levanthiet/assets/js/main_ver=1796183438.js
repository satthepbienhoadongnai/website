/*!
 * levanthiet — main.js
 * Port từ init() của design/levanthiet.dc.html. Giữ nguyên tên thuộc tính data-*,
 * thông số chuyển động và logic gsap.matchMedia() (min-width:850px / max-width:849px).
 * Phụ thuộc: gsap 3.12.5, ScrollTrigger 3.12.5, Lenis 1.1.13 (tự host, nạp ở footer).
 */
(function () {
  'use strict';

  var html = document.documentElement;
  var root = document.querySelector('[data-root]');
  html.setAttribute('data-ready', '1'); // báo cho script đầu trang: đã chạy, không cần đường lui 8 giây
  if (!root) return;

  var NAV = ['about', 'services', 'experience', 'work', 'testimonials', 'contact'];
  var ACC = 'var(--acc)';
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var seg = function (s) {
    return (typeof Intl !== 'undefined' && Intl.Segmenter)
      ? Array.from(new Intl.Segmenter('vi', { granularity: 'grapheme' }).segment(s), function (x) { return x.segment; })
      : Array.from(s);
  };
  var q = function (s) { return root.querySelector(s); };
  var qa = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };

  // Ảnh nền tải trễ (ảnh dự án): URL nằm ở data-bg, chỉ gắn vào --img khi phần tử sắp vào màn hình.
  // Màn hẹp dùng bản nhỏ hơn (data-bg-sm). Chạy độc lập với GSAP để bản tĩnh vẫn có ảnh.
  (function () {
    var els = qa('[data-bg]'), small = window.matchMedia('(max-width: 849px)').matches;
    var show = function (el) {
      var u = (small && el.getAttribute('data-bg-sm')) || el.getAttribute('data-bg');
      if (u) el.style.setProperty('--img', 'url("' + u.replace(/"/g, '%22') + '")');
    };
    if (!('IntersectionObserver' in window)) { els.forEach(show); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '150% 0px' });
    els.forEach(function (el) { io.observe(el); });
  })();

  // Chuyển động luôn bật (không theo prefers-reduced-motion, không có nút tắt).
  // Chỉ tắt ở đường lui: thiếu thư viện hoặc main.js đến muộn (fallback() đặt data-motion=off).
  function motionOff() {
    return html.getAttribute('data-motion') === 'off';
  }
  // Đã xem preloader trong session này chưa (sessionStorage lvt_seen).
  function seenIntro() {
    try { return !!sessionStorage.getItem('lvt_seen'); } catch (e) { return false; }
  }
  function markSeen() {
    try { sessionStorage.setItem('lvt_seen', '1'); } catch (e) {}
  }

  var state = { menu: false, active: 'top' };
  var lenis = null;

  // ---------- Điều hướng ----------
  // Sau khi cuộn: chuyển focus vào phần đích (cho bàn phím / trình đọc màn hình) và ghi #id lên URL.
  function land(el, id, push) {
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
    if (push && window.history && history.replaceState) {
      history.replaceState(null, '', id === 'top' ? location.pathname + location.search : '#' + id);
    }
  }
  function go(id, push) {
    var el = root.querySelector('#' + id);
    if (!el) return false;
    if (lenis) lenis.scrollTo(el, { duration: 1.6, onComplete: function () { land(el, id, push); } });
    else {
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: motionOff() ? 'auto' : 'smooth' });
      land(el, id, push);
    }
    return true;
  }

  function setActive(id) {
    if (state.active === id) return;
    state.active = id;
    qa('[data-nav] [data-go], [data-sheet] [data-go]').forEach(function (a) {
      var on = a.getAttribute('data-go') === id;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }

  // ---------- Menu toàn màn hình (≤1280px) ----------
  var menuBtn = q('[data-menu-btn]'), sheet = q('[data-sheet]'), closeBtn = q('[data-menu-close]');
  function setMenu(open, focusBack) {
    state.menu = open;
    html.classList.toggle('is-menu-open', open);
    if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    // khoá cuộn trang phía sau (Lenis cho chuột; CSS overflow:hidden cho cảm ứng)
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
    if (open) {
      if (sheet) sheet.scrollTop = 0;
      var first = sheet && sheet.querySelector('.sheet__link');
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 80);
    } else if (focusBack && menuBtn) {
      menuBtn.focus({ preventScroll: true });
    }
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(!state.menu); });
  if (closeBtn) closeBtn.addEventListener('click', function () { setMenu(false, true); });
  window.addEventListener('keydown', function (e) {
    if (!state.menu) return;
    if (e.key === 'Escape') { setMenu(false, true); return; }
    // Sheet là hộp thoại (aria-modal): giữ Tab vòng trong các link của sheet.
    if (e.key === 'Tab' && sheet) {
      var f = Array.prototype.slice.call(sheet.querySelectorAll('a[href],button:not([disabled])'));
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], cur = document.activeElement;
      if (e.shiftKey && (cur === first || !sheet.contains(cur))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (cur === last || !sheet.contains(cur))) { e.preventDefault(); first.focus(); }
    }
  });

  // Link nội trang: cuộn mượt bằng Lenis thay vì nhảy.
  root.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-go], [data-logo], [data-totop]');
    if (!a) return;
    var id = a.hasAttribute('data-go') ? a.getAttribute('data-go') : 'top';
    if (!root.querySelector('#' + id)) {
      if (a.hasAttribute('data-totop')) { e.preventDefault(); window.scrollTo({ top: 0 }); }
      return; // trang phụ: để link đi về trang chủ
    }
    e.preventDefault();
    if (state.menu) setMenu(false);
    go(id, true);
  });

  // ---------- Khi không có thư viện: bỏ preloader, hiện bản tĩnh ----------
  function fallback() {
    html.setAttribute('data-motion', 'off');
    var pre = q('[data-pre]');
    if (pre) pre.style.display = 'none';
  }

  function init() {
    var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger, Lenis = window.Lenis;
    gsap.registerPlugin(ScrollTrigger);
    var reduce = motionOff();
    var isHome = !!q('[data-hero]');

    if (!reduce) {
      lenis = new Lenis({ lerp: 0.09 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }

    // Viền thẻ sáng theo chuột (Kinh nghiệm, Dự án, Nhận xét): chỉ khi có chuột, CSS vẽ bằng ::after.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      qa('.exp-row, .prod-frame, .tq-card').forEach(function (c) { c.classList.add('spot'); });
      root.addEventListener('mousemove', function (e) {
        var c = e.target.closest && e.target.closest('.spot');
        if (!c) return;
        var r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }, { passive: true });
    }

    // con trỏ tuỳ biến
    if (window.matchMedia('(pointer: fine) and (min-width: 850px)').matches) {
      var dot = q('[data-cursor-dot]'), hov = null;
      dot.style.display = 'block';
      html.dataset.cursor = 'on';
      var xTo = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power2.out' });
      var yTo = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power2.out' });
      window.addEventListener('mousemove', function (e) { xTo(e.clientX); yTo(e.clientY); });
      window.addEventListener('mouseover', function (e) {
        var hit = e.target.closest && e.target.closest('a,button,[data-cursor]');
        if (hit !== hov) { hov = hit; gsap.to(dot, { scale: hit ? 3 : 1, opacity: hit ? 0.15 : 1, duration: 0.35 }); }
      });
    }

    // preloader + hero intro
    if (isHome) {
      var pre = q('[data-pre]'), chars = qa('[data-hc-in]'), fades = qa('[data-hero-fade]');
      var intro = function () {
        if (reduce) return;
        gsap.fromTo(chars, { y: 260, opacity: 0, scale: 0.9 }, { y: 0, opacity: 1, scale: 1, duration: 1.3, ease: 'power4.out', stagger: 0.08 });
        gsap.fromTo(fades, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, delay: 0.4, ease: 'power3.out' });
      };
      if (reduce || seenIntro()) {
        // Giảm chuyển động hoặc đã xem trong session: bỏ preloader, chạy intro ngay.
        pre.style.display = 'none';
        var sp = q('[data-intro-space]'); if (sp) sp.style.display = 'none';
        intro();
      } else {
        var word = q('[data-pre-word]'), wIn = q('[data-pre-in]'), bg = q('[data-pre-bg]'), hint = q('[data-pre-hint]'), space = q('[data-intro-space]'), logo = q('[data-logo]');
        gsap.set(chars.concat(fades), { opacity: 0 });
        gsap.set(logo, { opacity: 0 });
        // Mở đầu: tên hiện ra dạng chữ viền; lớp chữ đặc được tô lên theo cuộn (timeline bên dưới).
        var fill = q('[data-pre-fill]'), fillIn = q('[data-pre-fill-in]');
        gsap.fromTo(wIn, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power4.out', delay: 0.15 });
        gsap.fromTo(hint, { opacity: 0 }, { opacity: 1, duration: 0.8, delay: 0.9 });
        // FLIP: chữ lớn → logo header
        var flip = function () {
          var t = word.style.transform; word.style.transform = 'none';
          var a = word.getBoundingClientRect(), b = logo.getBoundingClientRect();
          word.style.transform = t;
          return { x: b.left - a.left, y: b.top - a.top, s: b.width / a.width };
        };
        var F = flip(), played = false;
        var tl = gsap.timeline({ scrollTrigger: { trigger: space, start: 'top top', end: 'bottom top', scrub: 0.5,
          onRefreshInit: function () { gsap.set(word, { x: 0, y: 0, scale: 1 }); },
          onRefresh: function () { F = flip(); },
          onUpdate: function (s) {
            if (!played && s.progress > 0.55) { played = true; intro(); }
            var done = s.progress > 0.985;
            logo.style.opacity = done ? 1 : 0; word.style.opacity = done ? 0 : 1;
          },
          onLeave: function () { gsap.set(pre, { autoAlpha: 0 }); markSeen(); },
          onEnterBack: function () { gsap.set(pre, { autoAlpha: 1 }); } } });
        tl.to(hint, { opacity: 0, duration: 0.15 }, 0)
          .to(word, { x: function () { return F.x; }, y: function () { return F.y; }, scale: function () { return F.s; }, ease: 'power2.inOut', duration: 1 }, 0)
          .to(bg, { opacity: 0, duration: 0.5, ease: 'power1.inOut' }, 0.35)
          // chữ viền được tô đầy từ dưới lên trong 40% quãng cuộn đầu
          // (y: 0 để bỏ phần translate CSS ban đầu mà GSAP đọc thành px)
          .fromTo(fill, { y: 0, yPercent: 100 }, { y: 0, yPercent: 0, ease: 'power1.inOut', duration: 0.4 }, 0)
          .fromTo(fillIn, { y: 0, yPercent: -100 }, { y: 0, yPercent: 0, ease: 'power1.inOut', duration: 0.4 }, 0);
        tl.invalidate();
      }
    }

    var mm = gsap.matchMedia();
    mm.add({
      wide: '(min-width: 850px)',
      narrow: '(max-width: 849px)'
    }, function (ctx) {
      var motion = !reduce, desk = ctx.conditions.wide && motion;
      var offs = [];
      var hTw = null;

      if (isHome) {
        var hero = q('#top'), about = q('#about');
        var hcs = qa('[data-hc]'), hcNum = q('[data-hc-num]'), hcL1 = q('[data-hc-lab1]'), hcL2 = q('[data-hc-lab2]');
        var FAN = [{ x: -1.66, y: .24, r: -15 }, { x: -.84, y: .05, r: -8 }, { x: 0, y: -.06, r: 0 }, { x: .84, y: .06, r: 8 }, { x: 1.64, y: .22, r: 14 }];
        var STK = [{ x: -.01, y: .01, r: 2 }, { x: .035, y: .012, r: 9 }, { x: -.02, y: -.018, r: 3 }, { x: -.022, y: -.03, r: 0 }, { x: 0, y: 0, r: 5 }];
        var io = gsap.parseEase('power2.inOut'), p1in = gsap.parseEase('power1.in'), clamp01 = gsap.utils.clamp(0, 1);
        var lp = function (a, b, t) { return a + (b - a) * t; };
        var hcLast = q('[data-hc-last]');
        var hcPlace = function (p) {
          // mobile: quạt hẹp hơn (k) để thẻ to mà vẫn nằm gọn trong màn hình dọc
          var w = hcs[0].offsetWidth, k = ctx.conditions.wide ? 1 : 0.62, narrow = !ctx.conditions.wide;
          var c = clamp01(p / 0.5), d = clamp01((p - 0.56) / 0.4);
          hcs.forEach(function (el, i) {
            var e = io(clamp01((c - Math.abs(i - 2) * 0.04 - (i < 2 ? 0.06 : 0)) / 0.8));
            var t = p1in(clamp01(d * 5 - (4 - i)));
            gsap.set(el, { xPercent: -50, yPercent: -50, x: lp(FAN[i].x * k, STK[i].x, e) * w, y: (lp(FAN[i].y * k, STK[i].y, e) - t * (narrow ? 1.1 : 0.35)) * w, rotation: lp(FAN[i].r, STK[i].r, e) * (1 - t * 0.5), scale: lp(1, 1.08, e) + t * 0.06, opacity: narrow ? Math.max(0, 1 - t * 1.8) : 1 - t, filter: (t > 0.001 && !narrow) ? 'blur(' + (t * 12).toFixed(1) + 'px)' : 'none', zIndex: i + 1 });
          });
          hcLast.style.opacity = c >= 1 ? 1 : 0;
          hcNum.textContent = pad(Math.round(5 - 4 * c));
          var done = c > 0.97; hcL1.style.opacity = done ? 0 : 1; hcL2.style.opacity = done ? 1 : 0;
        };
        hcPlace(0);

        if (motion) {
          var hd = { p: 0 };
          hTw = gsap.to(hd, { p: 1, ease: 'none', onUpdate: function () { hcPlace(hd.p); }, scrollTrigger: { trigger: hero, start: 'top top', end: function () { return '+=' + innerHeight * (desk ? 2.4 : 1.3); }, pin: true, scrub: 0.8, anticipatePin: 1, onRefresh: function () { hcPlace(hd.p); } } });
          // Số liệu: mỗi chữ số là một bánh xe lăn tới đích (odometer), lăn thêm một vòng cho đã mắt.
          qa('[data-count]').forEach(function (el) {
            var to = String(+el.dataset.count), strips = [];
            el.setAttribute('aria-label', to);
            el.textContent = '';
            to.split('').forEach(function (d) {
              var w = document.createElement('span'), s = document.createElement('span');
              w.className = 'odo'; w.setAttribute('aria-hidden', 'true');
              s.className = 'odo__strip';
              for (var k = 0; k < 20; k++) { var c = document.createElement('span'); c.textContent = k % 10; s.appendChild(c); }
              w.appendChild(s); el.appendChild(w); strips.push({ s: s, d: +d });
            });
            ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () {
              strips.forEach(function (o, i) { gsap.fromTo(o.s, { yPercent: 0 }, { yPercent: -(o.d + 10) * 5, duration: 1.6 + i * 0.25, ease: 'power3.out', delay: i * 0.08 }); });
            } });
            offs.push(function () { el.textContent = to; el.removeAttribute('aria-label'); });
          });
          qa('[data-smoke]').forEach(function (el, i) { gsap.to(el, { x: 'random(-90,90)', y: 'random(-60,60)', scale: 'random(0.9,1.25)', duration: 7 + i * 2, repeat: -1, yoyo: true, repeatRefresh: true, ease: 'sine.inOut' }); });
        }

        if (motion && !ctx.conditions.wide) {
          // mobile: tiêu đề Dịch vụ có đèn rọi
          (function () {
            var mh = q('[data-svc-mh]'), spot = q('[data-svc-mspot]'), cs = [];
            if (!mh) return;
            mh.querySelectorAll('[data-l]').forEach(function (s) { var t = s.textContent; s.textContent = ''; seg(t).forEach(function (ch) { var x = document.createElement('span'); x.textContent = ch; x.style.display = 'inline-block'; x.style.whiteSpace = 'pre'; s.appendChild(x); cs.push(x); }); });
            var tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: mh, start: 'top 90%', end: 'top 35%', scrub: 0.6 } });
            tl.fromTo(spot, { xPercent: -60, scale: 0.4, opacity: 0 }, { xPercent: 0, scale: 1, opacity: 1, duration: 0.6, ease: 'power2.inOut' }, 0);
            cs.forEach(function (c, j) { tl.fromTo(c, { opacity: 0.08, textShadow: '0 0 0px rgba(255,122,26,0)' }, { opacity: 1, textShadow: '0 0 30px rgba(255,122,26,.55)', duration: 0.16 }, 0.25 + j * 0.06); });
            offs.push(function () { mh.querySelectorAll('[data-l]').forEach(function (s) { s.textContent = s.textContent; }); });
          })();
          // mobile: Dịch vụ ghim, mỗi lần một dịch vụ (quãng cuộn ngắn hơn desktop: 0,6 màn hình / mục)
          (function () {
            var box = q('.svc-mob'), cards = qa('[data-svc-mcard]'), fill = q('[data-svc-mfill]'), n = cards.length, cur = -1;
            if (!box || !n) return;
            box.classList.add('is-pin');
            var setM = function (i, inst) {
              if (i === cur) return; cur = i;
              cards.forEach(function (c, j) {
                gsap.to(c, { opacity: j === i ? 1 : 0, y: j === i ? 0 : (j < i ? -36 : 36), duration: inst ? 0 : 0.55, ease: 'power3.out', overwrite: true });
                var im = c.firstElementChild;
                gsap.to(im, { scale: j === i ? 1 : 0.92, rotation: j === i ? 0 : (j < i ? -3 : 3), duration: inst ? 0 : 0.7, ease: 'power3.out', overwrite: true });
              });
            };
            gsap.set(cards, { yPercent: -50 }); // thẻ canh giữa theo chiều dọc vùng còn lại
            setM(0, true);
            ScrollTrigger.create({ trigger: box, start: 'top top', end: function () { return '+=' + innerHeight * 0.6 * n; }, pin: true, scrub: true, anticipatePin: 1, invalidateOnRefresh: true,
              onUpdate: function (s) { setM(Math.min(n - 1, Math.floor(s.progress * n * 0.999))); fill.style.transform = 'scaleX(' + s.progress.toFixed(4) + ')'; } });
            offs.push(function () { box.classList.remove('is-pin'); cur = -1; fill.style.transform = ''; gsap.set(cards, { clearProps: 'opacity,transform' }); gsap.set(cards.map(function (c) { return c.firstElementChild; }), { clearProps: 'transform' }); });
          })();
          // mobile: nút gửi email lăn vào (desktop là nút từ tính theo chuột, mobile không có hover)
          (function () {
            var b = q('[data-cc-btn]');
            if (!b) return;
            gsap.fromTo(b, { scale: 0.55, rotation: -25 }, { scale: 1, rotation: 0, ease: 'back.out(1.6)', scrollTrigger: { trigger: b, start: 'top 98%', end: 'top 60%', scrub: 0.6 } });
          })();
          // mobile: ảnh chân dung lật vào (gợi lại thẻ lật thành chân dung ở desktop)
          (function () {
            var pt = q('[data-about-slot]');
            if (!pt) return;
            gsap.fromTo(pt, { rotationY: -70, scale: 0.86, opacity: 0.2, transformPerspective: 1000, transformOrigin: '50% 50%' }, { rotationY: 0, scale: 1, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: pt, start: 'top 95%', end: 'top 45%', scrub: 0.6 } });
          })();
          // mobile: Kinh nghiệm lật lên
          qa('[data-exp-row]').forEach(function (c) { gsap.fromTo(c, { rotationX: -75, opacity: 0, y: 30, transformPerspective: 900, transformOrigin: '50% 0' }, { rotationX: 0, opacity: 1, y: 0, ease: 'power2.out', scrollTrigger: { trigger: c, start: 'top 95%', end: 'top 70%', scrub: 0.6 } }); });
          // mobile: Nhận xét — ghim thành cỗ bài xoè như trên tay; cuộn thì thẻ trên cùng bay ra trái,
          // thẻ sau đứng thẳng lên (ý "bài trên tay" của desktop ở dạng dọc). 0,6 màn hình mỗi thẻ.
          (function () {
            var box = q('.tq-mob'), cs = qa('[data-tq-mob]'), n = cs.length;
            if (!box || n < 2) {
              cs.forEach(function (c, i) { gsap.fromTo(c, { rotation: i % 2 ? 5 : -5, y: 60, opacity: 0, transformOrigin: '50% 100%' }, { rotation: 0, y: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: c, start: 'top 95%', end: 'top 65%', scrub: 0.6 } }); });
              return;
            }
            box.classList.add('is-deck');
            var FANM = [{ r: -5, x: -6, y: 0 }, { r: 3, x: 8, y: 14 }, { r: 8, x: 16, y: 26 }];
            var fan = function (k) { return FANM[Math.min(k, FANM.length - 1)]; };
            cs.forEach(function (c, i) { gsap.set(c, { yPercent: -50, zIndex: n - i, transformOrigin: '50% 100%', rotation: fan(i).r, x: fan(i).x, y: fan(i).y }); });
            var tl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, scrollTrigger: { trigger: box, start: 'top top', end: function () { return '+=' + innerHeight * 0.6 * n; }, pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true } });
            tl.to(cs[0], { rotation: 0, x: 0, y: 0, duration: 0.5 }, 0); // mở đầu: thẻ trên cùng đứng thẳng, các thẻ sau khép bớt
            tl.to(cs.slice(1), { rotation: function (j) { return fan(j + 1).r * 0.5; }, duration: 0.5 }, 0);
            for (var s = 0; s < n - 1; s++) {
              var at = 0.6 + s;
              tl.to(cs[s], { xPercent: -125, rotation: -16, y: -40, duration: 0.8 }, at);
              tl.to(cs[s + 1], { rotation: 0, x: 0, y: 0, duration: 0.6 }, at + 0.2);
            }
            tl.to({}, { duration: 0.4 });
            offs.push(function () { box.classList.remove('is-deck'); gsap.set(cs, { clearProps: 'all' }); });
          })();
        }

        if (desk) {
          // cảnh 2: thẻ trên cùng rời chồng, lật thành ảnh chân dung Giới thiệu
          (function () {
            var fly = q('[data-fly]'), fF = q('[data-fly-front]'), fB = q('[data-fly-back]'), top = hcLast, s2 = q('[data-about-slot]'), hst = hTw.scrollTrigger;
            var cl = function (src, el) {
              el.innerHTML = '';
              var c = src.cloneNode(true);
              Array.prototype.slice.call(c.attributes).forEach(function (a) { if (a.name.indexOf('data-') === 0) c.removeAttribute(a.name); });
              c.removeAttribute('role'); c.removeAttribute('aria-label');
              Object.assign(c.style, { width: '100%', height: '100%', opacity: 1, transform: 'none', margin: 0, position: 'absolute', inset: 0 });
              el.appendChild(c);
            };
            cl(top.firstElementChild, fF); cl(s2, fB);
            fly.style.display = 'block';
            var A, B;
            var measure = function () {
              var rr = root.getBoundingClientRect(), rTop = rr.top + scrollY, rLeft = rr.left + scrollX;
              var st = q('[data-hc-stage]').getBoundingClientRect(), hr = hero.getBoundingClientRect();
              var w = top.offsetWidth * 1.08, hh = top.offsetHeight * 1.08;
              var stTop = st.top - hr.top;
              A = { cx: st.left + scrollX - rLeft, cy: hst.end + stTop - rTop, w: w, h: hh };
              var b = s2.getBoundingClientRect();
              B = { cx: b.left + b.width / 2 + scrollX - rLeft, cy: b.top + b.height / 2 + scrollY - rTop, w: b.width, h: b.height };
            };
            var fs = { p: 0 }, ease = gsap.parseEase('sine.inOut');
            var apply = function () {
              var p = fs.p, on = p > 0.001 && p < 0.999;
              fly.style.visibility = on ? 'visible' : 'hidden';
              top.style.visibility = p <= 0.001 ? 'visible' : 'hidden';
              s2.style.opacity = p >= 0.999 ? 1 : 0;
              if (!on) return;
              var dip = p < 0.4 ? 1 - 0.55 * ease(p / 0.4) : 0.45 + 0.55 * ease((p - 0.4) / 0.6);
              var w = lp(A.w, B.w, p) * dip, hh = lp(A.h, B.h, p) * dip;
              fly.style.width = w + 'px'; fly.style.height = hh + 'px';
              fly.style.transform = 'translate3d(' + (lp(A.cx, B.cx, p) - w / 2) + 'px,' + (lp(A.cy, B.cy, p) - hh / 2) + 'px,0) perspective(1200px) rotateY(' + (180 * p) + 'deg)';
            };
            measure(); apply();
            gsap.to(fs, { p: 1, ease: 'none', onUpdate: apply, scrollTrigger: { trigger: about, start: function () { return hst.end; }, endTrigger: about, end: 'top top', scrub: 1.2, onRefresh: function () { measure(); apply(); } } });
            offs.push(function () { fly.style.display = 'none'; top.style.visibility = ''; s2.style.opacity = ''; });
          })();

          // tiêu đề Dịch vụ: đèn rọi
          (function () {
            var introEl = q('[data-svc-intro]');
            if (!introEl) return; // phần Dịch vụ bị bỏ vì không có dữ liệu
            var ttl = introEl.querySelector('h2'), bl = Array.prototype.slice.call(introEl.querySelectorAll('[data-svc-spot]')), P = [[-34, -28], [36, 26], [-8, 40]];
            var cs = [];
            ttl.querySelectorAll('[data-l]').forEach(function (s) { var t = s.textContent; s.textContent = ''; seg(t).forEach(function (ch) { var x = document.createElement('span'); x.textContent = ch; x.style.display = 'inline-block'; x.style.whiteSpace = 'pre'; s.appendChild(x); cs.push(x); }); });
            var tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: q('[data-svc-pin]'), start: 'top 65%', end: 'top top', scrub: 0.8 } });
            bl.forEach(function (b, i) { tl.fromTo(b, { xPercent: P[i][0] * 3, yPercent: P[i][1] * 3, scale: 1.3, opacity: 0.4 }, { xPercent: 0, yPercent: 0, scale: 0.75, opacity: 1, duration: 0.6, ease: 'power2.inOut' }, 0); });
            cs.forEach(function (c, j) { tl.fromTo(c, { opacity: 0.08, textShadow: '0 0 0px rgba(255,122,26,0)' }, { opacity: 1, textShadow: '0 0 40px rgba(255,122,26,.55)', duration: 0.16 }, 0.3 + j * 0.06); });
            offs.push(function () { cs.forEach(function (c) { c.style.opacity = ''; c.style.textShadow = ''; }); });
          })();

          // cảnh 4: Dịch vụ ghim
          (function () {
            var sp = q('[data-svc-pin]'), imgs = qa('[data-svc-img]'), items = qa('[data-svc-item]'), dots = qa('[data-svc-dot]'), nums = qa('[data-svc-num]');
            var list = q('[data-svc-list]'), view = q('[data-svc-view]'), arc = q('[data-svc-arc]');
            var N = items.length, INTRO = 0.9, STEP = 0.65, total = INTRO + N * STEP;
            if (!sp || !N) return;
            var cur = -1;
            var setSvc = function (i, inst) {
              if (i === cur) return; cur = i; var d = inst ? 0 : 0.9;
              imgs.forEach(function (el, j) { gsap.to(el, { opacity: j === i ? 1 : 0, scale: j === i ? 1 : 0.85, rotate: j === i ? 0 : -5, duration: d, ease: 'power3.out', overwrite: true }); });
              items.forEach(function (el, j) { gsap.to(el, { opacity: j === i ? 1 : 0.12, filter: 'blur(' + (j === i ? 0 : 5) + 'px)', y: j === i ? 0 : 40, duration: d, ease: 'power3.out', overwrite: true }); });
              gsap.to(list, { y: view.clientHeight * 0.3 - items[i].offsetTop, duration: d, ease: 'power3.out', overwrite: true });
              gsap.to(arc, { rotate: i * 30, duration: d * 1.2, ease: 'power3.inOut', overwrite: true });
              dots.forEach(function (el, j) { el.style.backgroundColor = j === i ? ACC : 'var(--bg)'; el.style.borderColor = j === i ? ACC : 'rgba(var(--fg-rgb),.4)'; gsap.to(el, { scale: j === i ? 1.5 : 1, duration: 0.4 }); });
              nums.forEach(function (el, j) { el.style.color = j === i ? 'var(--fg)' : 'rgba(var(--fg-rgb),.45)'; });
            };
            gsap.set(q('[data-svc-content]'), { opacity: 0 });
            setSvc(0, true);
            gsap.timeline({ scrollTrigger: { trigger: sp, start: 'top top', end: function () { return '+=' + innerHeight * total; }, pin: true, scrub: 1, invalidateOnRefresh: true, onUpdate: function (self) { var v = self.progress * total - INTRO; setSvc(gsap.utils.clamp(0, N - 1, Math.floor(v / STEP))); } } })
              .to(q('[data-svc-intro]'), { yPercent: -45, opacity: 0, duration: INTRO * 0.8, ease: 'power2.in' }, 0)
              .to(q('[data-svc-blur]'), { opacity: 0, scale: 1.15, duration: INTRO * 0.85 }, 0)
              .to(q('[data-svc-content]'), { opacity: 1, duration: INTRO * 0.35 }, INTRO * 0.6)
              .to({}, { duration: N * STEP }, INTRO);
            offs.push(function () { cur = -1; });
          })();

          // Kinh nghiệm: từng hàng lật lên
          qa('[data-exp-row]').forEach(function (c) { gsap.fromTo(c, { rotationX: -95, opacity: 0, y: 40 }, { rotationX: 0, opacity: 1, y: 0, ease: 'power2.out', scrollTrigger: { trigger: c, start: 'top 92%', end: 'top 62%', scrub: 0.6 } }); });

          // Nhận xét: ba thẻ xoè như bài trên tay rồi trải thành hàng
          (function () {
            var grid = q('[data-tq-grid]'), cs = qa('[data-tq-card]'), F = [{ r: -9, x: 62, y: 50 }, { r: 3, x: 0, y: -10 }, { r: 10, x: -62, y: 70 }];
            if (!grid || cs.length !== 3) return;
            gsap.set(cs[1], { zIndex: 2 }); gsap.set([cs[0], cs[2]], { zIndex: 1 }); gsap.set(cs, { position: 'relative' });
            cs.forEach(function (c, i) { gsap.fromTo(c, { rotation: F[i].r, xPercent: F[i].x, y: F[i].y }, { rotation: 0, xPercent: 0, y: 0, ease: 'none', scrollTrigger: { trigger: grid, start: 'top 92%', end: 'top 32%', scrub: true } }); });
          })();

          // Liên hệ: nút tròn từ tính
          (function () {
            var area = q('[data-cc-area]'), btn = q('[data-cc-btn]'), lab = q('[data-cc-lab]');
            if (!area || !btn) return;
            var bx = gsap.quickTo(btn, 'x', { duration: 0.6, ease: 'power3' }), by = gsap.quickTo(btn, 'y', { duration: 0.6, ease: 'power3' }), lx = gsap.quickTo(lab, 'x', { duration: 0.6, ease: 'power3' }), ly = gsap.quickTo(lab, 'y', { duration: 0.6, ease: 'power3' });
            var mm2 = function (e) { var r = btn.getBoundingClientRect(), cx = r.left + r.width / 2 - gsap.getProperty(btn, 'x'), cy = r.top + r.height / 2 - gsap.getProperty(btn, 'y'), dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy); if (d < 260) { bx(dx * 0.4); by(dy * 0.4); lx(dx * 0.15); ly(dy * 0.15); } else { bx(0); by(0); lx(0); ly(0); } };
            var ml2 = function () { bx(0); by(0); lx(0); ly(0); };
            area.addEventListener('mousemove', mm2); area.addEventListener('mouseleave', ml2);
            offs.push(function () { area.removeEventListener('mousemove', mm2); area.removeEventListener('mouseleave', ml2); });
          })();
        }

        if (motion) {
          // Dự án: thẻ sticky xếp chồng
          var prods = qa('[data-prod]');
          prods.forEach(function (el, i) {
            // thẻ dính: desktop như bản thiết kế; mobile dưới header (68px), mỗi thẻ lệch 6px
            el.style.top = ctx.conditions.wide ? (96 + i * 18) + 'px' : (72 + i * 6) + 'px';
            var st = { trigger: el, start: 'top 92%', end: 'top 30%', scrub: 0.8 };
            gsap.fromTo(el.querySelector('[data-prod-img]'), { scale: 1.1, rotation: -4, y: 40 }, { scale: 1, rotation: 0, y: 0, ease: 'none', scrollTrigger: st });
            var nx = prods[i + 1];
            if (nx && ctx.conditions.wide) gsap.to(el, { scale: 0.94, opacity: 0.55, ease: 'none', scrollTrigger: { trigger: nx, start: 'top 85%', end: 'top 25%', scrub: true } });
            else if (nx) {
              // mobile: thẻ dưới thu nhỏ, chỉ nội dung mờ đi (nền thẻ giữ đục để không nhìn xuyên thấy thẻ sau)
              var stx = { trigger: nx, start: 'top 85%', end: 'top 20%', scrub: true };
              gsap.to(el, { scale: 0.92, ease: 'none', scrollTrigger: stx });
              gsap.to(el.querySelector('[data-prod-frame]').children, { opacity: 0.3, ease: 'none', scrollTrigger: stx });
            }
            gsap.fromTo(el.querySelector('[data-prod-title]'), { y: 70, opacity: 0 }, { y: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 70%', end: 'top 35%', scrub: 0.8 } });
            gsap.fromTo(el.querySelector('[data-prod-meta]'), { y: 40, opacity: 0 }, { y: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 62%', end: 'top 30%', scrub: 0.8 } });
          });
          offs.push(function () { prods.forEach(function (el) { el.style.top = ''; }); });
        }

        if (motion) {
          // Kinh nghiệm: đường cam tự vẽ dọc mép trái danh sách, mỗi mốc thời gian sáng lên khi đường chạm tới.
          // Vẽ bằng scaleY (chỉ transform) thay cho stroke-dashoffset của SVG để nhẹ trên mobile.
          (function () {
            var list = q('.exp__list'), rows = qa('[data-exp-row]');
            if (!list || !rows.length) return;
            var rail = document.createElement('div'), line = document.createElement('span');
            rail.className = 'exp-rail'; rail.setAttribute('aria-hidden', 'true');
            line.className = 'exp-rail__line'; rail.appendChild(line);
            var dots = rows.map(function () { var d = document.createElement('span'); d.className = 'exp-rail__dot'; rail.appendChild(d); return d; });
            list.appendChild(rail);
            var place = function () {
              dots.forEach(function (d, i) {
                var r = rows[i], p = r.querySelector('.exp-row__period');
                d._y = r.offsetTop + (p ? p.offsetTop + p.offsetHeight / 2 : 32);
                d.style.top = d._y + 'px';
              });
            };
            place();
            gsap.fromTo(line, { scaleY: 0 }, { scaleY: 1, ease: 'none',
              onUpdate: function () { var h = list.offsetHeight * gsap.getProperty(line, 'scaleY'); dots.forEach(function (d) { d.classList.toggle('is-on', d._y <= h + 2); }); },
              scrollTrigger: { trigger: list, start: 'top 65%', end: 'bottom 65%', scrub: 0.4, onRefresh: place } });
            offs.push(function () { rail.remove(); });
          })();
        }

        // menu: mục active theo phần đang ở giữa màn hình (55%)
        ['top'].concat(NAV).forEach(function (id) {
          var sec = q('#' + id);
          if (!sec) return;
          ScrollTrigger.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%', onToggle: function (s) { if (s.isActive) setActive(id); } });
        });
      }

      // header: ẩn khi cuộn xuống, hiện khi cuộn lên
      var head = q('[data-head]');
      var hidden = false;
      var setHead = function (hide) { if (hide === hidden) return; hidden = hide; gsap.to(head, { yPercent: hide ? -130 : 0, autoAlpha: hide ? 0 : 1, duration: hide ? 0.35 : 0.5, ease: hide ? 'power2.in' : 'power3.out', overwrite: true }); };
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) { setHead(s.scroll() > innerHeight * 1.25 && s.direction === 1 && !state.menu); } });
      offs.push(function () { hidden = false; gsap.set(head, { yPercent: 0, autoAlpha: 1 }); });

      // nút về đầu trang
      var tt = q('[data-totop]');
      ScrollTrigger.create({ start: function () { return innerHeight * 0.85; }, end: 'max', onToggle: function (s) { gsap.to(tt, { autoAlpha: s.isActive ? 1 : 0, duration: 0.4 }); } });

      requestAnimationFrame(function () { ScrollTrigger.refresh(); });
      return function () { offs.forEach(function (f) { f(); }); };
    });

    if (document.fonts) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });

    // Vị trí cuộn khi tải lại trang chủ. Khoảng đệm preloader (100vh) có lúc hiện, có lúc bị bỏ
    // (data-seen), nên vị trí trình duyệt tự khôi phục sẽ lệch một màn hình. Script đầu trang đã
    // đặt history.scrollRestoration = manual; ở đây lưu vị trí không tính khoảng đệm và tự khôi phục.
    if (isHome) {
      var space0 = q('[data-intro-space]');
      var padNow = function () { return space0 && space0.offsetParent !== null ? space0.offsetHeight : 0; };
      window.addEventListener('pagehide', function () {
        try { sessionStorage.setItem('lvt_y', String(Math.max(0, Math.round(window.scrollY - padNow())))); } catch (e) {}
      });
      var savedY = null;
      try { savedY = sessionStorage.getItem('lvt_y'); sessionStorage.removeItem('lvt_y'); } catch (e) {}
      if (savedY !== null && +savedY > 0 && location.hash.length < 2) {
        (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () {
          requestAnimationFrame(function () {
            ScrollTrigger.refresh();
            var y = +savedY + padNow();
            if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
            ScrollTrigger.update();
          });
        });
      }
    }

    // Mở trang với #hash: cuộn tới phần đó sau khi bố cục ổn định.
    if (isHome && location.hash.length > 1) {
      var id = decodeURIComponent(location.hash.slice(1));
      if (/^[\w-]+$/.test(id)) setTimeout(function () { go(id); }, 1200);
    }
  }

  // Script đặt ở footer với phụ thuộc đúng thứ tự nên thư viện đã sẵn sàng; vẫn kiểm tra để có đường lui.
  // Đến muộn hơn 8 giây (data-late): trang đã chuyển sang bản tĩnh, giữ nguyên bản tĩnh.
  if (window.gsap && window.ScrollTrigger && window.Lenis && !html.hasAttribute('data-late')) init();
  else fallback();
})();
