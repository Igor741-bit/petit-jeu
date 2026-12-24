// Les questions du jeu. Chaque réponse donne un point à une ville, sans le dire.
// L'ordre des réponses change d'une question à l'autre pour ne rien laisser deviner.
const QUESTIONS = [
  { type: "couleurs", titre: "Quelle est ta couleur préférée ?", reponses: [
    { ville: "porto", texte: "Rouge", couleur: "#e2342d" },
    { ville: "seville", texte: "Jaune", couleur: "#ffc527" },
    { ville: "rome", texte: "Vert", couleur: "#1f9d5b" } ] },
  { type: "images", titre: "Quelle image tu préfères ?", reponses: [
    { ville: "seville", texte: "L'éventail", dessin: "eventail", muet: true },
    { ville: "porto", texte: "Les carreaux bleus", dessin: "carreaux", muet: true },
    { ville: "rome", texte: "La cathédrale", dessin: "cathedrale", muet: true } ] },
  { type: "textes", titre: "C'est quoi, ton moment de la journée ?", reponses: [
    { ville: "porto", texte: "La fin d'après-midi, quand tout devient doré" },
    { ville: "seville", texte: "Tard le soir, quand tout le monde est dehors" },
    { ville: "rome", texte: "Tôt le matin, quand la ville est encore à toi" } ] },
  { type: "textes", titre: "Qu'est-ce qui te fait craquer ?", reponses: [
    { ville: "rome", texte: "Un grand plat de pâtes fraîches" },
    { ville: "seville", texte: "Plein de petites assiettes à partager" },
    { ville: "porto", texte: "Un petit flan tiède à la cannelle" } ] },
  { type: "images", titre: "Où est-ce que tu te poserais ?", reponses: [
    { ville: "porto", texte: "Au bord du fleuve, le soir", dessin: "fleuve" },
    { ville: "rome", texte: "Sous les pins, face aux coupoles", dessin: "coupoles" },
    { ville: "seville", texte: "À l'ombre des orangers", dessin: "orangers" } ] },
  { type: "textes", titre: "Un après-midi libre, tu préfères quoi ?", reponses: [
    { ville: "rome", texte: "Une balade à vélo entre les vieilles pierres" },
    { ville: "porto", texte: "Une balade au bord de l'océan" },
    { ville: "seville", texte: "Un tour en barque au soleil" } ] },
  { type: "textes", titre: "Et le soir, on fait quoi ?", reponses: [
    { ville: "seville", texte: "On regarde danser le flamenco" },
    { ville: "rome", texte: "On jette une pièce dans une fontaine" },
    { ville: "porto", texte: "On écoute du fado dans une cave à vin" } ] },
  { type: "textes", titre: "Quel souvenir tu ramènerais ?", reponses: [
    { ville: "porto", texte: "Un carreau peint à la main" },
    { ville: "rome", texte: "Une petite cafetière à l'ancienne" },
    { ville: "seville", texte: "Un éventail en bois" } ] },
  { type: "textes", titre: "Qu'est-ce que tu mets en premier dans la valise ?", reponses: [
    { ville: "rome", texte: "De bonnes chaussures, pour remonter le temps" },
    { ville: "porto", texte: "Un gros pull, pour le vent de l'océan" },
    { ville: "seville", texte: "Des lunettes de soleil, pour les terrasses" } ] }
];

const VILLES = {
  porto:   { nom: "PORTO",   pays: "Portugal", ou: "au Portugal", idees: ["Le coucher de soleil au pont Dom-Luís", "Les caves à porto", "Une soirée fado"] },
  rome:    { nom: "ROME",    pays: "Italie", ou: "en Italie", idees: ["La vue du Jardin des orangers", "La fontaine de Trevi, le soir", "Un dîner au Trastevere"] },
  seville: { nom: "SÉVILLE", pays: "Espagne", ou: "en Espagne", idees: ["La barque, Plaza de España", "Une soirée flamenco", "Les bains arabes"] }
};

// La ville qui a le plus de points gagne. En cas d'égalité, la réponse la plus récente tranche.
function choisirVille(reponses) {
  const points = {};
  reponses.forEach(v => points[v] = (points[v] || 0) + 1);
  const max = Math.max(...Object.values(points));
  return [...reponses].reverse().find(v => points[v] === max);
}
