/* font gallery: a WordArt-style gallery of the fonts graphic designers love to hate,
   with a FONTONE swatch card for the selected style. Tiles are pre-rendered images
   (assets/fontgallery/) so they look the same on devices without these fonts. */
(function () {
  const FF = window.FF;
  const { $, $$, esc, wm } = FF;

  FF.apps = FF.apps || {};
  FF.apps.fonts = () => {
    const tiles = window.CONTENT.fontGallery;
    wm.open({
      id: "fonts", title: "Font Gallery", icon: "i-fonts", width: 640, height: 660, minWidth: 300, minHeight: 360,
      body: `<div class="fg">
        <p class="fg-label" id="fg-label">Select a <u>f</u>ont style:</p>
        <div class="fg-grid" role="listbox" aria-labelledby="fg-label">
          ${tiles.map((t, i) => `<button class="fg-tile${i === 0 ? " selected" : ""}" role="option" aria-selected="${i === 0}" data-i="${i}" aria-label="${esc(t.font)}" tabindex="${i === 0 ? 0 : -1}"><img src="${esc(t.img)}" alt="" width="330" height="240" decoding="async"></button>`).join("")}
        </div>
        <div class="dlg-btns fg-btns"><button class="btn default fg-ok">OK</button><button class="btn fg-cancel">Cancel</button></div>
        <section class="fg-card" aria-live="polite">
          <p class="fg-brand">FONTONE<sup>®</sup></p>
          <p class="fg-name"></p>
          <p class="fg-code"></p>
          <p class="fg-roast"></p>
        </section>
      </div>`,
      onInit({ el, close }) {
        const grid = $(".fg-grid", el), btns = $$(".fg-tile", grid);
        let sel = 0;
        const show = i => {
          sel = i;
          btns.forEach((b, j) => { const on = j === i; b.classList.toggle("selected", on); b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
          const t = tiles[i];
          $(".fg-name", el).textContent = t.font;
          $(".fg-code", el).textContent = t.code;
          $(".fg-roast", el).textContent = t.roast || "";
        };
        const ok = () => wm.dialog({
          title: "Font Gallery", icon: "i-info",
          message: `<b>${esc(tiles[sel].font)}</b> has been applied to your entire portfolio.<br>Your creative director has been notified.`
        });
        btns.forEach((b, i) => {
          b.addEventListener("click", () => show(i));
          b.addEventListener("dblclick", () => { show(i); ok(); });
        });
        grid.addEventListener("keydown", e => {
          const cols = Math.max(1, btns.filter(b => b.offsetTop === btns[0].offsetTop).length);
          const j = { ArrowRight: sel + 1, ArrowLeft: sel - 1, ArrowDown: sel + cols, ArrowUp: sel - cols, Home: 0, End: btns.length - 1 }[e.key];
          if (e.key === "Enter") { e.preventDefault(); ok(); return; }
          if (j == null || !btns[j]) return;
          e.preventDefault();
          show(j);
          btns[j].focus();
          btns[j].scrollIntoView({ block: "nearest" });
        });
        $(".fg-ok", el).addEventListener("click", ok);
        $(".fg-cancel", el).addEventListener("click", close);
        show(0);
      }
    });
  };
})();
