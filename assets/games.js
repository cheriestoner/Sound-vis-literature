(function () {
  const G = window.GAMES || [], LOG = window.GAMES_LOG || [];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const studies = G.filter(s => s.type !== "review");

  // feature × control
  const FEATS = ["pitch", "loudness", "duration", "rhythm", "formant", "vowel", "syllable", "phoneme", "roughness", "nonlinear"];
  const LABEL = { nonlinear: "nonlinear phenomena" };
  const CTRL = ["continuous", "discrete", "both"];
  let m = '<thead><tr><th>Feature</th>' + CTRL.map(c => `<th>${c}</th>`).join("") + '<th>total</th></tr></thead><tbody>';
  FEATS.forEach(f => {
    const n = CTRL.map(c => studies.filter(s => s.control === c && s.features.includes(f)).length);
    const t = n.reduce((a, b) => a + b, 0);
    m += `<tr class="${t ? "" : "empty"}"><td>${LABEL[f] || f}</td>` + n.map(x => `<td class="${t ? "" : "zero"}">${x}</td>`).join("") + `<td class="${t ? "" : "zero"}">${t}</td></tr>`;
  });
  document.getElementById("matrix").innerHTML = m + "</tbody>";

  // filters
  const DIM = {
    control: ["continuous", "discrete", "both", "unknown"],
    readable: ["yes", "partly", "no", "unknown"],
    game: ["yes", "partly", "no", "unknown"],
    type: ["study", "background", "review"],
  };
  const f = { control: "", readable: "", game: "", type: "" };
  const fl = document.getElementById("filters");
  function filtersHTML() {
    return Object.keys(DIM).map(d =>
      `<label class="field">${d} <select data-d="${d}"><option value="">all</option>` +
      DIM[d].map(v => `<option value="${v}"${f[d] === v ? " selected" : ""}>${v} · ${G.filter(s => s[d] === v).length}</option>`).join("") +
      `</select></label>`).join("") + `<button type="button" class="chip" id="freset">reset</button> <span class="muted" id="fn"></span>`;
  }
  fl.innerHTML = filtersHTML();
  fl.addEventListener("change", e => { const d = e.target.dataset.d; if (d) { f[d] = e.target.value; draw(); } });
  fl.addEventListener("click", e => { if (e.target.id === "freset") { f.control = f.readable = f.game = f.type = ""; fl.innerHTML = filtersHTML(); draw(); } });

  // control × readable cross-table
  const cross = document.getElementById("cross");
  let c = '<thead><tr><th>control ↓ · readable →</th>' + DIM.readable.map(r => `<th>${r}</th>`).join("") + '</tr></thead><tbody>';
  DIM.control.forEach(ct => {
    c += `<tr><td><b>${ct}</b></td>` + DIM.readable.map(r => {
      const n = studies.filter(s => s.control === ct && s.readable === r).length;
      return `<td>${n ? `<button type="button" class="chip" data-c="${ct}" data-r="${r}">${n}</button>` : '<span class="muted">0</span>'}</td>`;
    }).join("") + "</tr>";
  });
  cross.innerHTML = c + "</tbody>";
  cross.addEventListener("click", e => {
    const b = e.target.closest("button[data-c]"); if (!b) return;
    f.control = b.dataset.c; f.readable = b.dataset.r; f.game = ""; f.type = "";
    fl.innerHTML = filtersHTML(); draw();
    document.getElementById("tab-h").scrollIntoView({ behavior: "smooth" });
  });

  function draw() {
    const rows = G.filter(s => Object.keys(f).every(d => !f[d] || s[d] === f[d]))
      .sort((a, b) => (a.year || "9999").localeCompare(b.year || "9999"));
    document.getElementById("fn").textContent = rows.length + " shown";
    let h = '<thead><tr><th>Study</th><th>Game?</th><th>Users</th><th>Sound · features</th><th>Control</th><th>Readable</th><th>Mapping</th><th>Study · outcome</th><th>Found · checked</th></tr></thead><tbody>';
    rows.forEach(s => {
      h += `<tr id="s-${esc(s.id)}">
        <td class="who"><b>${esc(s.authors)} ${s.year ? "(" + esc(s.year) + ")" : ""}</b><a href="${esc(s.link)}" target="_blank" rel="noopener">${esc(s.title)}</a><br><span>${esc(s.venue)}</span>${s.type !== "study" ? ` <span class="badge">${esc(s.type)}</span>` : ""}</td>
        <td>${esc(s.game)}</td>
        <td>${esc(s.users)}${s.dhh === "yes" ? ' <span class="badge dhh">DHH</span>' : ""}</td>
        <td>${esc(s.sound)}<br><span class="mono">${esc(s.features.join(", "))}</span></td>
        <td>${esc(s.control)}</td>
        <td>${esc(s.readable)}</td>
        <td class="map">${esc(s.mapping)}</td>
        <td class="res">${esc(s.study)}${s.outcome ? "<br><i>" + esc(s.outcome) + "</i>" : ""}</td>
        <td><span class="mono">${esc(s.found_via)}<br>${esc(s.checked)}</span>${s.note ? `<span class="note">${esc(s.note)}</span>` : ""}</td>
      </tr>`;
    });
    document.getElementById("gtable").innerHTML = h + "</tbody>";
  }
  draw();

  // links from the summary to table rows
  document.addEventListener("click", e => {
    const a = e.target.closest("a.sref"); if (!a) return;
    e.preventDefault();
    const id = a.getAttribute("href").slice(1);
    if (!document.getElementById(id)) { f.control = f.readable = f.game = f.type = ""; fl.innerHTML = filtersHTML(); draw(); }
    const row = document.getElementById(id); if (!row) return;
    row.scrollIntoView({ behavior: "smooth", block: "center" });
    document.querySelectorAll(".gt tr.hit").forEach(r => r.classList.remove("hit"));
    row.classList.add("hit");
    history.replaceState(null, "", "#" + id);
  });

  let l = '<thead><tr><th>#</th><th>When</th><th>Engine</th><th>Query</th><th>Aim</th><th>Used</th></tr></thead><tbody>';
  LOG.forEach(q => { l += `<tr><td>${esc(q.n)}</td><td>${esc(q.session)}</td><td>${esc(q.engine)}</td><td class="mono">${esc(q.query)}</td><td>${esc(q.aim)}</td><td>${esc(q.used)}</td></tr>`; });
  document.getElementById("glog").innerHTML = l + "</tbody>";
  document.getElementById("gbuilt").textContent = window.GAMES_BUILT || "";
})();
