// Chargé dans l'en-tête. « anime » : murs en 3D ; « vif » : titres, prix et sections animés.
// Sans ces classes, l'accueil reste une page verticale ordinaire, lisible sans 3D ni mouvement.
(() => {
  const racine = document.documentElement;
  if (document.createElement('canvas').getContext('webgl2')) racine.classList.add('anime');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) racine.classList.add('vif');
  // Un module n'a pas démarré (fichier bloqué, vieux navigateur) : tout redevient visible
  addEventListener('load', () => setTimeout(() => { if (window.filPret) return; racine.classList.remove('anime', 'vif'); document.querySelector('.tete')?.classList.remove('mural'); }, 4000));
})();
