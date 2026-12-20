/* lesson-book-embed.js  (automatic, supports MORE THAN ONE book per lesson)
 *
 * Shows the lesson's books (.html books such as index.html of a book) INSIDE the lesson page.
 *
 * How it works: it looks at the lesson's own "external links"
 * (the "externalLinks" list in that lesson's lesson_content.json).
 * EVERY link that points to an .html file on YOUR site is embedded, one frame per link,
 * in the same order as in the JSON. The link's "title" (or its text if there is no title) is used as the heading of each frame.
 * A lesson with no such link shows no book section.
 *
 * Install: put this file next to index.html and keep ONE line before </body>:
 *     <script src="lesson-book-embed.js" defer></script>
 */
(function () {
  'use strict';

  var SECTION_ID = 'lesson-book-section';
  var $ = function (id) { return document.getElementById(id); };

  var css = document.createElement('style');
  css.textContent =
    '.lb-item+.lb-item{margin-top:22px}' +
    '.lb-title{margin:0 2px 8px;font-size:1.05em;font-weight:700}' +
    '.lb-frame-wrap{position:relative;width:100%;border-radius:14px;overflow:hidden;background:#2a2b4d;' +
    'box-shadow:0 10px 30px rgba(20,20,60,.28);border:1px solid rgba(0,0,0,.08)}' +
    '.lb-frame-wrap iframe{display:block;width:100%;height:min(88vh,860px);min-height:440px;border:0}' +
    '.lb-hint{margin:8px 2px 0;font-size:.85em;opacity:.75;text-align:center}';
  document.head.appendChild(css);

  function buildSection() {
    var sec = document.createElement('div');
    sec.className = 'lesson-section lesson-book';
    sec.id = SECTION_ID;
    sec.innerHTML =
      '<h3><i class="fas fa-book-open"></i> الكتب</h3>' +
      '<div class="lesson-section-content"><div class="lb-list"></div>' +
      '<p class="lb-hint">اضغط بإصبعين للتكبير والتصغير، واستخدم أزرار اليمين للتنقل بين الصفحات. زر الشاشة الكاملة في الأعلى.</p>' +
      '</div>';
    var panel = $('lesson-content-panel');
    var anchor = document.querySelector('.external-links-section');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(sec, anchor);
    else if (panel) panel.appendChild(sec);
    else document.body.appendChild(sec);
    return sec;
  }

  // All links of the current lesson that point to an .html page on this same site.
  function findBooks() {
    var area = $('lesson-external-links-area');
    var books = [], seen = {};
    if (!area) return books;
    var links = area.querySelectorAll('a[href]');
    for (var i = 0; i < links.length; i++) {
      try {
        var u = new URL(links[i].getAttribute('href'), location.href);
        if (u.origin === location.origin && /\.html?$/i.test(u.pathname)) {
          u.searchParams.set('embed', '1');
          if (seen[u.href]) continue;
          seen[u.href] = true;
          books.push({
            url: u.href,
            label: (links[i].getAttribute('title') || links[i].textContent || '').trim()
          });
        }
      } catch (e) { /* ignore bad links */ }
    }
    return books;
  }

  function render(sec, books) {
    var list = sec.querySelector('.lb-list');
    list.innerHTML = '';
    books.forEach(function (b, i) {
      var item = document.createElement('div');
      item.className = 'lb-item';
      if (books.length > 1) {
        var h = document.createElement('h4');
        h.className = 'lb-title';
        h.textContent = b.label || ('الكتاب ' + (i + 1));
        item.appendChild(h);
      }
      var wrap = document.createElement('div');
      wrap.className = 'lb-frame-wrap';
      var f = document.createElement('iframe');
      f.title = b.label || 'الكتاب';
      f.setAttribute('allow', 'fullscreen');
      f.setAttribute('allowfullscreen', '');
      f.setAttribute('loading', 'lazy');
      f.setAttribute('src', b.url);
      wrap.appendChild(f);
      item.appendChild(wrap);
      list.appendChild(item);
    });
  }

  function update() {
    var books = findBooks();
    var sec = $(SECTION_ID);
    var key = books.map(function (b) { return b.url; }).join('|');

    if (!books.length) {                          // lesson without a book
      if (sec) {
        sec.hidden = true;
        sec.dataset.key = '';
        sec.querySelector('.lb-list').innerHTML = '';   // stop loading / unload old frames
      }
      return;
    }
    if (!sec) sec = buildSection();
    sec.hidden = false;
    if (sec.dataset.key !== key) {                // rebuild only when the set of books changed
      sec.dataset.key = key;
      render(sec, books);
    }
  }

  function start() {
    var area = $('lesson-external-links-area');
    if (area) {
      update();
      new MutationObserver(update).observe(area, { childList: true, subtree: true });
    } else {                                      // area not in the page yet: wait for it
      var wait = new MutationObserver(function () {
        if ($('lesson-external-links-area')) { wait.disconnect(); start(); }
      });
      wait.observe(document.documentElement, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
