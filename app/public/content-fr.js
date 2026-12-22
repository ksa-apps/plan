// Souffle — French program content. Same structure as content.js (Arabic).
// Keys match the answer options in the French quiz (arreter.html) exactly.

export const BRAND = 'Souffle';
export const SUPPORT_EMAIL = 'souffle.programme@gmail.com';

// ---------- baseline from quiz ----------
export const BASELINE = {
  'Moins de 5 cigarettes': { n: 4, unit: 'cigarettes' },
  '5 à 10': { n: 8, unit: 'cigarettes' },
  '11 à 20': { n: 15, unit: 'cigarettes' },
  "Plus d'un paquet": { n: 25, unit: 'cigarettes' },
};
export const DEFAULT_AMOUNT = '5 à 10';

// € per week (midpoint of the quiz range)
export const WEEKLY_SPEND = { 'Moins de 30 €': 20, '30 à 60 €': 45, '60 à 100 €': 80, 'Plus de 100 €': 120 };

export const QUIT_DAY = 14;

export function allowedShare(day) {
  if (day <= 3) return 1;
  if (day <= 6) return 0.75;
  if (day <= 9) return 0.5;
  if (day <= 13) return 0.25;
  return 0;
}

export function dailyTarget(baselineN, day) {
  return Math.round(baselineN * allowedShare(day));
}

export const PHASES = [
  { from: 1, to: 3, name: "Jours d'observation", desc: "Fume normalement, mais note chaque cigarette et ce qui l'a déclenchée. Le but : te comprendre, pas encore réduire." },
  { from: 4, to: 13, name: 'Réduction progressive', desc: "Tous les quelques jours, ton nombre baisse. Tu commences par les cigarettes dont tu peux te passer, et tu gardes les plus dures pour la fin." },
  { from: 14, to: 14, name: "Jour J", desc: "Aujourd'hui, zéro. Tu t'y prépares depuis deux semaines, et tu as un plan pour chaque moment difficile." },
  { from: 15, to: 90, name: 'Tenir bon', desc: "Les deux premières semaines après l'arrêt sont les plus dures. Ensuite, les envies s'espacent et faiblissent." },
];

// ---------- triggers: one entry per quiz option ----------
export const TRIGGERS = {
  'Avec le café du matin': {
    why: "Depuis des années, ton cerveau associe la première gorgée de café à la première cigarette. Ce lien se casse quand tu changes le rituel du café lui-même.",
    swaps: ["Bois ton café ailleurs qu'à ton endroit habituel pour fumer", 'Commence la journée par un grand verre d\'eau avant le café', 'Prends ton café en marchant 5 minutes au lieu de rester assis'],
  },
  'Après les repas': {
    why: "Après le repas, le corps passe en mode détente et cherche une « fin ». La cigarette est devenue le signal que le repas est terminé.",
    swaps: ['Lève-toi de table tout de suite, lave-toi les mains ou brosse-toi les dents', 'Garde un chewing-gum sans sucre ou une menthe sur toi', 'Marche 10 minutes après le déjeuner ou le dîner'],
  },
  'Au travail, quand je stresse': {
    why: "La cigarette ne réduit pas vraiment le stress. Elle calme le manque de nicotine qu'elle a elle-même créé, d'où l'impression qu'elle t'apaise.",
    swaps: ['Respiration 4-4-6 pendant deux minutes (dans le bouton SOS)', "Garde ta pause, mais sans cigarette : de l'eau ou quelques pas dehors", 'Découpe la grosse tâche en une seule petite étape et commence par elle'],
  },
  'En voiture': {
    why: "La voiture est un lieu fermé et répétitif, devenu une « zone fumeur ». Dès que tu démarres, ton cerveau attend sa cigarette.",
    swaps: ['Nettoie la voiture et sors-en le briquet et le cendrier', 'Prépare un podcast ou une playlist pour la route', "Garde de l'eau ou des fruits secs à portée de main"],
  },
  'En soirée, entre amis': {
    why: "En soirée, fumer n'est pas qu'une habitude, c'est un moment partagé. Le défi : rester avec les autres sans que la cigarette en fasse partie.",
    swaps: ['Dis à tes amis que tu réduis : la plupart respecteront', 'Garde un verre ou une tasse en main pendant la soirée', "Mets-toi loin des fumeurs, et éloigne-toi un moment si l'envie monte"],
  },
  "Quand je m'ennuie": {
    why: "L'ennui pousse le cerveau à chercher un « événement ». La cigarette est devenue le plus facile à portée de main.",
    swaps: ['Prépare une liste de 5 choses rapides à faire quand tu t\'ennuies', "Occupe tes mains : une balle anti-stress, un stylo, n'importe quoi", 'Appelle quelqu\'un ou sors faire un petit tour'],
  },
};

// ---------- fears ----------
export const FEARS = {
  'Prendre du poids': "Une petite prise de poids est possible les premières semaines, parce que l'appétit et le goût reviennent. Garde des en-cas sains à portée de main, et rappelle-toi : le bénéfice pour ta santé dépasse de loin quelques kilos.",
  'Être irritable et stressé(e)': "L'irritabilité est la plus forte les 3 à 7 premiers jours, puis elle baisse nettement. Le bouton SOS et la respiration sont faits pour ces moments-là. Préviens aussi ton entourage que tu traverses quelques jours difficiles.",
  'Échouer encore une fois': "Tes tentatives passées ne sont pas des échecs, c'est de l'entraînement. Cette fois tu as un plan pour tes déclencheurs. Et si tu craques sur une cigarette, tu reprends le plan dès le lendemain, sans repartir de zéro.",
  'Perdre ma pause à moi': "La cigarette, c'était 5 minutes rien que pour toi. Ces minutes t'appartiennent toujours, avec autre chose : marcher, respirer, un café tranquille. La pause reste, la cigarette part.",
  'Être mis(e) à l\'écart par mes amis fumeurs': "Pas besoin de quitter tes amis. La plupart des gens découvrent que leurs proches les soutiennent plus que prévu. Commence par les sorties où l'on fume le moins.",
};

export const KIND_NOTES = {
  'Tabac à rouler': "Le tabac à rouler n'est pas moins nocif que les cigarettes classiques. Le plan fonctionne pareil : compte chaque cigarette roulée comme une cigarette.",
  'Vape / cigarette électronique': "La vape contient de la nicotine et crée la même dépendance. Ton plan réduit le nombre de sessions par jour de la même façon.",
  'Plusieurs à la fois': "Si tu utilises plusieurs produits, ne remplace pas l'un par l'autre. Compte chaque utilisation comme une unité dans ton suivi.",
};

// ---------- health timeline (general information) ----------
export const HEALTH = [
  { mins: 20, t: '20 minutes', d: 'Ton rythme cardiaque et ta tension commencent à revenir à la normale.' },
  { mins: 720, t: '12 heures', d: 'Le monoxyde de carbone dans ton sang redescend à un niveau normal.' },
  { mins: 2880, t: '2 jours', d: "L'odorat et le goût commencent à s'améliorer." },
  { mins: 4320, t: '3 jours', d: 'La nicotine a quitté ton corps, et beaucoup de gens respirent plus facilement.' },
  { mins: 20160, t: '2 semaines', d: 'Ta circulation s\'améliore : marcher et monter les escaliers devient plus facile.' },
  { mins: 129600, t: '3 mois', d: 'Ta fonction pulmonaire s\'améliore nettement, la toux et l\'essoufflement diminuent.' },
  { mins: 525600, t: '1 an', d: 'Ton risque de maladie cardiaque est environ divisé par deux par rapport à un fumeur.' },
];
export const HEALTH_NOTE = "Informations générales pour te motiver, pas un avis médical. Si tu envisages des substituts nicotiniques ou un traitement, parles-en à un médecin ou un pharmacien. Aide gratuite : Tabac Info Service, 39 89.";

// ---------- craving SOS ----------
export const SOS = {
  title: "L'envie va passer",
  lines: ["Une envie atteint son pic en quelques minutes, puis redescend.", "Tu n'as pas à résister pour toujours, juste les 3 prochaines minutes."],
  breath: { in: 4, hold: 4, out: 6, rounds: 12 },
  quick: ["Bois un grand verre d'eau froide", 'Change de pièce tout de suite', 'Un chewing-gum ou une menthe', 'Appelle quelqu\'un', 'Écris pourquoi tu as commencé ce plan'],
};

// ---------- 21 daily lessons ----------
export const LESSONS = [
  { t: 'Pourquoi la volonté ne suffit pas', b: "La plupart des gens qui essaient d'arrêter comptent uniquement sur leur volonté. Le problème : fumer n'est pas une décision unique, ce sont des dizaines de moments par jour liés à des lieux, des heures et des émotions. C'est pour ça que ton plan travaille sur ces moments, pas sur ta force de caractère.", task: "Aujourd'hui, fume normalement, mais note chaque cigarette dans l'appli avec ce qui l'a déclenchée." },
  { t: 'La carte de tes déclencheurs', b: "Presque chaque cigarette a une « raison » juste avant : un café, un repas, du stress, de l'ennui. Quand tu connais tes 3 plus gros déclencheurs, tu sais exactement où tu as besoin d'un plan B. Beaucoup de gens découvrent que la moitié de leurs cigarettes n'étaient pas vraiment nécessaires.", task: "Continue à noter. Après chaque cigarette, demande-toi : mon envie était à combien sur 10 ?" },
  { t: 'Les cigarettes faciles et les difficiles', b: "Toutes les cigarettes ne se valent pas. Certaines, tu les fumes en pilote automatique. D'autres comptent vraiment, comme la première du matin. Ton plan commence par supprimer les faciles, et garde les difficiles pour la fin, quand tu seras prêt(e).", task: 'Repère 3 cigarettes de ta journée dont tu peux te passer dès demain.' },
  { t: 'Première étape de réduction', b: "À partir d'aujourd'hui, ton objectif baisse d'environ un quart. Pas besoin d'être parfait(e). L'important : retarder chaque cigarette d'au moins 10 minutes quand l'envie arrive. Ce délai apprend à ton cerveau que l'envie passe, même sans fumer.", task: "Avant chaque cigarette aujourd'hui : attends 10 minutes. Si l'envie est passée, bravo." },
  { t: 'Ce qui se passe dans ton cerveau', b: "La nicotine libère de la dopamine très vite, et avec le temps le cerveau s'habitue et en redemande. Quand tu réduis, il proteste un peu : cette protestation, c'est l'envie. C'est un signe que ton corps récupère, pas que tu as besoin d'une cigarette.", task: "Quand une envie arrive aujourd'hui, dis-toi : « c'est mon cerveau qui récupère ». Et essaie le bouton SOS." },
  { t: 'Change le rituel, pas seulement la cigarette', b: "Le lieu, l'heure, la tasse, le briquet : tout fait partie de l'habitude. Quand tu changes le rituel autour de la cigarette, l'envie elle-même faiblit. Tu fumes avec ton café ? Change d'endroit pour le café. En voiture ? Nettoie-la.", task: 'Change une seule chose aujourd\'hui dans ton déclencheur le plus fort (le lieu, l\'heure ou l\'objet).' },
  { t: 'À mi-chemin', b: "Aujourd'hui, ton objectif est la moitié de ce que tu fumais. C'est une vraie victoire. Ton corps s'habitue à moins de nicotine, et les jours qui viennent seront plus faciles que tu ne le penses. Regarde l'argent que tu as déjà économisé.", task: "Ouvre ta page de progrès, regarde combien tu as économisé, et décide ce que tu en feras." },
  { t: 'Le stress sans cigarette', b: "Beaucoup de fumeurs ont l'impression que la cigarette les calme. En réalité, elle calme le manque qu'elle a elle-même créé. Les non-fumeurs n'en ont pas besoin pour se détendre. Respirer profondément produit le même effet en deux minutes.", task: "Fais la respiration 4-4-6 deux fois aujourd'hui, même sans envie." },
  { t: 'Prépare les derniers jours', b: "Il reste peu de jours avant le Jour J. Ceux qui réussissent se préparent : ils repèrent les moments difficiles, préparent des alternatives et préviennent un proche. Te préparer aujourd'hui rendra le Jour J bien plus facile.", task: "Écris les 3 moments les plus difficiles que tu prévois après l'arrêt, et à côté, l'alternative de ton plan." },
  { t: 'Les amis et les soirées', b: "Beaucoup ont peur qu'arrêter de fumer veuille dire arrêter de sortir. Pas du tout. La plupart de tes amis respecteront ta décision, et certains seront même inspirés. L'important : décider avant la soirée ce que tu diras si on te propose une cigarette.", task: "Prépare ta phrase : « Non merci, je réduis en ce moment. » Et dis-la avec assurance." },
  { t: 'Le dernier quart', b: "Aujourd'hui, tu fumes un quart de ce que tu fumais. Les cigarettes qui restent sont les plus difficiles, c'est normal. Fixe-leur des heures précises plutôt que de les laisser au hasard, pour que ton cerveau comprenne que fumer est devenu l'exception.", task: "Décide à l'avance à quelles heures tu fumeras aujourd'hui, et ne fume pas en dehors." },
  { t: 'Fais le vide', b: "Avant le Jour J, sors briquets, cendriers et paquets de secours de chez toi, de ta voiture et de ton bureau. Chaque objet qui reste est une invitation à rechuter. Un environnement propre, c'est moins de décisions à prendre.", task: "Aujourd'hui, débarrasse au moins un endroit de tout ce qui sert à fumer." },
  { t: 'La veille du Jour J', b: "Demain, c'est ton jour. Couche-toi tôt si tu peux : la fatigue augmente les envies. Prépare de l'eau, des chewing-gums et des menthes, et mets l'appli sur ton premier écran. Et rappelle-toi pourquoi tu as commencé : ta récompense t'attend.", task: "Fume ta dernière cigarette ce soir en pleine conscience, et dis-toi : c'est la dernière du plan." },
  { t: 'Jour J 🎯', b: "Aujourd'hui, zéro. Pas besoin de penser à « pour toujours », pense seulement à aujourd'hui. Les envies vont arriver par vagues, chacune dure quelques minutes puis passe. Utilise le bouton SOS autant que tu veux, il est fait pour ça.", task: "Un seul objectif aujourd'hui : une journée entière sans fumer. Note ta réussite ce soir." },
  { t: 'Deuxième jour', b: "Les jours 2 et 3 sont souvent les plus durs, car la nicotine quitte ton corps. L'irritabilité et la difficulté à te concentrer sont normales et temporaires. Bois beaucoup d'eau, bouge, et réduis un peu le café si tu te sens nerveux(se).", task: "Utilise le bouton SOS au moins une fois, et marche 10 minutes aujourd'hui." },
  { t: 'Si tu craques', b: "Une cigarette ne veut pas dire que tu as échoué. Le vrai danger, c'est de penser « c'est fichu, autant fumer normalement ». Si tu craques, note-la, regarde ce qui l'a déclenchée, et reprends ton plan à la minute même. Tu ne repars pas de zéro.", task: "Écris dès maintenant ce que tu feras si tu craques, pour que la décision soit déjà prise." },
  { t: "L'appétit et le poids", b: "L'appétit revient et la nourriture a meilleur goût, donc c'est normal de manger un peu plus. Prépare des en-cas sains : concombre, carottes, une poignée de noix, des fruits. Et bois un verre d'eau avant de manger quand une fringale arrive.", task: "Prépare un en-cas sain à portée de main pour les moments d'envie." },
  { t: 'Une semaine sans fumer', b: "Tu approches d'une semaine complète. La plupart des symptômes physiques commencent à s'atténuer à partir de maintenant. Ce qui reste, ce sont l'habitude et les souvenirs, et ils s'affaiblissent chaque fois que tu traverses un moment sans cigarette.", task: "Regarde combien tu as économisé, et mets-en une partie de côté pour ta récompense." },
  { t: 'Les situations imprévues', b: "Une mauvaise nouvelle, une dispute, une longue soirée : ce sont ces moments qui font rechuter. La règle : ne décide jamais de fumer quand tu es contrarié(e). Attends 15 minutes, respire, puis décide.", task: "Choisis une personne que tu peux appeler en cas de coup dur, et préviens-la dès maintenant." },
  { t: 'Ta nouvelle identité', b: "Il y a une grande différence entre « j'essaie d'arrêter » et « je ne fume pas ». La deuxième phrase ferme la porte avant qu'elle s'ouvre. Chaque jour sans fumer est une nouvelle preuve que tu es quelqu'un qui ne fume pas.", task: "Si on te propose une cigarette aujourd'hui, réponds : « Je ne fume pas », pas « j'essaie d'arrêter »." },
  { t: 'Et maintenant ?', b: "Tu as terminé les 3 premières semaines du plan. Les envies reviendront parfois, mais plus faibles et plus espacées. Continue à noter tes journées, utilise le bouton SOS si besoin. Et offre-toi la récompense de cette première grande étape.", task: 'Réserve ou planifie la récompense que tu avais choisie au début.' },
];

export const EMAIL = {
  loginSubject: 'Ton lien de connexion à Souffle',
  loginBody: (url) => `Voici ton lien de connexion à Souffle (valable 30 minutes) :\n\n${url}\n\nSi tu n'as rien demandé, ignore ce message.`,
  welcomeSubject: 'Bienvenue sur Souffle 👋 Ton plan est prêt',
  welcomeBody: (url) => `Bienvenue sur Souffle.\n\nTon plan personnel est prêt : 3 jours d'observation, puis une réduction progressive, et ton Jour J au jour ${QUIT_DAY}.\n\nOuvre ton plan ici :\n${url}`,
  dailySubject: (day, lesson) => `Jour ${day} : ${lesson.t}`,
  dailyBody: (day, lesson, target, unit, url) => `${lesson.b}\n\nMission du jour : ${lesson.task}\n\n${target === null ? '' : (target === 0 ? 'Objectif du jour : zéro 🎯' : `Objectif du jour : ${target} ${unit} maximum`)}\n\nNote ta journée : ${url}`,
};
