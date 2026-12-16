(function () {
  var racine = document.documentElement;
  var bouton = document.getElementById("anim");

  function lire() {
    try { return localStorage.getItem("anim"); } catch (e) { return null; }
  }
  function ecrire(v) {
    try { localStorage.setItem("anim", v); } catch (e) {}
  }

  var reduit = lire() === "reduites" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function appliquer() {
    racine.classList.toggle("reduit", reduit);
    bouton.textContent = "Animations : " + (reduit ? "réduites" : "complètes");
    bouton.setAttribute("aria-pressed", String(!reduit));
  }
  bouton.addEventListener("click", function () {
    reduit = !reduit;
    ecrire(reduit ? "reduites" : "completes");
    appliquer();
  });
  appliquer();

  var cibles = {
    projets: document.querySelectorAll(".projet").length,
    competences: document.querySelectorAll(".comp").length,
    technologies: document.querySelectorAll(".technos li").length
  };

  document.querySelectorAll("[data-count]").forEach(function (el) {
    var fin = cibles[el.dataset.count] || 0;
    if (reduit) { el.textContent = fin; return; }
    var debut = null;
    function pas(t) {
      if (debut === null) debut = t;
      var p = Math.min((t - debut) / 900, 1);
      el.textContent = Math.round(fin * p);
      if (p < 1) requestAnimationFrame(pas);
    }
    requestAnimationFrame(pas);
  });

  if ("IntersectionObserver" in window) {
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("vu"); obs.unobserve(e.target); }
      });
    }, { threshold: 0.1 });
    document.querySelectorAll(".projet, .comp, .technos li, .trois > div").forEach(function (el) {
      el.classList.add("reveal");
      obs.observe(el);
    });
  }
})();

(function () {
  var champ = document.getElementById("recherche");
  var message = document.getElementById("resultat");
  var elements = document.querySelectorAll(".projet, .comp, .technos li, .trois > div");
  var sections = document.querySelectorAll("main > section");
  var colonnes = document.querySelectorAll("#enseignants thead th:not(:first-child)");
  var lignes = document.querySelectorAll("#enseignants tbody tr");

  function norme(t) {
    return t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }

  var textes = new Map();
  elements.forEach(function (el) { textes.set(el, norme(el.textContent)); });

  function filtrer() {
    var mots = norme(champ.value).split(/\s+/).filter(Boolean);
    var actif = mots.length > 0;
    var total = 0;

    elements.forEach(function (el) {
      var ok = mots.every(function (m) { return textes.get(el).indexOf(m) !== -1; });
      el.classList.toggle("cache", actif && !ok);
      if (actif && ok) total++;
      if (el.classList.contains("comp") && actif && ok) el.open = true;
    });

    colonnes.forEach(function (th, i) {
      var ok = mots.every(function (m) { return norme(th.textContent).indexOf(m) !== -1; });
      var visible = !actif || ok;
      th.classList.toggle("cache", !visible);
      lignes.forEach(function (tr) {
        tr.children[i + 1].classList.toggle("cache", !visible);
      });
    });
    lignes.forEach(function (tr) {
      var ok = mots.every(function (m) { return norme(tr.firstElementChild.textContent).indexOf(m) !== -1; });
      tr.classList.toggle("cache", actif && !ok && !tr.querySelector("td:not(.cache)"));
    });

    sections.forEach(function (s) {
      if (s.id === "accueil") { s.classList.toggle("cache", actif); return; }
      if (s.id === "contact") return;
      var contenu = s.querySelectorAll(".projet, .comp, .technos li, .trois > div");
      var colonnesVisibles = s.id === "enseignants" ? s.querySelectorAll("thead th:not(:first-child):not(.cache)") : null;
      var vide = contenu.length ? !s.querySelector(".projet:not(.cache), .comp:not(.cache), .technos li:not(.cache), .trois > div:not(.cache)") : (colonnesVisibles ? colonnesVisibles.length === 0 : false);
      s.classList.toggle("cache", actif && vide);
    });

    if (!actif) { message.hidden = true; return; }
    message.hidden = false;
    message.textContent = total
      ? total + " résultat" + (total > 1 ? "s" : "") + " pour « " + champ.value.trim() + " »"
      : "Aucun résultat pour « " + champ.value.trim() + " ». Essaie « Java », « SQL », « C3 » ou « Kathara ».";
  }

  champ.addEventListener("input", filtrer);
  champ.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { champ.value = ""; filtrer(); }
  });
})();

(function () {
  var tampon = "";
  var transitionEnCours = false;

  function jouerSons() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      var sortie = ctx.createGain();
      sortie.gain.value = 0.14;
      sortie.connect(ctx.destination);

      [784, 659.25, 698.46, 523.25].forEach(function (freq, i) {
        var t = ctx.currentTime + 0.1 + i * 0.3;
        [1, 2.01].forEach(function (mult, k) {
          var osc = ctx.createOscillator();
          var env = ctx.createGain();
          osc.type = k ? "sine" : "triangle";
          osc.frequency.value = freq * mult;
          env.gain.setValueAtTime(0, t);
          env.gain.linearRampToValueAtTime(k ? 0.25 : 1, t + 0.01);
          env.gain.exponentialRampToValueAtTime(0.001, t + 1);
          osc.connect(env); env.connect(sortie);
          osc.start(t); osc.stop(t + 1.05);
        });
      });

      var t0 = ctx.currentTime + 1.7;
      var grave = ctx.createOscillator();
      var enveloppe = ctx.createGain();
      grave.type = "sine";
      grave.frequency.setValueAtTime(110, t0);
      grave.frequency.exponentialRampToValueAtTime(38, t0 + 0.3);
      enveloppe.gain.setValueAtTime(2.2, t0);
      enveloppe.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
      grave.connect(enveloppe); enveloppe.connect(sortie);
      grave.start(t0); grave.stop(t0 + 0.5);
    } catch (err) {}
  }

  function lancerLeProces() {
    if (transitionEnCours) return;
    transitionEnCours = true;
    document.body.classList.add("transition-tribunal-active");

    var mouvementReduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.classList.contains("reduit");
    if (!mouvementReduit) jouerSons();

    window.setTimeout(function () {
      window.location.href = "danganronpa.html";
    }, mouvementReduit ? 250 : 2700);
  }

  document.addEventListener("keydown", function (e) {
    var cible = e.target;
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (cible && ((cible.tagName === "INPUT" && cible.type !== "search") || cible.tagName === "TEXTAREA" || cible.isContentEditable)) return;
    if (e.key.length !== 1) return;

    tampon = (tampon + e.key.toLowerCase()).slice(-9);

    if (tampon.endsWith("11037")) {
      tampon = "";
      lancerLeProces();
      return;
    }

  });
})();