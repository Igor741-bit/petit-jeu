// Un petit test de personnalité : chaque réponse correspond à un caractère, et chaque caractère à une ville.
// Aucun lieu, aucun plat, aucune langue dans les questions : rien ne doit laisser deviner la suite.
// L'ordre des réponses à l'écran est tiré au sort à chaque partie (jeu.js).
const QUESTIONS = [
  { type: "couleurs", titre: "Quelle est ta couleur préférée ?", reponses: [
    { ville: "rome", texte: "Violet", couleur: "#7c5ce0" },
    { ville: "porto", texte: "Turquoise", couleur: "#1fb5ad" },
    { ville: "seville", texte: "Rose", couleur: "#ee6f9b" } ] },
  { type: "images", titre: "Quelle porte tu ouvres ?", reponses: [
    { ville: "rome", texte: "La porte à hublot", dessin: "porteHublot", muet: true },
    { ville: "porto", texte: "La porte ronde", dessin: "porteRonde", muet: true },
    { ville: "seville", texte: "La porte haute", dessin: "porteHaute", muet: true } ] },
  { type: "textes", titre: "C'est quoi, ton dimanche idéal ?", reponses: [
    { ville: "porto", texte: "Rester sous la couette jusqu'à midi" },
    { ville: "seville", texte: "Voir tous les gens que j'aime" },
    { ville: "rome", texte: "Sortir sans savoir où je vais" } ] },
  { type: "textes", titre: "En soirée, on te trouve où ?", reponses: [
    { ville: "porto", texte: "Dans un coin, en grande discussion" },
    { ville: "seville", texte: "Au milieu, à mettre l'ambiance" },
    { ville: "rome", texte: "Avec quelqu'un que je viens de rencontrer" } ] },
  { type: "images", titre: "Quel ciel te ressemble ?", reponses: [
    { ville: "rome", texte: "Les nuages roses", dessin: "nuages" },
    { ville: "seville", texte: "L'orage", dessin: "orage" },
    { ville: "porto", texte: "La pleine lune", dessin: "lune" } ] },
  { type: "textes", titre: "Quel superpouvoir tu choisis ?", reponses: [
    { ville: "porto", texte: "Lire dans les pensées" },
    { ville: "seville", texte: "Ne jamais être fatiguée" },
    { ville: "rome", texte: "Devenir invisible" } ] },
  { type: "textes", titre: "Un après-midi à deux, tu préfères quoi ?", reponses: [
    { ville: "seville", texte: "Cuisiner avec la musique trop fort" },
    { ville: "porto", texte: "S'asseoir et refaire le monde" },
    { ville: "rome", texte: "Marcher sans but précis" } ] },
  { type: "textes", titre: "Quand quelque chose te tracasse, tu fais quoi ?", reponses: [
    { ville: "rome", texte: "Je cherche une solution tout de suite" },
    { ville: "porto", texte: "J'y pense longtemps, en silence" },
    { ville: "seville", texte: "J'en parle à tout le monde" } ] },
  { type: "images", titre: "Quelle forme t'attire le plus ?", reponses: [
    { ville: "seville", texte: "Les zigzags", dessin: "zigzags", muet: true },
    { ville: "porto", texte: "Les cercles", dessin: "cercles", muet: true },
    { ville: "rome", texte: "La spirale", dessin: "spirale", muet: true } ] },
  { type: "textes", titre: "Dans un film, tu serais…", reponses: [
    { ville: "rome", texte: "Celle qui résout le mystère" },
    { ville: "porto", texte: "Celle qui cache un secret" },
    { ville: "seville", texte: "Celle qui fait rire toute la salle" } ] },
  { type: "textes", titre: "Tes amis t'appellent quand…", reponses: [
    { ville: "rome", texte: "Ils ont une question impossible" },
    { ville: "porto", texte: "Ils ont besoin d'être écoutés" },
    { ville: "seville", texte: "Ils ont envie de sortir" } ] },
  { type: "textes", titre: "Au moment de choisir, tu écoutes…", reponses: [
    { ville: "seville", texte: "Ton instinct" },
    { ville: "porto", texte: "Ton cœur" },
    { ville: "rome", texte: "Ta tête" } ] }
];

// « portrait » : ce que les réponses disent d'elle. « brin » : la touche ajoutée quand la ville arrive deuxième.
const VILLES = {
  porto:   { nom: "PORTO",   pays: "Portugal", ou: "au Portugal", portrait: "Tu es une rêveuse au cœur tendre", brin: "avec une vraie part de rêve", lien: "Comme toi, Porto est douce, profonde, et se découvre sans se presser.", idees: ["Le coucher de soleil au pont Dom-Luís", "Les caves à porto", "Une soirée fado"] },
  rome:    { nom: "ROME",    pays: "Italie", ou: "en Italie", portrait: "Tu es une curieuse que tout émerveille", brin: "avec une curiosité sans fin", lien: "Comme toi, Rome cache une surprise à chaque coin de rue.", idees: ["La vue du Jardin des orangers", "La fontaine de Trevi, le soir", "Un dîner au Trastevere"] },
  seville: { nom: "SÉVILLE", pays: "Espagne", ou: "en Espagne", portrait: "Tu es solaire, et tu entraînes tout le monde", brin: "avec une énergie contagieuse", lien: "Comme toi, Séville est chaleureuse, vivante, et n'a jamais sommeil.", idees: ["La barque, Plaza de España", "Une soirée flamenco", "Les bains arabes"] }
};

// Les villes, de la plus proche de sa personnalité à la moins proche (sans celles à zéro).
// En cas d'égalité, la réponse la plus récente tranche.
function classer(reponses) {
  const points = v => reponses.filter(x => x === v).length;
  return [...new Set([...reponses].reverse())].sort((a, b) => points(b) - points(a));
}
