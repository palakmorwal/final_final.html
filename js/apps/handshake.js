/* handshake: swipe through graphic design jobs (very low pay, very long requirements).
   Layout after a monochrome LCD dating-app screen: app icon top-left, picture card in the
   middle, ▲ ♥ ✕ ▼ down the right. Accept → "IT'S A MATCH", reject → next card.
   Swipe the card (drag) or use the buttons / arrow keys. CMYK: black pixels on a yellow LCD. */
(function () {
  const FF = window.FF;
  const { $, esc, wm } = FF;

  /* tiny pixel-art helper: rows of "#" become an SVG path */
  const pix = rows => `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><path d="${rows.map((r, y) => [...r].map((c, x) => c === "#" ? `M${x} ${y}h1v1h-1z` : "").join("")).join("")}"/></svg>`;
  const HEART = pix(["..###...###..", ".#####.#####.", "#############", "#############", "#############", ".###########.", "..#########..", "...#######...", "....#####....", ".....###.....", "......#......"]);
  const CROSS = pix(["##.......##", "###.....###", ".###...###.", "..###.###..", "...#####...", "....###....", "...#####...", "..###.###..", ".###...###.", "###.....###", "##.......##"]);
  const UP = pix(["....#....", "...###...", "..##.##..", ".##...##.", "##.....##"]);
  const DOWN = pix(["##.....##", ".##...##.", "..##.##..", "...###...", "....#...."]);
  const CASE = pix(["...######...", "...#....#...", "############", "#..........#", "#....##....#", "############", "#..........#", "#..........#", "############"]);
  const SHAKE = pix(["##..........##", "###........###", ".###.####.###.", "..##########..", "..###.##.###..", "...########...", "....######....", ".....####....."]);

  let state = null; // survives closing the window
  const fresh = () => ({ i: 0, applied: 0, nope: 0, view: "card" });

  FF.apps = FF.apps || {};
  FF.apps.handshake = () => {
    const jobs = window.CONTENT.handshake;
    if (!state) state = fresh();
    wm.open({
      id: "handshake", title: "Handshake", icon: "i-hand", width: 470, height: 610, minWidth: 300, minHeight: 420,
      body: `<div class="hs">
        <div class="hs-lcd" tabindex="0" aria-label="Handshake. Left arrow rejects, right arrow applies, up and down scroll the job.">
          <div class="hs-left"><span class="hs-logo" title="Handshake">${CASE}</span><span class="hs-count" aria-live="polite"></span></div>
          <div class="hs-stage"></div>
          <div class="hs-right">
            <button class="hs-btn hs-up" aria-label="Scroll job details up">${UP}</button>
            <button class="hs-btn hs-like" aria-label="Apply (like)">${HEART}</button>
            <span class="hs-rule" aria-hidden="true"></span>
            <button class="hs-btn hs-nope" aria-label="Reject">${CROSS}</button>
            <button class="hs-btn hs-down" aria-label="Scroll job details down">${DOWN}</button>
          </div>
        </div>
        <div class="statusbar"><span class="hs-status"></span><span class="hs-total"></span></div>
      </div>`,
      onInit({ el }) {
        const lcd = $(".hs-lcd", el), stage = $(".hs-stage", el);
        const rm = FF.reducedMotion();
        let busy = false;

        const status = () => {
          $(".hs-status", el).textContent = `Applications sent: ${state.applied} · Rejected: ${state.nope}`;
          $(".hs-total", el).textContent = "Earned so far: $0.00";
          $(".hs-count", el).textContent = state.view === "card" ? `${Math.min(state.i + 1, jobs.length)}/${jobs.length}` : "";
          const card = state.view === "card";
          ["hs-up", "hs-like", "hs-nope", "hs-down"].forEach(c => { $("." + c, el).disabled = !card; });
        };

        function renderCard() {
          state.view = state.i >= jobs.length ? "end" : "card";
          if (state.view === "end") return renderEnd();
          const j = jobs[state.i];
          stage.innerHTML = `<article class="hs-card" aria-label="${esc(j.title)} at ${esc(j.company)}">
              <div class="hs-photo"><img src="${esc(j.img)}" alt="" draggable="false"></div>
              <div class="hs-info" tabindex="-1">
                <h3>${esc(j.title)}</h3>
                <p class="hs-co">${esc(j.company)}</p>
                <p class="hs-pay">PAY: ${esc(j.pay)}</p>
                <p class="hs-meta">${esc(j.where)}<br>${esc(j.type)}</p>
                <p class="hs-req-h">REQUIREMENTS (${j.reqs.length}):</p>
                <ul>${j.reqs.map(r => `<li>${esc(r)}</li>`).join("")}</ul>
                <p class="hs-end">— that's all. for now. —</p>
              </div>
              <span class="hs-more" aria-hidden="true">▼ MORE</span>
              <span class="hs-stamp like" aria-hidden="true">APPLY</span>
              <span class="hs-stamp nope" aria-hidden="true">NOPE</span>
            </article>`;
          const card = $(".hs-card", stage), info = $(".hs-info", stage), more = $(".hs-more", stage);
          const moreState = () => { more.hidden = info.scrollTop + info.clientHeight >= info.scrollHeight - 4; };
          info.addEventListener("scroll", moreState);
          requestAnimationFrame(moreState);
          dragify(card);
          status();
        }

        function renderMatch(j) {
          state.view = "match";
          const you = FF.owner() || "you";
          stage.innerHTML = `<section class="hs-match" role="alertdialog" aria-labelledby="hs-m-h">
              <h3 id="hs-m-h">IT'S A <br>MATCH!</h3>
              <p class="hs-m-sub">${esc(j.company)} wants you too.</p>
              <div class="hs-pair">
                <figure><img src="assets/handshake/you.png" alt=""><figcaption>${esc(you)}</figcaption></figure>
                <span class="hs-shake">${SHAKE}</span>
                <figure><img src="${esc(j.img)}" alt=""><figcaption>${esc(j.company)}</figcaption></figure>
              </div>
              <p class="hs-quote">“${esc(j.match)}”</p>
              <div class="hs-actions">
                <button class="hs-cta hs-send">SEND PORTFOLIO</button>
                <button class="hs-cta hs-keep">KEEP SWIPING</button>
              </div>
            </section>`;
          $(".hs-send", stage).addEventListener("click", e => {
            e.currentTarget.textContent = "SENT ✓ SEEN 0.4s AGO";
            e.currentTarget.disabled = true;
            $(".hs-quote", stage).textContent = "…no reply. (They're 'reviewing applications'.)";
          });
          $(".hs-keep", stage).addEventListener("click", next);
          status();
          $(".hs-keep", stage).focus();
        }

        function renderEnd() {
          state.view = "end";
          stage.innerHTML = `<section class="hs-endscreen">
              <span class="hs-big">${CASE}</span>
              <h3>NO MORE JOBS IN YOUR AREA.</h3>
              <p>You applied to ${state.applied} and rejected ${state.nope}.<br>Total salary offered: $0.00 (plus exposure).</p>
              <p>Have you tried lowering your standards?</p>
              <button class="hs-cta hs-again">LOWER STANDARDS</button>
            </section>`;
          $(".hs-again", stage).addEventListener("click", () => { state = fresh(); renderCard(); lcd.focus(); });
          status();
        }

        function next() { state.i++; state.view = "card"; renderCard(); lcd.focus(); }

        /* decide: fly the card out, stamp it, then go to the match or next card */
        function decide(like) {
          const card = $(".hs-card", stage);
          if (!card || busy) return;
          busy = true;
          card.classList.add(like ? "show-like" : "show-nope");
          card.style.transition = rm ? "none" : "transform .28s ease-in, opacity .28s";
          card.style.transform = `translateX(${like ? 140 : -140}%) rotate(${like ? 18 : -18}deg)`;
          card.style.opacity = "0";
          setTimeout(() => {
            busy = false;
            if (like) { state.applied++; renderMatch(jobs[state.i]); }
            else { state.nope++; next(); }
          }, rm ? 0 : 300);
        }

        /* drag / swipe the card */
        function dragify(card) {
          let sx = 0, sy = 0, dx = 0, on = false;
          card.addEventListener("pointerdown", e => {
            if (e.button > 0 || busy) return;
            on = true; sx = e.clientX; sy = e.clientY; dx = 0;
            card.style.transition = "none";
          });
          card.addEventListener("pointermove", e => {
            if (!on) return;
            dx = e.clientX - sx;
            const dy = e.clientY - sy;
            // vertical movement scrolls the details; horizontal movement swipes
            if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
            try { if (!card.hasPointerCapture(e.pointerId)) card.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
            card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
            card.classList.toggle("show-like", dx > 30);
            card.classList.toggle("show-nope", dx < -30);
          });
          const end = () => {
            if (!on) return;
            on = false;
            const w = card.offsetWidth;
            if (Math.abs(dx) > Math.min(110, w * .35)) decide(dx > 0);
            else {
              card.style.transition = rm ? "none" : "transform .18s";
              card.style.transform = "";
              card.classList.remove("show-like", "show-nope");
            }
          };
          card.addEventListener("pointerup", end);
          card.addEventListener("pointercancel", end);
        }

        const scrollInfo = d => { const info = $(".hs-info", stage); if (info) info.scrollTop += d; };
        $(".hs-like", el).addEventListener("click", () => decide(true));
        $(".hs-nope", el).addEventListener("click", () => decide(false));
        $(".hs-up", el).addEventListener("click", () => scrollInfo(-60));
        $(".hs-down", el).addEventListener("click", () => scrollInfo(60));
        lcd.addEventListener("keydown", e => {
          if (state.view !== "card" || e.target.closest("button")) return;
          if (e.key === "ArrowRight") { e.preventDefault(); decide(true); }
          else if (e.key === "ArrowLeft") { e.preventDefault(); decide(false); }
          else if (e.key === "ArrowDown") { e.preventDefault(); scrollInfo(60); }
          else if (e.key === "ArrowUp") { e.preventDefault(); scrollInfo(-60); }
        });

        if (state.view === "match") state.i++; // closed on a match screen: carry on with the next job
        if (state.view === "end") renderEnd();
        else renderCard();
      }
    });
  };
})();
