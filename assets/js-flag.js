document.documentElement.classList.add("js");
// 27/12/2026 : l'année du pied de page suit le calendrier (sans script, l'année écrite reste affichée).
document.addEventListener("DOMContentLoaded", function () { var a = String(new Date().getFullYear()); document.querySelectorAll(".annee").forEach(function (e) { if (a >= e.textContent) e.textContent = a; }); });
