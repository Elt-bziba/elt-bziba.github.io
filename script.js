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
  var dialogue = document.getElementById("grimoire");
  var toast = document.getElementById("toast");
  var racine = document.documentElement;
  var tampon = "";
  var minuteur;

  var sections = {
    projets: "projets", competences: "competences", enseignants: "enseignants",
    technologies: "technologies", apropos: "apropos", contact: "contact", haut: "accueil"
  };

  try {
    var theme = localStorage.getItem("theme");
    if (theme) racine.setAttribute("data-theme", theme);
  } catch (e) {}

  function annoncer(texte) {
    toast.textContent = texte;
    toast.hidden = false;
    clearTimeout(minuteur);
    minuteur = setTimeout(function () { toast.hidden = true; }, 2200);
  }

  function changerTheme(valeur) {
    racine.setAttribute("data-theme", valeur);
    try { localStorage.setItem("theme", valeur); } catch (e) {}
    annoncer("Thème " + valeur);
  }

  function lancer(mot) {
    if (mot === "spellbook") {
      if (dialogue.showModal) dialogue.showModal();
      return;
    }
    if (mot === "clair") { changerTheme("light"); return; }
    if (mot === "sombre") { changerTheme("dark"); return; }
    var cible = sections[mot] && document.getElementById(sections[mot]);
    if (cible) {
      var champ = document.getElementById("recherche");
      if (champ && champ.value) { champ.value = ""; champ.dispatchEvent(new Event("input")); }
      cible.scrollIntoView({ behavior: "smooth" });
      annoncer("→ " + mot);
    }
  }

  var mots = ["spellbook", "clair", "sombre"].concat(Object.keys(sections));

  document.addEventListener("keydown", function (e) {
    var t = e.target;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    if (dialogue.open) return;
    if (e.key.length !== 1) return;
    tampon = (tampon + e.key.toLowerCase()).slice(-14);
    for (var i = 0; i < mots.length; i++) {
      if (tampon.slice(-mots[i].length) === mots[i]) { tampon = ""; lancer(mots[i]); break; }
    }
  });
})();
