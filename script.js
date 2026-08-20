const SUPABASE_URL =
"https://qfgrsozmosrmrpuvfept.supabase.co";
const SUPABASE_KEY =
"sb_publishable_hjneXqTkeyOR4fha2kZv-Q_ydzbXolw";
const PRIVATE_BUCKET =
"identity-verifications";
const BUSINESS_MEDIA_BUCKET =
"business-media";
const supabaseClient =
window.supabase.createClient(
SUPABASE_URL,
SUPABASE_KEY
);
let currentUser = null;
let currentProfile = null;
let currentIsAdmin = false;
let selectedClaimBusiness = null;
let mapSequence = 0;
let searchActive = false;
let suppressNextMapRefresh = false;
let activeCategory = "all";
let adminCurrentView = "pending";
let adminClaims = [];
let adminNewRequests = [];
let currentReviewRequest = null;
let currentManagedBusiness = null;
let currentManagedProfile = null;
let currentManagedPhotos = [];
let currentGalleryUploadFeedback = [];
let currentManagedSubscription = null;
let cachedBusinessPlans = null;
let mapPopupOpen = false;
let businessTaxonomyCache = null;
let reunionGeographyCache = null;
const locationFilterLabels = new Map([["", "Toute La Réunion"]]);
const localityParentCommune = new Map();
let newBusinessLocationMap = null;
let newBusinessLocationMarker = null;
let editorLocationMap = null;
let editorLocationMarker = null;
const PRO_INTENT_KEY =
"zotadress_pending_pro_intent";
const INDIVIDUAL_ZOOM =
15;
const SEARCH_RESULT_LIMIT =
1200;
const SIDEBAR_RESULT_LIMIT =
180;
const SEARCH_CACHE_TTL =
5 * 60 * 1000;
const searchCache =
new Map();

function buildSearchCacheKey({
text = "",
city = "",
category = "all"
}) {
return JSON.stringify({
text:
normalizeText(
text
),
city:
normalizeText(
city
),
category:
category || "all"
});
}

function getCachedSearch(
key
) {
const cached =
searchCache.get(
key
);
if (
!cached
) {
return null;
}
if (
Date.now() -
cached.createdAt >
SEARCH_CACHE_TTL
) {
searchCache.delete(
key
);
return null;
}
return cached.value;
}

function setCachedSearch(
key,
value
) {
searchCache.set(
key,
{
createdAt:
Date.now(),
value
}
);
if (
searchCache.size >
40
) {
const oldestKey =
searchCache
.keys()
.next()
.value;
if (
oldestKey
) {
searchCache.delete(
oldestKey
);
}
}
}

function escapeHtml(
value
) {
return String(
value ?? ""
)
.replaceAll(
"&",
"&amp;"
)
.replaceAll(
"<",
"&lt;"
)
.replaceAll(
">",
"&gt;"
)
.replaceAll(
'"',
"&quot;"
)
.replaceAll(
"'",
"&#039;"
);
}

function setMessage(
element,
message,
type = ""
) {
if (
!element
) {
return;
}
element.textContent =
message;
element.className =
`form-message ${type}`;
}

function debounce(
fn,
delay = 180
) {
let timer;
return (
...args
) => {
clearTimeout(
timer
);
timer =
setTimeout(
() =>
fn(
...args
),
delay
);
};
}

function randomId() {
if (
crypto?.randomUUID
) {
return crypto.randomUUID();
}
return (
`${Date.now()}-${Math.random()
.toString(36)
.slice(2)}`
);
}

function normalizeText(
value
) {
return String(
value ?? ""
)
.normalize(
"NFD"
)
.replace(
/[\u0300-\u036f]/g,
""
)
.toLowerCase()
.replace(
/[’']/g,
" "
)
.replace(
/[^a-z0-9]+/g,
" "
)
.replace(
/\s+/g,
" "
)
.trim();
}

function compactCode(
value
) {
return String(
value ?? ""
)
.toUpperCase()
.replace(
/[^0-9A-Z]/g,
""
);
}

function unique(
values
) {
return [
...new Set(
values.filter(
Boolean
)
)
];
}

function getFileExtension(
file
) {
const name =
file?.name || "";
if (
name.includes(".")
) {
return name
.split(".")
.pop()
.toLowerCase();
}
if (
file?.type ===
"image/jpeg"
) {
return "jpg";
}
if (
file?.type ===
"image/png"
) {
return "png";
}
if (
file?.type ===
"image/webp"
) {
return "webp";
}
if (
file?.type ===
"application/pdf"
) {
return "pdf";
}
return "bin";
}

function validateVerificationFile(
file,
identity = false
) {
if (
!file
) {
throw new Error(
"Fichier manquant."
);
}
if (
file.size >
5 * 1024 * 1024
) {
throw new Error(
"Le fichier dépasse 5 Mo."
);
}
const allowedImages = [
"image/jpeg",
"image/png",
"image/webp"
];
const allowed =
identity
? [
...allowedImages,
"application/pdf"
]
: allowedImages;
if (
!allowed.includes(
file.type
)
) {
throw new Error(
"Format de fichier non autorisé."
);
}
}

function tierRank(
tier
) {
return {
elite:
4,
premium:
3,
standard:
2,
free:
1
}[tier] || 1;
}

function safeIlikeTerm(
term
) {
return String(
term ?? ""
)
.replace(
/[,%()]/g,
" "
)
.replace(
/\s+/g,
" "
)
.trim();
}

const SEARCH_LIBRARY = [
{
id:
"coiffure",
category:
"wellness",
aliases: [
"coiffeur",
"coiffeuse",
"coiffure",
"salon coiffure",
"salon de coiffure",
"barbier",
"barber",
"barber shop",
"hair",
"hairdresser",
"tresse",
"tresses",
"tresseur",
"tresseuse",
"tressage",
"coiffure homme",
"coiffure femme",
"coiffure mixte",
"coupe cheveux",
"cheveux",
"coloration cheveux",
"brushing"
],
terms: [
"coiffure",
"salon de coiffure",
"coiffure mixte",
"coiffure homme",
"coiffure femme",
"barbier",
"soins capillaires",
"tressage"
],
codes: [
"9602A"
]
},
{
id:
"beaute",
category:
"wellness",
aliases: [
"beaute",
"beauté",
"esthetique",
"esthétique",
"estheticien",
"esthéticien",
"estheticienne",
"esthéticienne",
"institut",
"institut de beaute",
"institut de beauté",
"ongles",
"onglerie",
"prothesiste ongulaire",
"prothésiste ongulaire",
"nail",
"nails",
"manucure",
"pedicure",
"pédicure",
"maquillage",
"make up",
"makeup",
"cils",
"sourcils",
"extension cils",
"epilation",
"épilation",
"soin visage",
"soins visage",
"soin corps",
"soins corps",
"spa"
],
terms: [
"soins de beauté",
"institut de beauté",
"esthétique",
"manucure",
"prothésiste ongulaire",
"onglerie",
"maquillage",
"épilation",
"soins du corps"
],
codes: [
"9602B",
"9604Z"
]
},
{
id:
"massage",
category:
"wellness",
aliases: [
"massage",
"massages",
"masseur",
"masseuse",
"relaxation",
"bien etre",
"bien-être",
"bienêtre",
"reflexologie",
"réflexologie",
"shiatsu",
"sophrologie",
"sophrologue",
"massage relaxant",
"massage bien etre",
"massage bien-être"
],
terms: [
"massage",
"entretien corporel",
"relaxation",
"réflexologie",
"shiatsu",
"sophrologie",
"bien-être"
],
codes: [
"9604Z",
"8690F"
]
},
{
id:
"fitness",
category:
"wellness",
aliases: [
"sport",
"fitness",
"gym",
"salle sport",
"salle de sport",
"musculation",
"crossfit",
"cross fit",
"coach sportif",
"coaching sportif",
"personal trainer",
"yoga",
"pilates",
"danse",
"zumba"
],
terms: [
"activités de centres de culture physique",
"centre de fitness",
"salle de sport",
"coaching sportif",
"enseignement de disciplines sportives",
"yoga",
"pilates",
"danse"
],
codes: [
"9313Z",
"8551Z",
"8552Z"
]
},
{
id:
"restaurant",
category:
"food",
aliases: [
"restaurant",
"restaurants",
"resto",
"restauration",
"manger",
"repas",
"dejeuner",
"déjeuner",
"diner",
"dîner",
"brasserie",
"bistrot",
"bistro",
"snack",
"fast food",
"fast-food",
"food truck",
"foodtruck",
"roulotte",
"cantine",
"table",
"restaurant traditionnel"
],
terms: [
"restauration traditionnelle",
"restauration de type rapide",
"restaurant",
"restauration",
"service de repas",
"traiteur"
],
codes: [
"5610A",
"5610C",
"5621Z",
"5629A",
"5629B"
]
},
{
id:
"bar",
category:
"food",
aliases: [
"bar",
"bars",
"pub",
"cafe",
"café",
"coffee",
"coffee shop",
"boissons",
"cocktail",
"cocktails",
"bar vin",
"bar a vin",
"bar à vin",
"discotheque",
"discothèque",
"boite nuit",
"boîte de nuit",
"night club",
"nightclub"
],
terms: [
"débits de boissons",
"bar",
"café",
"pub",
"discothèque",
"boîte de nuit"
],
codes: [
"5630Z",
"9329Z"
]
},
{
id:
"pizza",
category:
"food",
aliases: [
"pizza",
"pizzas",
"pizzeria",
"pizzéria",
"pizzaiolo",
"pizzaiole"
],
terms: [
"pizzeria",
"pizza",
"restauration de type rapide"
],
codes: [
"5610C"
]
},
{
id:
"boulangerie",
category:
"commerce",
aliases: [
"boulangerie",
"boulanger",
"boulangere",
"boulangère",
"pain",
"baguette",
"viennoiserie",
"viennoiseries",
"croissant",
"croissants",
"sandwicherie"
],
terms: [
"boulangerie",
"boulangerie et boulangerie-pâtisserie",
"fabrication de pain"
],
codes: [
"1071C",
"1071D"
]
},
{
id:
"patisserie",
category:
"commerce",
aliases: [
"patisserie",
"pâtisserie",
"patissier",
"pâtissier",
"patissiere",
"pâtissière",
"gateau",
"gâteau",
"gateaux",
"gâteaux",
"chocolatier",
"chocolaterie",
"confiserie",
"confiseur"
],
terms: [
"pâtisserie",
"fabrication de pâtisserie fraîche",
"chocolaterie",
"confiserie"
],
codes: [
"1071D",
"1072Z",
"1082Z"
]
},
{
id:
"boucherie",
category:
"commerce",
aliases: [
"boucherie",
"boucher",
"bouchere",
"bouchère",
"charcuterie",
"charcutier",
"viande",
"viandes"
],
terms: [
"commerce de détail de viandes",
"boucherie",
"charcuterie"
],
codes: [
"4722Z"
]
},
{
id:
"poissonnerie",
category:
"commerce",
aliases: [
"poissonnerie",
"poissonnier",
"poisson",
"poissons",
"fruits mer",
"fruits de mer"
],
terms: [
"commerce de détail de poissons",
"poissonnerie",
"crustacés et mollusques"
],
codes: [
"4723Z"
]
},
{
id:
"epicerie",
category:
"commerce",
aliases: [
"epicerie",
"épicerie",
"superette",
"supérette",
"supermarche",
"supermarché",
"alimentation",
"alimentaire",
"magasin alimentaire",
"bio",
"produits bio",
"alimentation generale",
"alimentation générale"
],
terms: [
"commerce d'alimentation générale",
"supérettes",
"supermarchés",
"commerce de détail alimentaire",
"épicerie"
],
codes: [
"4711B",
"4711C",
"4711D",
"4729Z"
]
},
{
id:
"caviste",
category:
"commerce",
aliases: [
"caviste",
"vin",
"vins",
"spiritueux",
"cave",
"cave vin"
],
terms: [
"commerce de détail de boissons",
"caviste"
],
codes: [
"4725Z"
]
},
{
id:
"photographe",
category:
"services",
aliases: [
"photographe",
"photographes",
"photographie",
"photo",
"photos",
"studio photo",
"studio photographie",
"shooting",
"shooting photo",
"portrait",
"portraitiste",
"photo mariage",
"photographe mariage",
"photo automobile",
"photographe automobile",
"photo auto",
"photo moto",
"photo evenement",
"photo événement",
"photographie evenementielle",
"photographie événementielle"
],
terms: [
"activités photographiques",
"photographie",
"studio photographique",
"prise de vues photographiques",
"photographe"
],
codes: [
"7420Z"
]
},
{
id:
"video",
category:
"services",
aliases: [
"video",
"vidéo",
"videos",
"vidéos",
"videaste",
"vidéaste",
"film",
"films",
"production video",
"production vidéo",
"audiovisuel",
"cinema",
"cinéma",
"motion design",
"montage video",
"montage vidéo"
],
terms: [
"production de films institutionnels et publicitaires",
"production audiovisuelle",
"post-production de films",
"vidéaste",
"audiovisuel"
],
codes: [
"5911B",
"5912Z",
"5911C"
]
},
{
id:
"drone",
category:
"services",
aliases: [
"drone",
"drones",
"pilote drone",
"telepilote",
"télépilote",
"fpv",
"drone fpv",
"pilote fpv",
"prise vue aerienne",
"prise de vue aerienne",
"prise de vue aérienne",
"image aerienne",
"image aérienne"
],
terms: [
"prise de vue aérienne",
"photographie aérienne",
"drone",
"télépilote",
"activités photographiques"
],
codes: [
"7420Z"
]
},
{
id:
"graphiste",
category:
"services",
aliases: [
"graphiste",
"graphisme",
"design graphique",
"designer graphique",
"designer",
"logo",
"logos",
"identite visuelle",
"identité visuelle",
"communication visuelle",
"branding"
],
terms: [
"activités spécialisées de design",
"design graphique",
"graphisme",
"communication visuelle"
],
codes: [
"7410Z"
]
},
{
id:
"web",
category:
"services",
aliases: [
"site internet",
"site web",
"web",
"webdesign",
"web design",
"web designer",
"developpeur web",
"développeur web",
"developpement web",
"développement web",
"creation site",
"création site",
"creation site internet",
"création site internet",
"agence web",
"seo",
"referencement",
"référencement",
"referencement google",
"référencement google"
],
terms: [
"programmation informatique",
"conseil en systèmes et logiciels informatiques",
"portails internet",
"création de sites internet",
"agence web"
],
codes: [
"6201Z",
"6202A",
"6312Z"
]
},
{
id:
"informatique",
category:
"services",
aliases: [
"informatique",
"ordinateur",
"ordinateurs",
"pc",
"reparation ordinateur",
"réparation ordinateur",
"depannage informatique",
"dépannage informatique",
"maintenance informatique",
"it",
"cybersecurite",
"cybersécurité",
"logiciel",
"logiciels"
],
terms: [
"réparation d'ordinateurs",
"conseil informatique",
"programmation informatique",
"maintenance informatique",
"systèmes informatiques"
],
codes: [
"9511Z",
"6202A",
"6201Z",
"6209Z"
]
},
{
id:
"marketing",
category:
"services",
aliases: [
"marketing",
"communication",
"agence communication",
"agence de communication",
"publicite",
"publicité",
"social media",
"community manager",
"community management",
"reseaux sociaux",
"réseaux sociaux",
"instagram",
"facebook ads",
"google ads"
],
terms: [
"agences de publicité",
"conseil en relations publiques et communication",
"communication",
"marketing"
],
codes: [
"7311Z",
"7021Z"
]
},
{
id:
"imprimerie",
category:
"services",
aliases: [
"imprimerie",
"impression",
"imprimeur",
"flyer",
"flyers",
"carte visite",
"carte de visite",
"enseigne",
"enseignes",
"signaletique",
"signalétique",
"serigraphie",
"sérigraphie",
"sticker",
"stickers"
],
terms: [
"imprimerie",
"autre imprimerie",
"pré-presse",
"signalétique",
"sérigraphie"
],
codes: [
"1812Z",
"1813Z"
]
},
{
id:
"garage",
category:
"services",
aliases: [
"garage",
"garagiste",
"mecanicien",
"mécanicien",
"mecanique",
"mécanique",
"reparation voiture",
"réparation voiture",
"reparation auto",
"réparation auto",
"entretien auto",
"entretien voiture",
"automobile",
"auto",
"vidange",
"revision voiture",
"révision voiture"
],
terms: [
"entretien et réparation de véhicules automobiles légers",
"entretien automobile",
"réparation automobile",
"garage automobile",
"mécanique automobile"
],
codes: [
"4520A",
"4520B"
]
},
{
id:
"carrosserie",
category:
"services",
aliases: [
"carrosserie",
"carrossier",
"peinture auto",
"peinture automobile",
"debosselage",
"débosselage",
"reparation carrosserie",
"réparation carrosserie"
],
terms: [
"entretien et réparation d'autres véhicules automobiles",
"carrosserie",
"peinture automobile"
],
codes: [
"4520B"
]
},
{
id:
"pneus",
category:
"services",
aliases: [
"pneu",
"pneus",
"pneumatique",
"pneumatiques",
"centre auto",
"montage pneu",
"montage pneus"
],
terms: [
"commerce de détail d'équipements automobiles",
"pneumatiques",
"entretien automobile"
],
codes: [
"4532Z",
"4520A"
]
},
{
id:
"controle_technique",
category:
"services",
aliases: [
"controle technique",
"contrôle technique",
"ct auto",
"ct moto",
"controle technique voiture",
"contrôle technique voiture"
],
terms: [
"contrôle technique automobile",
"contrôle technique"
],
codes: [
"7120A"
]
},
{
id:
"moto",
category:
"commerce",
aliases: [
"moto",
"motos",
"scooter",
"scooters",
"motocycle",
"motocycles",
"deux roues",
"2 roues",
"quad",
"quads",
"garage moto",
"concession moto"
],
terms: [
"commerce et réparation de motocycles",
"motocycles",
"motos",
"scooters"
],
codes: [
"4540Z"
]
},
{
id:
"location_voiture",
category:
"tourism",
aliases: [
"location voiture",
"location voitures",
"location auto",
"rent a car",
"voiture location",
"location vehicule",
"location véhicule",
"location vehicules",
"location véhicules"
],
terms: [
"location de courte durée de voitures et de véhicules automobiles légers",
"location automobile"
],
codes: [
"7711A",
"7711B"
]
},
{
id:
"taxi",
category:
"services",
aliases: [
"taxi",
"taxis",
"vtc",
"chauffeur",
"chauffeur prive",
"chauffeur privé",
"transport personne",
"transport de personnes"
],
terms: [
"transports de voyageurs par taxis",
"taxi",
"VTC",
"transport de voyageurs"
],
codes: [
"4932Z"
]
},
{
id:
"transport",
category:
"services",
aliases: [
"transport",
"transporteur",
"livraison",
"livreur",
"messagerie",
"fret",
"deménagement",
"déménagement",
"demenageur",
"déménageur",
"transport marchandise",
"transport marchandises"
],
terms: [
"transports routiers de fret",
"transport routier",
"messagerie",
"déménagement",
"livraison"
],
codes: [
"4941A",
"4941B",
"4941C",
"4942Z",
"5320Z"
]
},
{
id:
"plombier",
category:
"services",
aliases: [
"plombier",
"plomberie",
"fuite eau",
"fuite",
"chauffe eau",
"chauffe-eau",
"sanitaire",
"sanitaires",
"installation sanitaire"
],
terms: [
"travaux d'installation d'eau et de gaz",
"plomberie",
"installations sanitaires"
],
codes: [
"4322A"
]
},
{
id:
"electricien",
category:
"services",
aliases: [
"electricien",
"électricien",
"electricienne",
"électricienne",
"electricite",
"électricité",
"installation electrique",
"installation électrique",
"depannage electrique",
"dépannage électrique"
],
terms: [
"travaux d'installation électrique",
"électricité",
"installation électrique"
],
codes: [
"4321A"
]
},
{
id:
"climatisation",
category:
"services",
aliases: [
"clim",
"climatisation",
"climatiseur",
"climatiseurs",
"froid",
"frigoriste",
"ventilation",
"installation clim",
"reparation clim",
"réparation clim"
],
terms: [
"travaux d'installation d'équipements thermiques et de climatisation",
"climatisation",
"frigoriste"
],
codes: [
"4322B"
]
},
{
id:
"macon",
category:
"services",
aliases: [
"macon",
"maçon",
"maconnerie",
"maçonnerie",
"gros oeuvre",
"gros œuvre",
"construction",
"constructeur",
"batiment",
"bâtiment"
],
terms: [
"travaux de maçonnerie générale et gros œuvre de bâtiment",
"maçonnerie",
"construction de bâtiments"
],
codes: [
"4399C",
"4120A",
"4120B"
]
},
{
id:
"peintre",
category:
"services",
aliases: [
"peintre",
"peinture",
"peinture batiment",
"peinture bâtiment",
"peinture maison",
"peintre batiment",
"peintre bâtiment"
],
terms: [
"travaux de peinture et vitrerie",
"peinture bâtiment"
],
codes: [
"4334Z"
]
},
{
id:
"menuisier",
category:
"services",
aliases: [
"menuisier",
"menuiserie",
"bois",
"alu",
"aluminium",
"fenetre",
"fenêtre",
"fenetres",
"fenêtres",
"porte",
"portes",
"volet",
"volets"
],
terms: [
"travaux de menuiserie bois et PVC",
"travaux de menuiserie métallique et serrurerie",
"menuiserie"
],
codes: [
"4332A",
"4332B"
]
},
{
id:
"serrurier",
category:
"services",
aliases: [
"serrurier",
"serrurerie",
"cle",
"clé",
"cles",
"clés",
"porte blindee",
"porte blindée",
"ouverture porte"
],
terms: [
"travaux de menuiserie métallique et serrurerie",
"serrurerie"
],
codes: [
"4332B"
]
},
{
id:
"charpentier",
category:
"services",
aliases: [
"charpentier",
"charpente",
"couverture",
"couvreur",
"toiture",
"toit"
],
terms: [
"travaux de charpente",
"travaux de couverture",
"charpente",
"couverture"
],
codes: [
"4391A",
"4391B"
]
},
{
id:
"carreleur",
category:
"services",
aliases: [
"carreleur",
"carrelage",
"sol",
"sols",
"revetement sol",
"revêtement sol",
"revêtement mural"
],
terms: [
"travaux de revêtement des sols et des murs",
"carrelage"
],
codes: [
"4333Z"
]
},
{
id:
"terrassement",
category:
"services",
aliases: [
"terrassement",
"terrassier",
"pelleteuse",
"excavation",
"travaux terrain"
],
terms: [
"travaux de terrassement courants et travaux préparatoires",
"terrassement"
],
codes: [
"4312A",
"4312B"
]
},
{
id:
"architecte",
category:
"services",
aliases: [
"architecte",
"architecture",
"maitre oeuvre",
"maître oeuvre",
"maitre d oeuvre",
"maître d oeuvre",
"bureau etude",
"bureau d'étude",
"bureau d etude",
"ingenieur batiment",
"ingénieur bâtiment"
],
terms: [
"activités d'architecture",
"ingénierie études techniques",
"maîtrise d'œuvre"
],
codes: [
"7111Z",
"7112B"
]
},
{
id:
"paysagiste",
category:
"services",
aliases: [
"paysagiste",
"jardinier",
"jardinage",
"espace vert",
"espaces verts",
"elagage",
"élagage",
"elaguer",
"élaguer",
"entretien jardin"
],
terms: [
"services d'aménagement paysager",
"paysagiste",
"jardinage",
"élagage"
],
codes: [
"8130Z"
]
},
{
id:
"nettoyage",
category:
"services",
aliases: [
"nettoyage",
"menage",
"ménage",
"societe nettoyage",
"société nettoyage",
"societe de nettoyage",
"société de nettoyage",
"entretien locaux",
"nettoyage maison",
"nettoyage bureaux"
],
terms: [
"nettoyage courant des bâtiments",
"autres activités de nettoyage",
"services de nettoyage"
],
codes: [
"8121Z",
"8122Z",
"8129A",
"8129B"
]
},
{
id:
"securite",
category:
"services",
aliases: [
"securite",
"sécurité",
"gardiennage",
"vigile",
"agent securite",
"agent sécurité",
"agent de securite",
"agent de sécurité",
"surveillance"
],
terms: [
"activités de sécurité privée",
"gardiennage",
"sécurité privée"
],
codes: [
"8010Z"
]
},
{
id:
"immobilier",
category:
"services",
aliases: [
"immobilier",
"agence immobiliere",
"agence immobilière",
"agent immobilier",
"location maison",
"location appartement",
"vente maison",
"vente appartement",
"gestion locative",
"syndic"
],
terms: [
"agences immobilières",
"administration d'immeubles",
"gestion immobilière",
"transactions immobilières"
],
codes: [
"6831Z",
"6832A"
]
},
{
id:
"diagnostic_immo",
category:
"services",
aliases: [
"diagnostic immobilier",
"diagnostiqueur",
"dpe",
"amiante",
"termites",
"diagnostic maison"
],
terms: [
"analyses essais inspections techniques",
"diagnostic immobilier"
],
codes: [
"7120B"
]
},
{
id:
"assurance",
category:
"services",
aliases: [
"assurance",
"assurances",
"assureur",
"courtier assurance",
"courtier en assurance",
"mutuelle",
"assurance auto",
"assurance habitation"
],
terms: [
"agents et courtiers d'assurances",
"assurance",
"courtier en assurances"
],
codes: [
"6622Z"
]
},
{
id:
"banque",
category:
"services",
aliases: [
"banque",
"banques",
"banquier",
"credit",
"crédit",
"financement",
"courtier credit",
"courtier crédit",
"pret",
"prêt"
],
terms: [
"autres intermédiations monétaires",
"intermédiation financière",
"courtage de valeurs"
],
codes: [
"6419Z",
"6492Z",
"6619B"
]
},
{
id:
"comptable",
category:
"services",
aliases: [
"comptable",
"expert comptable",
"expert-comptable",
"comptabilite",
"comptabilité",
"cabinet comptable",
"expertise comptable"
],
terms: [
"activités comptables",
"expertise comptable",
"cabinet comptable"
],
codes: [
"6920Z"
]
},
{
id:
"avocat",
category:
"services",
aliases: [
"avocat",
"avocats",
"cabinet avocat",
"cabinet d avocat",
"juriste",
"droit",
"conseil juridique"
],
terms: [
"activités juridiques",
"avocat",
"conseil juridique"
],
codes: [
"6910Z"
]
},
{
id:
"notaire",
category:
"services",
aliases: [
"notaire",
"notaires",
"office notarial",
"etude notariale",
"étude notariale"
],
terms: [
"activités juridiques",
"notaire",
"office notarial"
],
codes: [
"6910Z"
]
},
{
id:
"huissier",
category:
"services",
aliases: [
"huissier",
"huissiers",
"commissaire justice",
"commissaire de justice"
],
terms: [
"activités juridiques",
"commissaire de justice",
"huissier"
],
codes: [
"6910Z"
]
},
{
id:
"medecin",
category:
"wellness",
aliases: [
"medecin",
"médecin",
"docteur",
"generaliste",
"généraliste",
"cabinet medical",
"cabinet médical",
"medecin generaliste",
"médecin généraliste",
"medecin specialiste",
"médecin spécialiste"
],
terms: [
"activité des médecins généralistes",
"activité des médecins spécialistes",
"médecin"
],
codes: [
"8621Z",
"8622A",
"8622B",
"8622C"
]
},
{
id:
"dentiste",
category:
"wellness",
aliases: [
"dentiste",
"dentistes",
"dentaire",
"chirurgien dentiste",
"chirurgien-dentiste",
"orthodontiste",
"orthodontie",
"cabinet dentaire"
],
terms: [
"pratique dentaire",
"dentiste",
"orthodontie"
],
codes: [
"8623Z"
]
},
{
id:
"kine",
category:
"wellness",
aliases: [
"kine",
"kiné",
"kinesitherapeute",
"kinésithérapeute",
"kinesitherapie",
"kinésithérapie",
"masseur kine",
"masseur kiné"
],
terms: [
"activité des professionnels de la rééducation",
"masseur-kinésithérapeute",
"kinésithérapie"
],
codes: [
"8690E"
]
},
{
id:
"infirmier",
category:
"wellness",
aliases: [
"infirmier",
"infirmiere",
"infirmière",
"cabinet infirmier",
"cabinet infirmiere",
"cabinet infirmière",
"soins infirmiers"
],
terms: [
"activité des infirmiers et des sages-femmes",
"infirmier"
],
codes: [
"8690D"
]
},
{
id:
"pharmacie",
category:
"wellness",
aliases: [
"pharmacie",
"pharmacies",
"pharmacien",
"pharmacienne",
"medicament",
"médicament",
"medicaments",
"médicaments"
],
terms: [
"commerce de détail de produits pharmaceutiques",
"pharmacie"
],
codes: [
"4773Z"
]
},
{
id:
"opticien",
category:
"wellness",
aliases: [
"opticien",
"opticienne",
"lunettes",
"optique",
"lentilles"
],
terms: [
"commerces de détail d'optique",
"opticien"
],
codes: [
"4778A"
]
},
{
id:
"veterinaire",
category:
"wellness",
aliases: [
"veterinaire",
"vétérinaire",
"veterinaires",
"vétérinaires",
"veto",
"véto",
"clinique veterinaire",
"clinique vétérinaire",
"animaux"
],
terms: [
"activités vétérinaires",
"vétérinaire"
],
codes: [
"7500Z"
]
},
{
id:
"psychologue",
category:
"wellness",
aliases: [
"psychologue",
"psy",
"psychotherapie",
"psychothérapie",
"therapeute",
"thérapeute",
"psychologue clinicien"
],
terms: [
"psychologue",
"psychothérapie",
"activités de santé humaine non classées ailleurs"
],
codes: [
"8690F"
]
},
{
id:
"orthophoniste",
category:
"wellness",
aliases: [
"orthophoniste",
"orthophonie"
],
terms: [
"activité des professionnels de la rééducation",
"orthophoniste"
],
codes: [
"8690E"
]
},
{
id:
"osteopathe",
category:
"wellness",
aliases: [
"osteopathe",
"ostéopathe",
"osteopathie",
"ostéopathie"
],
terms: [
"ostéopathe",
"ostéopathie",
"activités de santé humaine non classées ailleurs"
],
codes: [
"8690F"
]
},
{
id:
"hotel",
category:
"tourism",
aliases: [
"hotel",
"hôtel",
"hotels",
"hôtels",
"hebergement",
"hébergement",
"resort",
"hotel restaurant",
"hôtel restaurant"
],
terms: [
"hôtels et hébergement similaire",
"hôtel",
"hébergement touristique"
],
codes: [
"5510Z"
]
},
{
id:
"gite",
category:
"tourism",
aliases: [
"gite",
"gîte",
"gites",
"gîtes",
"chambre hote",
"chambre d hote",
"chambre d'hôte",
"chambres hotes",
"chambres d hotes",
"location saisonniere",
"location saisonnière",
"meuble touristique",
"meublé touristique",
"airbnb"
],
terms: [
"hébergement touristique et autre hébergement de courte durée",
"gîte",
"chambre d'hôtes",
"meublé touristique"
],
codes: [
"5520Z"
]
},
{
id:
"camping",
category:
"tourism",
aliases: [
"camping",
"campings",
"camp",
"campement",
"caravane"
],
terms: [
"terrains de camping et parcs pour caravanes",
"camping"
],
codes: [
"5530Z"
]
},
{
id:
"agence_voyage",
category:
"tourism",
aliases: [
"agence voyage",
"agence de voyage",
"agences voyage",
"voyage",
"voyages",
"tour operator",
"tour opérateur",
"voyagiste",
"excursion",
"excursions"
],
terms: [
"activités des agences de voyage",
"activités des voyagistes",
"services de réservation"
],
codes: [
"7911Z",
"7912Z",
"7990Z"
]
},
{
id:
"guide",
category:
"tourism",
aliases: [
"guide",
"guide touristique",
"guide montagne",
"accompagnateur",
"accompagnateur montagne",
"visite guidee",
"visite guidée"
],
terms: [
"guide touristique",
"services de réservation et activités connexes",
"accompagnateur"
],
codes: [
"7990Z"
]
},
{
id:
"randonnee",
category:
"tourism",
aliases: [
"randonnee",
"randonnée",
"rando",
"trek",
"marche",
"sentier",
"sentiers",
"nature",
"montagne",
"guide randonnee",
"guide randonnée"
],
terms: [
"activités récréatives et de loisirs",
"guide de randonnée",
"activité sportive de nature"
],
codes: [
"9329Z",
"8551Z"
]
},
{
id:
"plongee",
category:
"tourism",
aliases: [
"plongee",
"plongée",
"dive",
"diving",
"bapteme plongee",
"baptême plongée",
"snorkeling",
"snorkelling",
"centre plongee",
"centre plongée"
],
terms: [
"enseignement de disciplines sportives",
"plongée sous-marine",
"activités sportives"
],
codes: [
"8551Z",
"9319Z"
]
},
{
id:
"surf",
category:
"tourism",
aliases: [
"surf",
"ecole surf",
"école surf",
"ecole de surf",
"école de surf",
"bodyboard",
"paddle",
"sup",
"stand up paddle"
],
terms: [
"enseignement de disciplines sportives",
"surf",
"activités sportives"
],
codes: [
"8551Z",
"9319Z"
]
},
{
id:
"bateau",
category:
"tourism",
aliases: [
"bateau",
"bateaux",
"sortie bateau",
"excursion bateau",
"croisiere",
"croisière",
"croisieres",
"croisières",
"peche gros",
"pêche gros",
"peche au gros",
"pêche au gros",
"location bateau"
],
terms: [
"transports maritimes de passagers",
"location de bateaux",
"activités récréatives et de loisirs"
],
codes: [
"5010Z",
"7721Z",
"9329Z"
]
},
{
id:
"parapente",
category:
"tourism",
aliases: [
"parapente",
"paragliding",
"vol parapente",
"bapteme parapente",
"baptême parapente"
],
terms: [
"activités sportives",
"parapente",
"enseignement de disciplines sportives"
],
codes: [
"9319Z",
"8551Z"
]
},
{
id:
"loisirs",
category:
"tourism",
aliases: [
"loisir",
"loisirs",
"activité",
"activite",
"parc",
"parc loisir",
"escape game",
"laser game",
"karting",
"accrobranche",
"activité enfant",
"activité famille"
],
terms: [
"autres activités récréatives et de loisirs",
"parcs d'attractions",
"activités de loisirs"
],
codes: [
"9321Z",
"9329Z"
]
},
{
id:
"fleuriste",
category:
"commerce",
aliases: [
"fleuriste",
"fleurs",
"fleur",
"bouquet",
"bouquets",
"plantes",
"plante"
],
terms: [
"commerce de détail de fleurs plantes graines",
"fleuriste"
],
codes: [
"4776Z"
]
},
{
id:
"mode",
category:
"commerce",
aliases: [
"vetement",
"vêtement",
"vetements",
"vêtements",
"mode",
"boutique mode",
"habillement",
"friperie",
"robe",
"robes",
"t shirt",
"tee shirt"
],
terms: [
"commerce de détail d'habillement",
"vêtements",
"boutique de mode"
],
codes: [
"4771Z",
"4779Z"
]
},
{
id:
"chaussures",
category:
"commerce",
aliases: [
"chaussure",
"chaussures",
"basket",
"baskets",
"sneaker",
"sneakers"
],
terms: [
"commerce de détail de la chaussure",
"chaussures"
],
codes: [
"4772A"
]
},
{
id:
"bijouterie",
category:
"commerce",
aliases: [
"bijouterie",
"bijoutier",
"bijoux",
"joaillerie",
"joaillier",
"montre",
"montres",
"horlogerie",
"horloger"
],
terms: [
"commerce de détail d'articles d'horlogerie et de bijouterie",
"bijouterie",
"joaillerie",
"horlogerie"
],
codes: [
"4777Z",
"3212Z",
"2652Z"
]
},
{
id:
"meuble",
category:
"commerce",
aliases: [
"meuble",
"meubles",
"mobilier",
"ameublement",
"decoration",
"décoration",
"deco",
"déco",
"canape",
"canapé",
"table",
"chaise"
],
terms: [
"commerce de détail de meubles",
"ameublement",
"décoration"
],
codes: [
"4759A",
"4759B"
]
},
{
id:
"electromenager",
category:
"commerce",
aliases: [
"electromenager",
"électroménager",
"frigo",
"refrigerateur",
"réfrigérateur",
"machine laver",
"machine à laver",
"aspirateur",
"four",
"lave vaisselle"
],
terms: [
"commerce de détail d'appareils électroménagers",
"électroménager"
],
codes: [
"4754Z"
]
},
{
id:
"electronique",
category:
"commerce",
aliases: [
"telephone",
"téléphone",
"smartphone",
"mobile",
"informatique magasin",
"electronique",
"électronique",
"tv",
"television",
"télévision",
"ordinateur magasin"
],
terms: [
"commerce de détail de matériels de télécommunication",
"commerce de détail d'ordinateurs",
"électronique grand public"
],
codes: [
"4742Z",
"4741Z",
"4743Z"
]
},
{
id:
"librairie",
category:
"commerce",
aliases: [
"librairie",
"livre",
"livres",
"papeterie",
"fourniture bureau",
"fournitures bureau",
"cahier",
"cahiers"
],
terms: [
"commerce de détail de livres",
"commerce de détail de journaux et papeterie",
"librairie"
],
codes: [
"4761Z",
"4762Z"
]
},
{
id:
"jouets",
category:
"commerce",
aliases: [
"jouet",
"jouets",
"jeu",
"jeux",
"magasin jouet",
"magasin jeux",
"jeux video",
"jeux vidéo"
],
terms: [
"commerce de détail de jeux et jouets",
"jeux et jouets"
],
codes: [
"4765Z"
]
},
{
id:
"sport_shop",
category:
"commerce",
aliases: [
"magasin sport",
"article sport",
"articles sport",
"sport magasin",
"velo",
"vélo",
"velos",
"vélos",
"bike",
"cycle",
"cycles"
],
terms: [
"commerce de détail d'articles de sport",
"commerce de détail de cycles",
"articles de sport"
],
codes: [
"4764Z"
]
},
{
id:
"artisan",
category:
"commerce",
aliases: [
"artisan",
"artisans",
"artisanat",
"createur",
"créateur",
"creatrice",
"créatrice",
"fait main",
"handmade",
"local",
"produit local",
"produits locaux"
],
terms: [
"artisanat",
"fabrication artisanale",
"création artisanale"
],
codes: []
},
{
id:
"tatouage",
category:
"wellness",
aliases: [
"tatoueur",
"tatoueuse",
"tatouage",
"tattoo",
"piercing",
"pierceur",
"pierceuse"
],
terms: [
"tatouage",
"piercing",
"services personnels"
],
codes: [
"9609Z"
]
},
{
id:
"funeraire",
category:
"services",
aliases: [
"pompes funebres",
"pompes funèbres",
"funeraire",
"funéraire",
"obseques",
"obsèques"
],
terms: [
"services funéraires",
"pompes funèbres"
],
codes: [
"9603Z"
]
},
{
id:
"pressing",
category:
"services",
aliases: [
"pressing",
"laverie",
"blanchisserie",
"lavomatic",
"laverie automatique"
],
terms: [
"blanchisserie-teinturerie de détail",
"laverie",
"pressing"
],
codes: [
"9601B",
"9601A"
]
},
{
id:
"reparation_tel",
category:
"services",
aliases: [
"reparation telephone",
"réparation téléphone",
"reparation smartphone",
"réparation smartphone",
"ecran iphone",
"écran iphone",
"reparation iphone",
"réparation iphone"
],
terms: [
"réparation d'équipements de communication",
"réparation téléphone"
],
codes: [
"9512Z"
]
},
{
id:
"formation",
category:
"services",
aliases: [
"formation",
"formations",
"formateur",
"formatrice",
"centre formation",
"centre de formation",
"formation professionnelle",
"cours",
"enseignement"
],
terms: [
"formation continue d'adultes",
"enseignement",
"formation professionnelle"
],
codes: [
"8559A",
"8559B"
]
},
{
id:
"auto_ecole",
category:
"services",
aliases: [
"auto ecole",
"auto-école",
"autoecole",
"permis",
"permis voiture",
"permis moto",
"moto ecole",
"moto-école",
"ecole conduite",
"école conduite",
"ecole de conduite",
"école de conduite"
],
terms: [
"enseignement de la conduite",
"auto-école"
],
codes: [
"8553Z"
]
},
{
id:
"creche",
category:
"services",
aliases: [
"creche",
"crèche",
"micro creche",
"micro-crèche",
"garderie",
"assistante maternelle",
"assistant maternel",
"nounou",
"garde enfant",
"garde enfants"
],
terms: [
"accueil de jeunes enfants",
"crèche",
"garde d'enfants"
],
codes: [
"8891A",
"8891B"
]
},
{
id:
"aide_domicile",
category:
"services",
aliases: [
"aide domicile",
"aide à domicile",
"service personne",
"services personne",
"service à la personne",
"services à la personne",
"auxiliaire vie",
"auxiliaire de vie"
],
terms: [
"aide à domicile",
"services personnels",
"action sociale sans hébergement"
],
codes: [
"8810A"
]
},
{
id:
"evenementiel",
category:
"services",
aliases: [
"evenementiel",
"événementiel",
"evenement",
"événement",
"organisation evenement",
"organisation événement",
"mariage",
"wedding planner",
"dj",
"disc jockey",
"sonorisation",
"location sono",
"animation mariage"
],
terms: [
"organisation de foires salons professionnels et congrès",
"événementiel",
"organisation d'événements"
],
codes: [
"8230Z",
"9002Z"
]
},
{
id:
"location_materiel",
category:
"services",
aliases: [
"location materiel",
"location matériel",
"location outil",
"location outils",
"location engin",
"location engins",
"location machine",
"location machines"
],
terms: [
"location et location-bail de machines et équipements",
"location de matériel"
],
codes: [
"7732Z",
"7739Z"
]
}
];

const SEARCH_ALIAS_INDEX =
SEARCH_LIBRARY.flatMap(
concept =>
unique([
concept.id,
...(
concept.aliases ||
[]
)
])
.map(
alias => ({
alias,
aliasNorm:
normalizeText(
alias
),
concept
})
)
);

const CATEGORY_FILTERS = {
all: {
label:
"Toutes",
terms:
[],
codes:
[]
},
food: {
label:
"Restaurant / Bar",
terms: [
"restauration",
"restaurant",
"bar",
"café",
"débits de boissons",
"traiteur",
"snack",
"pizzeria"
],
codes: [
"5610A",
"5610C",
"5621Z",
"5629A",
"5629B",
"5630Z"
]
},
tourism: {
label:
"Tourisme / Nature",
terms: [
"tourisme",
"nature",
"hébergement touristique",
"hôtel",
"gîte",
"chambre d'hôtes",
"agence de voyage",
"voyagiste",
"activités récréatives",
"activités sportives",
"location de voitures",
"guide touristique"
],
codes: [
"5510Z",
"5520Z",
"5530Z",
"7911Z",
"7912Z",
"7990Z",
"7711A",
"7711B",
"9329Z",
"8551Z"
]
},
wellness: {
label:
"Bien-être",
terms: [
"bien-être",
"bien etre",
"coiffure",
"soins de beauté",
"entretien corporel",
"fitness",
"santé",
"médecin",
"dentiste",
"kinésithérapeute",
"infirmier",
"pharmacie",
"optique",
"vétérinaire",
"psychologue",
"tatouage"
],
codes: [
"9602A",
"9602B",
"9604Z",
"9313Z",
"8621Z",
"8622A",
"8622B",
"8622C",
"8623Z",
"8690D",
"8690E",
"8690F",
"4773Z",
"4778A",
"7500Z",
"9609Z"
]
},
commerce: {
label:
"Artisanat / Commerce",
terms: [
"commerce de détail",
"commerce",
"boulangerie",
"pâtisserie",
"boucherie",
"poissonnerie",
"épicerie",
"habillement",
"bijouterie",
"meubles",
"électroménager",
"artisanat"
],
codes: [
"47",
"1071C",
"1071D",
"4722Z",
"4723Z",
"4711",
"4771Z",
"4777Z",
"4759",
"4754Z"
]
},
services: {
label:
"Bâtiment / Services",
terms: [
"travaux",
"services",
"réparation",
"conseil",
"programmation informatique",
"activités photographiques",
"publicité",
"architecture",
"ingénierie",
"nettoyage",
"sécurité",
"immobilier",
"transport"
],
codes: [
"41",
"42",
"43",
"45",
"49",
"62",
"68",
"69",
"70",
"71",
"73",
"74",
"80",
"81",
"82",
"95"
]
}
};

function findConceptsForSearch(
rawSearch
) {
const normalized =
normalizeText(
rawSearch
);
if (
!normalized
) {
return [];
}
const tokens =
normalized
.split(
" "
)
.filter(
Boolean
);
const matches =
new Map();
for (
const entry
of SEARCH_ALIAS_INDEX
) {
const alias =
entry.aliasNorm;
if (
!alias
) {
continue;
}
const phraseMatch =
normalized ===
alias
||
normalized.includes(
` ${alias} `
)
||
normalized.startsWith(
`${alias} `
)
||
normalized.endsWith(
` ${alias}`
);
const tokenMatch =
tokens.some(
token =>
token.length >=
3
&&
(
alias ===
token
||
alias.startsWith(
token
)
||
token.startsWith(
alias
)
)
);
if (
phraseMatch ||
tokenMatch
) {
matches.set(
entry.concept.id,
entry.concept
);
}
}
return [
...matches.values()
];
}

function buildSearchPlan(
rawSearch,
category = "all"
) {
const direct =
safeIlikeTerm(
rawSearch
);
const concepts =
findConceptsForSearch(
rawSearch
);
const textTerms =
[];
const codes =
[];
if (
direct
) {
textTerms.push(
direct
);
}
for (
const concept
of concepts
) {
textTerms.push(
...(
concept.aliases ||
[]
)
);
textTerms.push(
...(
concept.terms ||
[]
)
);
codes.push(
...(
concept.codes ||
[]
)
);
}
if (
category !==
"all"
&&
CATEGORY_FILTERS[
category
]
) {
textTerms.push(
...CATEGORY_FILTERS[
category
].terms
);
codes.push(
...CATEGORY_FILTERS[
category
].codes
);
}
const normalizedUniqueTerms =
[];
const seen =
new Set();
for (
const term
of textTerms
) {
const cleaned =
safeIlikeTerm(
term
);
const norm =
normalizeText(
cleaned
);
if (
!cleaned ||
!norm ||
seen.has(
norm
)
) {
continue;
}
seen.add(
norm
);
normalizedUniqueTerms.push(
cleaned
);
}
return {
direct,
concepts,
textTerms:
normalizedUniqueTerms
.slice(
0,
28
),
codes:
unique(
codes.map(
compactCode
)
)
.slice(
0,
28
)
};
}

const BUSINESS_SELECT = `
id,
siret,
siren,
nom,
nom_usuel,
enseigne,
adresse,
code_postal,
ville,
commune_key,
locality_key,
latitude,
longitude,
activite,
section_activite,
classe_activite,
abonnement
`;

function buildOptimizedRpcPlan(
plan
) {
const preciseCodes =
plan.codes.filter(
code =>
compactCode(
code
).length >=
5
);
const familyCodes =
plan.codes.filter(
code =>
compactCode(
code
).length <
5
);
let rpcTerms;
if (
preciseCodes.length
) {
rpcTerms =
plan.textTerms.slice(
0,
6
);
}
else {
rpcTerms =
plan.textTerms.slice(
0,
12
);
}
return {
terms:
unique(
rpcTerms
),
codes:
unique([
...preciseCodes,
...familyCodes
])
.slice(
0,
20
)
};
}

function makeSearchCacheKey({
text = "",
city = "",
category = "all"
}) {
return [
normalizeText(
text
),
normalizeText(
city
),
category ||
"all"
].join(
"::"
);
}

function readSearchCache(
key
) {
const entry =
searchCache.get(
key
);
if (
!entry
) {
return null;
}
if (
Date.now() -
entry.createdAt >
SEARCH_CACHE_TTL
) {
searchCache.delete(
key
);
return null;
}
return entry.value;
}

function writeSearchCache(
key,
value
) {
searchCache.set(
key,
{
createdAt:
Date.now(),
value
}
);
if (
searchCache.size >
50
) {
const oldestKey =
searchCache
.keys()
.next()
.value;
searchCache.delete(
oldestKey
);
}
}

function parseLocationFilterValue(value) {
  const raw = String(value || "").trim();

  if (!raw) {
    return {
      communeKey: null,
      localityKey: null
    };
  }

  if (raw.startsWith("commune:")) {
    return {
      communeKey: raw.slice("commune:".length) || null,
      localityKey: null
    };
  }

  if (raw.startsWith("locality:")) {
    const localityKey = raw.slice("locality:".length) || null;

    return {
      communeKey: localityKey
        ? (localityParentCommune.get(localityKey) || null)
        : null,
      localityKey
    };
  }

  return {
    communeKey: null,
    localityKey: null
  };
}

function getLocationFilterLabel(value) {
  const raw = String(value || "");
  return locationFilterLabels.get(raw) || "Toute La Réunion";
}

async function loadReunionGeography() {
  if (reunionGeographyCache) {
    return reunionGeographyCache;
  }

  const [communesResult, localitiesResult] = await Promise.all([
    supabaseClient
      .from("reunion_communes")
      .select("commune_key,display_name,sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),

    supabaseClient
      .from("reunion_localities")
      .select("locality_key,commune_key,display_name,sort_order")
      .eq("is_active", true)
      .order("commune_key", { ascending: true })
      .order("sort_order", { ascending: true })
      .order("display_name", { ascending: true })
  ]);

  if (communesResult.error) {
    throw communesResult.error;
  }

  if (localitiesResult.error) {
    throw localitiesResult.error;
  }

  const communes = communesResult.data || [];
  const localities = localitiesResult.data || [];

  reunionGeographyCache = {
    communes,
    localities
  };

  locationFilterLabels.clear();
  locationFilterLabels.set("", "Toute La Réunion");
  localityParentCommune.clear();

  communes.forEach(commune => {
    locationFilterLabels.set(
      `commune:${commune.commune_key}`,
      commune.display_name
    );
  });

  localities.forEach(locality => {
    locationFilterLabels.set(
      `locality:${locality.locality_key}`,
      locality.display_name
    );

    localityParentCommune.set(
      locality.locality_key,
      locality.commune_key
    );
  });

  return reunionGeographyCache;
}

function getLocalitiesForCommune(communeKey) {
  const source = reunionGeographyCache?.localities || [];

  return source.filter(locality => locality.commune_key === communeKey);
}

function buildLocationValue(communeKey, localityKey = null) {
  if (localityKey) {
    return `locality:${localityKey}`;
  }

  if (communeKey) {
    return `commune:${communeKey}`;
  }

  return "";
}

function getGeoScopeState(scope) {
  const hidden = document.getElementById(
    scope === "desktop" ? "search-city" : "mobile-filter-city"
  );

  return parseLocationFilterValue(hidden?.value || "");
}

function setGeoHiddenValue(scope, communeKey, localityKey = null) {
  const hidden = document.getElementById(
    scope === "desktop" ? "search-city" : "mobile-filter-city"
  );

  if (hidden) {
    hidden.value = buildLocationValue(communeKey, localityKey);
  }
}

function closeAllZotaSelects(except = null) {
  document.querySelectorAll(".zota-select.open").forEach(select => {
    if (select === except) return;

    select.classList.remove("open");
    select
      .querySelector(".zota-select-trigger")
      ?.setAttribute("aria-expanded", "false");
  });
}

function renderZotaSelect(select, options, selectedValue, onSelect) {
  if (!select) return;

  const trigger = select.querySelector(".zota-select-trigger");
  const valueLabel = select.querySelector(".zota-select-value");
  const menu = select.querySelector(".zota-select-menu");

  if (!trigger || !valueLabel || !menu) return;

  const selected = options.find(option => option.value === selectedValue) || options[0];
  valueLabel.textContent = selected?.label || "Sélectionner";

  menu.innerHTML = options.map(option => `
    <button
      type="button"
      class="zota-select-option${option.value === selected?.value ? " selected" : ""}"
      role="option"
      aria-selected="${option.value === selected?.value ? "true" : "false"}"
      data-zota-value="${escapeHtml(option.value)}"
    >
      ${option.icon ? `<i class="${escapeHtml(option.icon)}"></i>` : ""}
      <span>${escapeHtml(option.label)}</span>
      ${option.value === selected?.value ? '<i class="fa-solid fa-check zota-select-check"></i>' : ""}
    </button>
  `).join("");

  trigger.onclick = event => {
    event.preventDefault();
    event.stopPropagation();

    const opening = !select.classList.contains("open");
    closeAllZotaSelects(select);
    select.classList.toggle("open", opening);
    trigger.setAttribute("aria-expanded", opening ? "true" : "false");
  };

  menu.querySelectorAll("[data-zota-value]").forEach(button => {
    button.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();

      select.classList.remove("open");
      trigger.setAttribute("aria-expanded", "false");

      onSelect(button.dataset.zotaValue || "");
    });
  });
}

function renderGeoCascade(scope) {
  if (!reunionGeographyCache) return;

  const { communes } = reunionGeographyCache;
  const state = getGeoScopeState(scope);

  const communeSelect = document.querySelector(
    `[data-geo-select="${scope}-commune"]`
  );

  const localitySelect = document.querySelector(
    `[data-geo-select="${scope}-locality"]`
  );

  const communeOptions = [
    {
      value: "",
      label: "Toute La Réunion",
      icon: "fa-solid fa-location-dot"
    },
    ...communes.map(commune => ({
      value: commune.commune_key,
      label: commune.display_name,
      icon: "fa-solid fa-city"
    }))
  ];

  renderZotaSelect(
    communeSelect,
    communeOptions,
    state.communeKey || "",
    async communeKey => {
      setGeoHiddenValue(scope, communeKey || null, null);
      renderGeoCascade(scope);

      if (scope === "desktop") {
        // On desktop, choosing a commune only prepares the filter.
        // This gives the user time to choose a more precise locality
        // before launching the search with the main "Rechercher" button.
        syncMobileFilterUI();
      }
      else {
        syncMobileFilterUI(true);
      }
    }
  );

  const localities = state.communeKey
    ? getLocalitiesForCommune(state.communeKey)
    : [];

  if (!state.communeKey || !localities.length) {
    if (localitySelect) {
      localitySelect.hidden = true;
      localitySelect.classList.remove("open");
    }

    if (state.localityKey) {
      setGeoHiddenValue(scope, state.communeKey, null);
    }

    return;
  }

  localitySelect.hidden = false;

  const commune = communes.find(item => item.commune_key === state.communeKey);

  const localityOptions = [
    {
      value: "",
      label: `Toute la commune${commune?.display_name ? ` de ${commune.display_name}` : ""}`,
      icon: "fa-solid fa-layer-group"
    },
    ...localities.map(locality => ({
      value: locality.locality_key,
      label: locality.display_name,
      icon: "fa-solid fa-location-crosshairs"
    }))
  ];

  renderZotaSelect(
    localitySelect,
    localityOptions,
    state.localityKey || "",
    async localityKey => {
      setGeoHiddenValue(scope, state.communeKey, localityKey || null);
      renderGeoCascade(scope);

      if (scope === "desktop") {
        // On desktop, choosing a commune only prepares the filter.
        // This gives the user time to choose a more precise locality
        // before launching the search with the main "Rechercher" button.
        syncMobileFilterUI();
      }
      else {
        syncMobileFilterUI(true);
      }
    }
  );
}

function syncGeoScopeFromValue(scope, value) {
  const parsed = parseLocationFilterValue(value);
  setGeoHiddenValue(scope, parsed.communeKey, parsed.localityKey);
  renderGeoCascade(scope);
}

async function initLocationFilters() {
  try {
    await loadReunionGeography();
    renderGeoCascade("desktop");
    renderGeoCascade("mobile");

    document.addEventListener("click", () => {
      closeAllZotaSelects();
    });
  }
  catch (error) {
    console.error("Impossible de charger les communes et localités :", error);
  }
}

async function executeBusinessSearch({
text = "",
city = "",
category = "all"
}) {
const plan =
buildSearchPlan(
text,
category
);
if (
!text &&
!city &&
category ===
"all"
) {
return {
rows:
[],
totalCount:
0,
plan,
truncated:
false,
fromCache:
false
};
}
const cacheKey =
makeSearchCacheKey({
text,
city,
category
});
const cached =
readSearchCache(
cacheKey
);
if (
cached
) {
return {
...cached,
fromCache:
true
};
}
const rpcPlan =
buildOptimizedRpcPlan(
plan
);
const location =
parseLocationFilterValue(
city
);
const {
data,
error
} =
await supabaseClient.rpc(
"search_businesses_geo",
{
p_text:
text.trim()
||
null,
p_commune_key:
location.communeKey,
p_locality_key:
location.localityKey,
p_terms:
rpcPlan.terms,
p_codes:
rpcPlan.codes,
p_limit:
SEARCH_RESULT_LIMIT
}
);
if (
error
) {
console.error(
"Erreur RPC search_businesses_geo :",
error
);
throw error;
}
let rows =
data ||
[];

rows = await applyPublicLocationOverridesToRows(rows);

const totalCount =
rows.length
? Number(
rows[0].total_count
) || rows.length
: 0;

const result = {
rows,
totalCount,
plan,
truncated:
totalCount > rows.length,
fromCache:
false
};
writeSearchCache(
cacheKey,
result
);
return result;
}

function businessSearchScore(
biz,
rawSearch,
plan
) {
const q =
normalizeText(
rawSearch
);
if (
!q
) {
return (
tierRank(
biz.tier
) * 5
);
}
const name =
normalizeText(
biz.name
);
const activity =
normalizeText(
biz.activityLabel
);
const category =
normalizeText(
biz.category
);
const siret =
normalizeText(
biz.siret
);
const siren =
normalizeText(
biz.siren
);
let score =
tierRank(
biz.tier
) * 4;
if (
name ===
q
) {
score +=
120;
}
else if (
name.startsWith(
q
)
) {
score +=
90;
}
else if (
name.includes(
q
)
) {
score +=
70;
}
if (
activity ===
q
) {
score +=
80;
}
else if (
activity.includes(
q
)
) {
score +=
60;
}
if (
category.includes(
q
)
) {
score +=
35;
}
if (
siret ===
q
||
siren ===
q
) {
score +=
200;
}
for (
const concept
of plan.concepts
) {
for (
const term
of concept.terms ||
[]
) {
const normalizedTerm =
normalizeText(
term
);
if (
normalizedTerm
&&
activity.includes(
normalizedTerm
)
) {
score +=
45;
}
if (
normalizedTerm
&&
name.includes(
normalizedTerm
)
) {
score +=
20;
}
}
for (
const code
of concept.codes ||
[]
) {
const bizCode =
compactCode(
biz.apeCode
);
if (
bizCode.startsWith(
compactCode(
code
)
)
) {
score +=
55;
}
}
}
return score;
}

function normalizeBusiness(
row
) {
const rawName =
String(
row.nom ||
""
).trim();
const isNonDiffuse =
!rawName
||
rawName ===
String(
row.siret ||
""
).trim()
||
/^\d{14}$/.test(
rawName
);
const tier =
[
"elite",
"premium",
"standard",
"free"
].includes(
row.abonnement
)
? row.abonnement
: "free";
return {
id:
row.id
??
row.siret,
siret:
row.siret
??
"",
siren:
row.siren
??
"",
name:
isNonDiffuse
? "Établissement non diffusé"
: (
row.enseigne
||
row.nom
||
row.nom_usuel
||
"Entreprise"
),
isNonDiffuse,
lat:
row.latitude !==
null
? Number(
row.latitude
)
: null,
lng:
row.longitude !==
null
? Number(
row.longitude
)
: null,
city:
row.ville
||
"Commune non renseignée",
communeKey:
row.commune_key
||
null,
localityKey:
row.locality_key
||
null,
category:
row.section_activite
||
"Activité non renseignée",
activityLabel:
row.classe_activite
||
row.section_activite
||
row.activite
||
"Activité non renseignée",
apeCode:
row.activite
||
"",
address:
[
row.adresse,
row.code_postal,
row.ville
]
.filter(
Boolean
)
.join(
", "
),
tier
};
}

const map =
L.map(
"map",
{
zoomSnap:
1,
zoomDelta:
1,
wheelPxPerZoomLevel:
45,
wheelDebounceTime:
20,
fadeAnimation:
true,
zoomAnimation:
true,
markerZoomAnimation:
true
}
).setView(
[
-21.115141,
55.536384
],
10
);

L.tileLayer(
"https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
{
attribution:
"&copy; OpenStreetMap &copy; CARTO",
subdomains:
"abcd",
maxZoom:
19
}
).addTo(
map
);

const serverClusterLayer =
L.layerGroup()
.addTo(
map
);

const individualMarkerLayer =
L.layerGroup()
.addTo(
map
);

const searchClusterLayer =
L.markerClusterGroup({
disableClusteringAtZoom:
16,
spiderfyOnMaxZoom:
true,
showCoverageOnHover:
false,
zoomToBoundsOnClick:
true,
maxClusterRadius:
45,
iconCreateFunction(
cluster
) {
const count =
cluster.getChildCount();
return createServerClusterIcon(
count
);
}
})
.addTo(
map
);

const mapLoadingControl =
L.control({
position:
"topright"
});

mapLoadingControl.onAdd =
function () {
const div =
L.DomUtil.create(
"div",
"map-loading-indicator"
);
div.innerHTML = `
<span
class="map-loading-spinner"
></span>
Mise à jour…
`;
return div;
};

mapLoadingControl.addTo(
map
);

function setMapLoading(
loading
) {
document
.querySelector(
".map-loading-indicator"
)
?.classList
.toggle(
"visible",
loading
);
}

const tierStyles = {
elite: {
color:
"#FF6B6B",
size:
38,
zIndex:
1000
},
premium: {
color:
"#FFD166",
size:
34,
zIndex:
800
},
standard: {
color:
"#14999E",
size:
30,
zIndex:
600
},
free: {
color:
"#94A3B8",
size:
26,
zIndex:
400
}
};

const tierLabels = {
elite:
"Elite",
premium:
"Premium",
standard:
"Standard",
free:
"Gratuit"
};

function createCustomPin(
tier = "free"
) {
const style =
tierStyles[
tier
]
||
tierStyles.free;
return L.divIcon({
className:
`custom-map-pin pin-${tier}`,
html: `
<svg
width="${style.size}"
height="${style.size}"
viewBox="0 0 24 24"
fill="none"
xmlns="http://www.w3.org/2000/svg"
>
<path
d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22C12 22 19 14.25 19 9C19 5.13 15.87 2 12 2Z"
fill="${style.color}"
stroke="#FFFFFF"
stroke-width="1.5"
/>
<circle
cx="12"
cy="9"
r="3"
fill="#FFFFFF"
/>
</svg>
`,
iconSize: [
style.size,
style.size
],
iconAnchor: [
style.size / 2,
style.size
],
popupAnchor: [
0,
-style.size + 2
]
});
}

function buildBusinessPopup(
biz
) {
const routeURL =
`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
`${biz.lat},${biz.lng}`
)}`;
return `
<div class="zot-popup">
<div class="zot-popup-header">
<div class="zot-popup-topline">
<span
class="zot-popup-pin"
style="
background:
${tierStyles[biz.tier]?.color || "#94A3B8"};
"
></span>
<span class="zot-popup-category">
${escapeHtml(
biz.category
)}
</span>
</div>
<h3 class="zot-popup-title">
${escapeHtml(
biz.name
)}
</h3>
</div>
<div class="zot-popup-body">
<div class="zot-popup-info">
<i class="fa-solid fa-briefcase"></i>
<span>
${escapeHtml(
biz.activityLabel
)}
</span>
</div>
${
biz.address
? `
<div class="zot-popup-info">
<i class="fa-solid fa-location-dot"></i>
<span>
${escapeHtml(
biz.address
)}
</span>
</div>
`
: ""
}
${
biz.siret
? `
<div class="zot-popup-siret">
SIRET :
${escapeHtml(
biz.siret
)}
</div>
`
: ""
}
<div class="zot-popup-actions">
<a href="#" class="zot-popup-profile" data-profile-business-id="${biz.id}"><i class="fa-regular fa-address-card"></i> Voir la fiche</a>
<a
href="${routeURL}"
target="_blank"
rel="noopener noreferrer"
class="zot-popup-route"
>
<i class="fa-solid fa-diamond-turn-right"></i>
Itinéraire
</a>
</div>
</div>
</div>
`;
}

function createBusinessMarker(
biz
) {
const marker =
L.marker(
[
biz.lat,
biz.lng
],
{
icon:
createCustomPin(
biz.tier
),
zIndexOffset:
tierStyles[
biz.tier
]?.zIndex
||
400
}
);
marker.bindPopup(
buildBusinessPopup(
biz
),
{
maxWidth:
320,
minWidth:
300,
autoPan:
false,
closeOnClick:
false
}
);
marker.on("popupopen", () => {
  mapPopupOpen = true;
  const el = marker.getPopup()?.getElement()?.querySelector("[data-profile-business-id]");
  el?.addEventListener("click", event => { event.preventDefault(); openBusinessProfile(biz.id); });
});
marker.on("popupclose", () => {
  mapPopupOpen = false;
});
marker.__zotBusiness =
biz;
return marker;
}

function createServerClusterIcon(
count
) {
let size =
34;
let className =
"cluster-small";
if (
count >=
10000
) {
size =
52;
className =
"cluster-large";
}
else if (
count >=
1000
) {
size =
46;
className =
"cluster-large";
}
else if (
count >=
100
) {
size =
40;
className =
"cluster-medium";
}
return L.divIcon({
className:
"zotadress-cluster",
html: `
<div
class="
cluster-bubble
${className}
"
>
${count.toLocaleString(
"fr-FR"
)}
</div>
`,
iconSize: [
size,
size
],
iconAnchor: [
size / 2,
size / 2
]
});
}

async function loadDefaultSidebar() {
const {
data,
error
} =
await supabaseClient.rpc(
"get_featured_businesses",
{
p_limit:
60
}
);
if (
error
) {
console.error(
error
);
return;
}
renderSidebarBusinesses(
(
data ||
[]
)
.map(
normalizeBusiness
),
"Entreprises à découvrir",
"Les établissements mis en avant sur Zotadress"
);
}

function renderSidebarBusinesses(
businesses,
title,
subtitle
) {
const container =
document.getElementById(
"listings-container"
);
if (
!container
) {
return;
}
const fragment =
document.createDocumentFragment();
const header =
document.createElement(
"div"
);
header.className =
"sidebar-section-header";
header.innerHTML = `
<div>
<h2>
${escapeHtml(
title
)}
</h2>
<p>
${escapeHtml(
subtitle
)}
</p>
</div>
<span class="sidebar-refresh-info">
${businesses.length}
résultats
</span>
`;
fragment.appendChild(
header
);
if (
!businesses.length
) {
const empty =
document.createElement(
"div"
);
empty.className =
"listings-message";
empty.textContent =
"Aucun établissement trouvé avec ces critères.";
fragment.appendChild(
empty
);
container.replaceChildren(
fragment
);
return;
}
businesses.forEach(
biz => {
const card =
document.createElement(
"article"
);
card.className =
"biz-card";
const tierBadge =
biz.tier ===
"free"
? ""
: `
<span
class="
tier-badge
tier-badge-${biz.tier}
"
>
<i class="fa-solid fa-star"></i>
${tierLabels[biz.tier]}
</span>
`;
card.innerHTML = `
<div class="biz-card-topline">
<div>
<h3>
${escapeHtml(
biz.name
)}
</h3>
<p class="biz-meta">
${escapeHtml(
biz.city
)}
•
${escapeHtml(
biz.category
)}
</p>
</div>
${tierBadge}
</div>
${
biz.address
? `
<p class="biz-address">
<i class="fa-solid fa-location-dot"></i>
${escapeHtml(
biz.address
)}
</p>
`
: ""
}
<p class="biz-desc">
${escapeHtml(
biz.activityLabel
)}
</p>
<div class="biz-footer">
<span class="status-open">
<i class="fa-solid fa-circle"></i>
Répertorié
</span>
<div class="biz-footer-actions">
<a href="#" class="btn-profile" data-business-profile="${biz.id}">Fiche</a>
${
!biz.isNonDiffuse
&& Number.isFinite(biz.lat)
&& Number.isFinite(biz.lng)
? `<a href="#" class="btn-details">Carte</a>`
: `<span class="location-unavailable">Position non diffusée</span>`
}
</div>
</div>
`;
card.querySelector("[data-business-profile]")?.addEventListener("click", event => {
  event.preventDefault();
  openBusinessProfile(biz.id);
});
card
.querySelector(
".btn-details"
)
?.addEventListener(
"click",
event => {
event.preventDefault();
focusBusinessAndOpenPopup(
biz
);
}
);
fragment.appendChild(
card
);
}
);
container.replaceChildren(
fragment
);
}


async function applyPublicLocationOverridesToRows(rows) {
  if (!Array.isArray(rows) || !rows.length) return rows || [];
  const ids = unique(rows.map(row => row?.id).filter(Boolean));
  if (!ids.length) return rows;
  const overrides = new Map();
  for (let i = 0; i < ids.length; i += 400) {
    const chunk = ids.slice(i, i + 400);
    const { data, error } = await supabaseClient
      .from("business_profiles")
      .select("entreprise_id,map_latitude,map_longitude,is_published")
      .in("entreprise_id", chunk);
    if (error) {
      console.warn("Impossible de charger les corrections de localisation.", error);
      continue;
    }
    (data || []).forEach(profile => {
      const lat = Number(profile.map_latitude);
      const lng = Number(profile.map_longitude);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        overrides.set(Number(profile.entreprise_id), { lat, lng });
      }
    });
  }
  return rows.map(row => {
    const override = overrides.get(Number(row.id));
    return override ? { ...row, latitude: override.lat, longitude: override.lng } : row;
  });
}

function clearAllMapLayers() {
serverClusterLayer
.clearLayers();
individualMarkerLayer
.clearLayers();
searchClusterLayer
.clearLayers();
}

function focusBusinessAndOpenPopup(
biz
) {
suppressNextMapRefresh =
true;
clearAllMapLayers();
const marker =
createBusinessMarker(
biz
);
searchClusterLayer
.addLayer(
marker
);
map.setView(
[
biz.lat,
biz.lng
],
17,
{
animate:
true
}
);
setTimeout(
() =>
marker.openPopup(),
320
);
}

async function loadServerClusters() {
if (
map.getZoom() >=
INDIVIDUAL_ZOOM
||
searchActive
) {
return;
}
const bounds =
map.getBounds();
const seq =
++mapSequence;
setMapLoading(
true
);
const {
data,
error
} =
await supabaseClient.rpc(
"get_map_clusters",
{
p_south:
bounds.getSouth(),
p_north:
bounds.getNorth(),
p_west:
bounds.getWest(),
p_east:
bounds.getEast(),
p_zoom:
Math.round(
map.getZoom()
)
}
);
if (
seq !==
mapSequence
) {
return;
}
if (
error
) {
console.error(
error
);
setMapLoading(
false
);
return;
}
const markers =
[];
(
data ||
[]
)
.forEach(
cluster => {
const marker =
L.marker(
[
Number(
cluster.latitude
),
Number(
cluster.longitude
)
],
{
icon:
createServerClusterIcon(
Number(
cluster.business_count
)
)
}
);
marker.on(
"click",
() => {
map.setView(
marker.getLatLng(),
Math.min(
map.getZoom() +
2,
INDIVIDUAL_ZOOM
),
{
animate:
true
}
);
}
);
markers.push(
marker
);
}
);
serverClusterLayer
.clearLayers();
individualMarkerLayer
.clearLayers();
searchClusterLayer
.clearLayers();
markers.forEach(
marker =>
serverClusterLayer
.addLayer(
marker
)
);
setMapLoading(
false
);
}

async function loadIndividualMapBusinesses() {
if (
searchActive
) {
return;
}
const bounds =
map.getBounds();
const seq =
++mapSequence;
setMapLoading(
true
);
const {
data,
error
} =
await supabaseClient
.from(
"entreprises"
)
.select(
BUSINESS_SELECT
)
.not(
"latitude",
"is",
null
)
.not(
"longitude",
"is",
null
)
.gte(
"latitude",
bounds.getSouth()
)
.lte(
"latitude",
bounds.getNorth()
)
.gte(
"longitude",
bounds.getWest()
)
.lte(
"longitude",
bounds.getEast()
)
.limit(
4000
);
if (
seq !==
mapSequence
) {
return;
}
if (
error
) {
console.error(
error
);
setMapLoading(
false
);
return;
}
const locatedRows = await applyPublicLocationOverridesToRows(data || []);
const businesses =
locatedRows
.map(
normalizeBusiness
)
.filter(
biz =>
!biz.isNonDiffuse
&&
Number.isFinite(
biz.lat
)
&&
Number.isFinite(
biz.lng
)
);
serverClusterLayer
.clearLayers();
individualMarkerLayer
.clearLayers();
searchClusterLayer
.clearLayers();
businesses.forEach(
biz => {
individualMarkerLayer
.addLayer(
createBusinessMarker(
biz
)
);
}
);
setMapLoading(
false
);
}

async function refreshMapData() {
if (
searchActive
) {
return;
}
if (
map.getZoom() <
INDIVIDUAL_ZOOM
) {
await loadServerClusters();
}
else {
await loadIndividualMapBusinesses();
}
}

map.on(
"moveend",
debounce(
() => {
if (
suppressNextMapRefresh
) {
suppressNextMapRefresh =
false;
return;
}
if (
searchActive
) {
return;
}
if (mapPopupOpen) {
return;
}
refreshMapData();
},
180
)
);

function animateCounter(
element,
target
) {
if (
!element
) {
return;
}
let value =
0;
const step =
Math.max(
1,
Math.ceil(
target / 45
)
);
function tick() {
value =
Math.min(
value +
step,
target
);
element.textContent =
value.toLocaleString(
"fr-FR"
);
if (
value <
target
) {
requestAnimationFrame(
tick
);
}
}
tick();
}

async function updateCounters() {

const businessElement =
document.getElementById(
"business-count"
);

const communeElement =
document.getElementById(
"commune-count"
);

const activityElement =
document.getElementById(
"category-count"
);

try {

const {
data,
error
} =
await supabaseClient.rpc(
"get_public_directory_stats"
);

if (
error
) {
throw error;
}

const stats =
Array.isArray(data)
? data[0]
: data;

animateCounter(
businessElement,
Number(
stats?.business_count
) || 0
);

animateCounter(
communeElement,
Number(
stats?.commune_count
) || 0
);

animateCounter(
activityElement,
Number(
stats?.activity_count
) || 0
);

}
catch (
error
) {

console.error(
"Impossible de charger les statistiques Zotadress :",
error
);

// Repli : au minimum, le nombre d'entreprises continue de fonctionner
// même si la fonction SQL de statistiques n'a pas encore été créée.
const {
count,
error: countError
} =
await supabaseClient
.from(
"entreprises"
)
.select(
"*",
{
count:
"exact",
head:
true
}
);

if (
!countError
) {

animateCounter(
businessElement,
count || 0
);

}

}
}

function setActiveCategory(
category
) {
activeCategory =
CATEGORY_FILTERS[
category
]
? category
: "all";
document
.querySelectorAll(
".chip[data-category]"
)
.forEach(
chip => {
const active =
chip.dataset.category ===
activeCategory;
chip.classList.toggle(
"active",
active
);
chip.setAttribute(
"aria-pressed",
active
? "true"
: "false"
);
}
);
if (
  typeof syncMobileFilterUI === "function"
  && !document.body.classList.contains("mobile-filter-open")
) {
  syncMobileFilterUI();
}
}

function getCurrentSearchState() {
return {
text:
document
.getElementById(
"search-query"
)
?.value
.trim()
||
"",
city:
document
.getElementById(
"search-city"
)
?.value
||
"",
category:
activeCategory
};
}

function renderSearchMarkers(
businesses
) {
clearAllMapLayers();
const valid =
businesses.filter(
biz =>
!biz.isNonDiffuse
&&
Number.isFinite(
biz.lat
)
&&
Number.isFinite(
biz.lng
)
);
valid.forEach(
biz => {
searchClusterLayer
.addLayer(
createBusinessMarker(
biz
)
);
}
);
if (
valid.length >
1
) {
suppressNextMapRefresh =
true;
try {
const bounds =
L.latLngBounds(
valid.map(
biz => [
biz.lat,
biz.lng
]
)
);
map.fitBounds(
bounds,
{
padding: [
40,
40
],
maxZoom:
14
}
);
}
catch (
error
) {
console.warn(
"Impossible de cadrer les résultats :",
error
);
}
}
else if (
valid.length ===
1
) {
suppressNextMapRefresh =
true;
map.setView(
[
valid[0].lat,
valid[0].lng
],
16,
{
animate:
true
}
);
}
return valid.length;
}

async function runSearch() {
const state =
getCurrentSearchState();
const feedback =
document.getElementById(
"search-feedback"
);
const feedbackTitle =
document.getElementById(
"search-feedback-title"
);
const feedbackText =
document.getElementById(
"search-feedback-text"
);
const noFilter =
!state.text
&&
!state.city
&&
state.category ===
"all";
if (
noFilter
) {
searchActive =
false;
feedback.style.display =
"none";
clearAllMapLayers();
await loadDefaultSidebar();
await refreshMapData();
return;
}
searchActive =
true;
feedback.style.display =
"block";
feedbackTitle.textContent =
"Recherche en cours…";
feedbackText.textContent =
"Zotadress analyse le nom, l'activité et les métiers associés.";
setMapLoading(
true
);
const searchStartedAt =
performance.now();
try {
const {
rows,
totalCount,
plan,
truncated,
fromCache
} =
await executeBusinessSearch(
state
);
const results =
rows
.map(
normalizeBusiness
)
.sort(
(
a,
b
) => {
const scoreDifference =
businessSearchScore(
b,
state.text,
plan
)
-
businessSearchScore(
a,
state.text,
plan
);
if (
scoreDifference !==
0
) {
return scoreDifference;
}
return (
tierRank(
b.tier
)
-
tierRank(
a.tier
)
);
}
);
const sidebarResults =
results.slice(
0,
SIDEBAR_RESULT_LIMIT
);
const categoryLabel =
state.category !==
"all"
? CATEGORY_FILTERS[
state.category
]?.label
: "";
const readableFilters =
[
state.text
? `“${state.text}”`
: "",
state.city
? getLocationFilterLabel(state.city)
: "",
categoryLabel
]
.filter(
Boolean
);
renderSidebarBusinesses(
sidebarResults,
"Résultats de recherche",
`${totalCount.toLocaleString("fr-FR")} établissement(s) trouvé(s)`
);
const mappedCount =
renderSearchMarkers(
results
);
feedbackTitle.textContent =
`${totalCount.toLocaleString("fr-FR")} résultat(s) trouvé(s)`;
const detectedConcepts =
plan.concepts
.slice(
0,
4
)
.map(
concept =>
concept.id.replaceAll(
"_",
" "
)
);
const details =
[];
if (
readableFilters.length
) {
details.push(
readableFilters.join(
" • "
)
);
}
if (
detectedConcepts.length
&&
state.text
) {
details.push(
`Métiers compris : ${detectedConcepts.join(", ")}`
);
}
if (
mappedCount !==
results.length
) {
details.push(
`${mappedCount.toLocaleString("fr-FR")} résultat(s) positionné(s) sur la carte`
);
}
const elapsed =
performance.now() -
searchStartedAt;
if (
fromCache
) {
details.push(
"Résultats instantanés depuis le cache"
);
}
else {
details.push(
`Recherche chargée en ${Math.round(elapsed)} ms`
);
}
feedbackText.textContent =
details.join(
" — "
)
||
"Recherche terminée.";
document
.querySelector(
".main-layout"
)
?.scrollIntoView({
behavior:
"smooth",
block:
"start"
});
}
catch (
error
) {
console.error(
error
);
feedbackTitle.textContent =
"Erreur pendant la recherche";
feedbackText.textContent =
"Impossible de charger les résultats. Réessayez dans quelques secondes.";
}
finally {
setMapLoading(
false
);
}
}

async function clearSearch() {
document.getElementById(
"search-query"
).value =
"";
document.getElementById(
"search-city"
).value =
"";
setActiveCategory(
"all"
);
document.getElementById(
"search-feedback"
).style.display =
"none";
searchActive =
false;
clearAllMapLayers();
await loadDefaultSidebar();
await refreshMapData();
}

document
.getElementById(
"clear-search-button"
)
?.addEventListener(
"click",
clearSearch
);

document
.querySelectorAll(
".chip[data-category]"
)
.forEach(
chip => {
chip.addEventListener(
"click",
async () => {
setActiveCategory(
chip.dataset.category
);
await runSearch();
}
);
}
);

async function refreshAuthState() {
const {
data: {
session
}
} =
await supabaseClient.auth.getSession();
currentUser =
session?.user
||
null;
if (
currentUser
) {
await loadProfile();
await detectAdmin();
}
else {
currentProfile =
null;
currentIsAdmin =
false;
}
await updateAccountUI();
}

async function loadProfile() {
if (
!currentUser
) {
return;
}
const {
data,
error
} =
await supabaseClient
.from(
"profiles"
)
.select(
"*"
)
.eq(
"id",
currentUser.id
)
.maybeSingle();
if (
!error
) {
currentProfile =
data;
}
}

async function detectAdmin() {
if (
!currentUser
) {
currentIsAdmin =
false;
return;
}
const {
data,
error
} =
await supabaseClient.rpc(
"is_admin"
);
currentIsAdmin =
!error
&&
data ===
true;
}

function hasPendingProIntent() {
return (
sessionStorage.getItem(
PRO_INTENT_KEY
)
===
"1"
);
}

function setPendingProIntent(
value
) {
if (
value
) {
sessionStorage.setItem(
PRO_INTENT_KEY,
"1"
);
}
else {
sessionStorage.removeItem(
PRO_INTENT_KEY
);
}
updateAuthIntentUI();
}

function updateAuthIntentUI() {
const banner =
document.getElementById(
"auth-intent-banner"
);
if (
banner
) {
banner.style.display =
hasPendingProIntent()
? "flex"
: "none";
}
}

function selectRegisterAccountType(
type
) {
const radio =
document.querySelector(
`input[name="register-account-type"][value="${type}"]`
);
if (
radio
) {
radio.checked =
true;
}
document
.querySelectorAll(
"[data-account-type-card]"
)
.forEach(
card => {
card.classList.toggle(
"selected",
card.dataset.accountTypeCard ===
type
);
}
);
}

function openRegisterTab() {
document
.querySelectorAll(
".tab-btn"
)
.forEach(
button => {
button.classList.toggle(
"active",
button.dataset.tab ===
"tab-register"
);
}
);
document
.querySelectorAll(
".tab-content"
)
.forEach(
content => {
content.style.display =
content.id ===
"tab-register"
? "block"
: "none";
}
);
}

function openProModalAfterAuthentication() {
if (
!currentUser
||
!hasPendingProIntent()
) {
return;
}
setPendingProIntent(
false
);
clientModal
?.classList
.remove(
"active"
);
resetProModal();
setTimeout(
() => {
proModal
?.classList
.add(
"active"
);
},
120
);
}

async function ensureProLoggedIn() {
if (
currentUser
) {
return true;
}
setPendingProIntent(
true
);
proModal
?.classList
.remove(
"active"
);
clientModal
?.classList
.add(
"active"
);
selectRegisterAccountType(
"pro"
);
setMessage(
document.getElementById(
"login-message"
),
"Connectez-vous pour continuer. La revendication s'ouvrira automatiquement juste après.",
""
);
return false;
}

async function updateAccountUI() {
const authView =
document.getElementById(
"account-auth-view"
);
const connectedView =
document.getElementById(
"account-connected-view"
);
const navLabel =
document.getElementById(
"account-nav-label"
);
const navStatus =
document.getElementById(
"account-nav-status"
);
if (
currentUser
) {
authView.style.display =
"none";
connectedView.style.display =
"block";
const displayName =
currentProfile?.full_name
||
currentUser.user_metadata?.full_name
||
currentUser.email
||
"Mon espace";
navLabel.textContent =
displayName;
navStatus
?.classList
.add(
"connected"
);
document.getElementById(
"account-user-name"
).textContent =
displayName;
document.getElementById(
"account-user-email"
).textContent =
currentUser.email ||
"";
document.getElementById(
"btn-open-admin-from-account"
).style.display =
currentIsAdmin
? "block"
: "none";
await loadMyAccountData();
if (
hasPendingProIntent()
) {
openProModalAfterAuthentication();
}
}
else {
authView.style.display =
"block";
connectedView.style.display =
"none";
navLabel.textContent =
"Mon compte";
navStatus
?.classList
.remove(
"connected"
);
}
updateAuthIntentUI();
}

document
.getElementById(
"form-register"
)
?.addEventListener(
"submit",
async event => {
event.preventDefault();
const message =
document.getElementById(
"register-message"
);
setMessage(
message,
""
);
const fullName =
document.getElementById(
"register-name"
).value.trim();
const email =
document.getElementById(
"register-email"
).value.trim();
const phone =
document.getElementById(
"register-phone"
).value.trim();
const password =
document.getElementById(
"register-password"
).value;
const selectedType =
document.querySelector(
'input[name="register-account-type"]:checked'
)?.value
||
"client";
const accountType =
hasPendingProIntent()
? "pro"
: selectedType;
const {
data,
error
} =
await supabaseClient.auth.signUp({
email,
password,
options: {
data: {
full_name:
fullName,
phone,
account_type:
accountType
}
}
});
if (
error
) {
setMessage(
message,
error.message,
"error"
);
return;
}
if (
data.session
) {
await refreshAuthState();
setMessage(
message,
"Compte créé avec succès.",
"success"
);
openProModalAfterAuthentication();
}
else {
setMessage(
message,
hasPendingProIntent()
? "Compte créé. Connectez-vous ensuite : Zotadress reprendra automatiquement votre revendication."
: "Compte créé. Vous pouvez maintenant vous connecter.",
"success"
);
}
}
);

document
.getElementById(
"form-login"
)
?.addEventListener(
"submit",
async event => {
event.preventDefault();
const message =
document.getElementById(
"login-message"
);
setMessage(
message,
""
);
const email =
document.getElementById(
"login-email"
).value.trim();
const password =
document.getElementById(
"login-password"
).value;
const {
error
} =
await supabaseClient.auth.signInWithPassword({
email,
password
});
if (
error
) {
setMessage(
message,
"Email ou mot de passe incorrect.",
"error"
);
return;
}
await refreshAuthState();
setMessage(
message,
"Connexion réussie.",
"success"
);
openProModalAfterAuthentication();
}
);

document
.getElementById(
"btn-forgot-password"
)
?.addEventListener(
"click",
async () => {
const email =
document.getElementById(
"login-email"
).value.trim();
if (
!email
) {
alert(
"Saisissez votre adresse email dans le champ de connexion."
);
return;
}
const {
error
} =
await supabaseClient.auth.resetPasswordForEmail(
email,
{
redirectTo:
window.location.origin
}
);
if (
error
) {
alert(
error.message
);
return;
}
alert(
"Un email de réinitialisation a été envoyé."
);
}
);

async function logoutUser() {
setPendingProIntent(
false
);
await supabaseClient.auth.signOut();
await refreshAuthState();
document
.getElementById(
"admin-modal"
)
?.classList
.remove(
"active"
);
}

document
.getElementById(
"btn-logout"
)
?.addEventListener(
"click",
logoutUser
);

document
.getElementById(
"btn-admin-logout"
)
?.addEventListener(
"click",
logoutUser
);

async function loadMyAccountData() {
if (
!currentUser
) {
return;
}
const ownedContainer =
document.getElementById(
"owned-businesses-list"
);
const claimContainer =
document.getElementById(
"my-claims-list"
);
const {
data: ownerships
} =
await supabaseClient
.from(
"business_owners"
)
.select(`
id,
role,
entreprise_id,
entreprises (
id,
nom,
enseigne,
siret,
ville
)
`)
.eq(
"user_id",
currentUser.id
);
const ownedIds = (ownerships || []).map(item => item.entreprise_id).filter(Boolean);
let subscriptionsByBusiness = new Map();
if (ownedIds.length) {
  const { data: ownedSubscriptions } = await supabaseClient
    .from("business_subscriptions")
    .select("entreprise_id,plan_key,requested_plan_key,status")
    .in("entreprise_id", ownedIds);
  subscriptionsByBusiness = new Map((ownedSubscriptions || []).map(sub => [Number(sub.entreprise_id), sub]));
}
const plansForAccount = await getBusinessPlans();
if (
!ownerships
||
ownerships.length ===
0
) {
ownedContainer.innerHTML = `
<div class="account-item">
<strong>
Aucune entreprise gérée
</strong>
<small>
Utilisez “Référencer / Revendiquer”.
</small>
</div>
`;
}
else {
ownedContainer.innerHTML =
ownerships.map(
item => {
const biz =
item.entreprises;
return `
<div class="account-item">
<strong>
${escapeHtml(
biz?.enseigne
||
biz?.nom
||
"Entreprise"
)}
</strong>
<small>
${escapeHtml(
biz?.ville || ""
)}
· SIRET
${escapeHtml(
biz?.siret || ""
)}
</small>
<span class="status-pill status-approved">
Accès ${escapeHtml(
item.role
)}
</span>
${(() => {
  const sub = subscriptionsByBusiness.get(Number(biz?.id)) || {plan_key:"free",status:"active"};
  const plan = plansForAccount.find(p => p.plan_key === sub.plan_key) || PLAN_FALLBACKS[sub.plan_key] || PLAN_FALLBACKS.free;
  return `<div class="account-plan-row"><span class="account-plan-badge"><i class="fa-solid fa-gem"></i> ${escapeHtml(plan.display_name)}</span><button type="button" class="btn-account-plan" data-account-plan="${biz?.id}">Voir les forfaits</button></div>`;
})()}
<div class="managed-business-actions">
<button type="button" class="btn-manage-business" data-manage-business="${biz?.id}"><i class="fa-solid fa-pen"></i> Gérer la fiche</button>
<button type="button" class="btn-view-business" data-view-owned-business="${biz?.id}"><i class="fa-regular fa-eye"></i> Voir la fiche</button>
</div>
</div>
`;
}
).join("");
ownedContainer.querySelectorAll("[data-manage-business]").forEach(button => button.addEventListener("click", () => openBusinessEditor(Number(button.dataset.manageBusiness))));
ownedContainer.querySelectorAll("[data-view-owned-business]").forEach(button => button.addEventListener("click", () => openBusinessProfile(Number(button.dataset.viewOwnedBusiness))));
ownedContainer.querySelectorAll("[data-account-plan]").forEach(button => button.addEventListener("click", () => openBusinessPlanModal(Number(button.dataset.accountPlan))));
}
const {
data: claims
} =
await supabaseClient
.from(
"business_claims"
)
.select(`
id,
siret,
status,
rejection_reason,
created_at,
entreprises (
nom,
enseigne,
ville
)
`)
.eq(
"user_id",
currentUser.id
)
.order(
"created_at",
{
ascending:
false
}
);
const {
data: newRequests
} =
await supabaseClient
.from(
"new_business_requests"
)
.select(`
id,
siret,
business_name,
city,
status,
rejection_reason,
created_at
`)
.eq(
"user_id",
currentUser.id
)
.order(
"created_at",
{
ascending:
false
}
);
const allRequests =
[];
(
claims ||
[]
)
.forEach(
claim => {
allRequests.push({
id:
claim.id,
name:
claim.entreprises?.enseigne
||
claim.entreprises?.nom
||
"Entreprise",
city:
claim.entreprises?.ville
||
"",
siret:
claim.siret,
status:
claim.status,
reason:
claim.rejection_reason
});
}
);
(
newRequests ||
[]
)
.forEach(
request => {
allRequests.push({
id:
request.id,
name:
request.business_name,
city:
request.city,
siret:
request.siret,
status:
request.status,
reason:
request.rejection_reason
});
}
);
if (
allRequests.length ===
0
) {
claimContainer.innerHTML = `
<div class="account-item">
<strong>
Aucune demande
</strong>
<small>
Vos futures demandes apparaîtront ici.
</small>
</div>
`;
return;
}
const statusMap = {
pending: [
"En attente",
"status-pending"
],
under_review: [
"En cours d'examen",
"status-review"
],
approved: [
"Validée",
"status-approved"
],
rejected: [
"Refusée",
"status-rejected"
]
};
claimContainer.innerHTML =
allRequests.map(
request => {
const [
label,
css
] =
statusMap[
request.status
]
||
[
request.status,
"status-pending"
];
return `
<div class="account-item">
<strong>
${escapeHtml(
request.name
)}
</strong>
<small>
${escapeHtml(
request.city
)}
· SIRET
${escapeHtml(
request.siret
)}
</small>
<span class="status-pill ${css}">
${label}
</span>
${
request.reason
? `
<small
style="
display:block;
margin-top:6px;
color:#B91C1C;
"
>
Motif :
${escapeHtml(
request.reason
)}
</small>
`
: ""
}
</div>
`;
}
).join("");
}

async function uploadVerificationFile({
file,
requestId,
prefix,
identity = false
}) {
if (
!currentUser
) {
throw new Error(
"Vous devez être connecté."
);
}
validateVerificationFile(
file,
identity
);
const extension =
getFileExtension(
file
);
const path =
`${currentUser.id}/${requestId}/${prefix}.${extension}`;
const {
error
} =
await supabaseClient
.storage
.from(
PRIVATE_BUCKET
)
.upload(
path,
file,
{
upsert:
false,
contentType:
file.type
}
);
if (
error
) {
throw error;
}
return path;
}

async function searchClaimBusiness() {
if (
!(await ensureProLoggedIn())
) {
return;
}
const input =
document.getElementById(
"siret-input"
);
const value =
input.value.replace(
/\s/g,
""
);
if (
!/^\d{9}$|^\d{14}$/.test(
value
)
) {
alert(
"Saisissez un SIREN de 9 chiffres ou un SIRET de 14 chiffres."
);
return;
}
const results =
document.getElementById(
"siret-results"
);
results.innerHTML = `
<div class="listings-message">
Recherche…
</div>
`;
let query =
supabaseClient
.from(
"entreprises"
)
.select(`
id,
siret,
siren,
nom,
nom_usuel,
enseigne,
adresse,
code_postal,
ville
`);
query =
value.length ===
14
? query.eq(
"siret",
value
)
: query.eq(
"siren",
value
);
const {
data,
error
} =
await query.limit(
20
);
if (
error
) {
results.innerHTML = `
<div class="listings-message">
Erreur pendant la recherche.
</div>
`;
return;
}
if (
!data
||
data.length ===
0
) {
results.innerHTML =
"";
document.getElementById(
"siret-not-found"
).style.display =
"block";
if (
value.length ===
14
) {
document.getElementById(
"new-business-siret"
).value =
value;
}
return;
}
document.getElementById(
"siret-not-found"
).style.display =
"none";
results.innerHTML =
"";
data.forEach(
row => {
const business = {
id:
row.id,
siret:
row.siret,
siren:
row.siren,
name:
row.enseigne
||
row.nom
||
row.nom_usuel
||
"Établissement",
address:
[
row.adresse,
row.code_postal,
row.ville
]
.filter(
Boolean
)
.join(
", "
)
};
const element =
document.createElement(
"div"
);
element.className =
"company-result";
element.innerHTML = `
<div>
<h3>
${escapeHtml(
business.name
)}
</h3>
<p>
${escapeHtml(
business.address
)}
</p>
<p>
SIRET :
${escapeHtml(
business.siret
)}
</p>
</div>
<button
type="button"
>
Revendiquer
</button>
`;
element
.querySelector(
"button"
)
.addEventListener(
"click",
() =>
openClaimForm(
business
)
);
results.appendChild(
element
);
}
);
}

function openClaimForm(
business
) {
selectedClaimBusiness =
business;
document.getElementById(
"pro-step-search"
).style.display =
"none";
document.getElementById(
"pro-step-claim"
).style.display =
"block";
document.getElementById(
"claim-company-name"
).textContent =
business.name;
document.getElementById(
"claim-company-address"
).textContent =
business.address;
document.getElementById(
"claim-company-siret"
).textContent =
`SIRET ${business.siret}`;
document.getElementById(
"claim-full-name"
).value =
currentProfile?.full_name
||
currentUser?.user_metadata?.full_name
||
"";
document.getElementById(
"claim-phone"
).value =
currentProfile?.phone
||
currentUser?.user_metadata?.phone
||
"";
}

document
.getElementById(
"claim-form"
)
?.addEventListener(
"submit",
async event => {
event.preventDefault();
if (
!currentUser
||
!selectedClaimBusiness
) {
return;
}
const button =
document.getElementById(
"btn-submit-claim"
);
const message =
document.getElementById(
"claim-message"
);
setMessage(
message,
""
);
button.disabled =
true;
button.textContent =
"Envoi sécurisé…";
const requestId =
randomId();
try {
const selfieFile =
document.getElementById(
"claim-selfie"
).files[0];
const identityFile =
document.getElementById(
"claim-identity"
).files[0];
const selfiePath =
await uploadVerificationFile({
file:
selfieFile,
requestId,
prefix:
"selfie"
});
const identityPath =
await uploadVerificationFile({
file:
identityFile,
requestId,
prefix:
"identity",
identity:
true
});
const fullName =
document.getElementById(
"claim-full-name"
).value.trim();
const phone =
document.getElementById(
"claim-phone"
).value.trim();
const {
error
} =
await supabaseClient
.from(
"business_claims"
)
.insert({
id:
requestId,
user_id:
currentUser.id,
entreprise_id:
selectedClaimBusiness.id,
siret:
selectedClaimBusiness.siret,
applicant_full_name:
fullName,
applicant_email:
currentUser.email,
applicant_phone:
phone
||
null,
selfie_path:
selfiePath,
identity_document_path:
identityPath,
status:
"pending"
});
if (
error
) {
throw error;
}
showRequestSuccess(
"Demande de revendication envoyée",
"Votre dossier est maintenant en attente de vérification. Vous pourrez suivre son statut depuis votre compte."
);
await loadMyAccountData();
}
catch (
error
) {
console.error(
error
);
setMessage(
message,
error.message
||
"Impossible d'envoyer la demande.",
"error"
);
}
finally {
button.disabled =
false;
button.innerHTML = `
<i class="fa-solid fa-paper-plane"></i>
Envoyer ma demande
`;
}
}
);

document
.getElementById(
"new-business-form"
)
?.addEventListener(
"submit",
async event => {
event.preventDefault();
if (!(await ensureProLoggedIn())) return;
const message = document.getElementById("new-business-message");
setMessage(message, "");
const siret = document.getElementById("new-business-siret").value.replace(/\s/g, "");
if (!/^\d{14}$/.test(siret)) {
  setMessage(message, "Le SIRET doit contenir 14 chiffres.", "error");
  return;
}
const categoryKey = document.getElementById("new-business-category")?.value || "";
const activityKey = document.getElementById("new-business-activity")?.value || "";
const latitude = Number(document.getElementById("new-business-latitude")?.value);
const longitude = Number(document.getElementById("new-business-longitude")?.value);
if (!categoryKey || !activityKey) {
  setMessage(message, "Choisissez une catégorie et une activité.", "error");
  return;
}
if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
  setMessage(message, "Placez votre établissement sur la carte.", "error");
  return;
}
const { data: existing } = await supabaseClient.from("entreprises").select("id").eq("siret", siret).maybeSingle();
if (existing) {
  setMessage(message, "Cet établissement existe déjà dans Zotadress. Revenez à la recherche et revendiquez-le.", "error");
  return;
}
const requestId = randomId();
try {
  const taxonomy = await getBusinessTaxonomy();
  const category = taxonomy.categories.find(item => item.category_key === categoryKey);
  const activity = taxonomy.activities.find(item => item.activity_key === activityKey && item.category_key === categoryKey);
  if (!activity) throw new Error("L'activité sélectionnée n'est pas valide.");
  const selfieFile = document.getElementById("new-request-selfie").files[0];
  const identityFile = document.getElementById("new-request-identity").files[0];
  const selfiePath = await uploadVerificationFile({ file:selfieFile, requestId, prefix:"selfie" });
  const identityPath = await uploadVerificationFile({ file:identityFile, requestId, prefix:"identity", identity:true });
  const activityLabel = `${category?.display_name || "Activité"} — ${activity.display_name}`;
  const { error } = await supabaseClient.from("new_business_requests").insert({
    id:requestId,
    user_id:currentUser.id,
    siret,
    siren:siret.slice(0,9),
    business_name:document.getElementById("new-business-name").value.trim(),
    address:document.getElementById("new-business-address").value.trim(),
    postal_code:document.getElementById("new-business-postal").value.trim(),
    city:document.getElementById("new-business-city").value.trim(),
    activity:activityLabel,
    category_key:categoryKey,
    activity_key:activityKey,
    latitude,
    longitude,
    applicant_full_name:document.getElementById("new-request-name").value.trim(),
    applicant_email:currentUser.email,
    applicant_phone:document.getElementById("new-request-phone").value.trim() || null,
    selfie_path:selfiePath,
    identity_document_path:identityPath,
    status:"pending"
  });
  if (error) throw error;
  searchCache.clear();
  showRequestSuccess("Demande d'ajout envoyée", "L'établissement n'apparaîtra qu'après vérification et validation par l'équipe Zotadress.");
  await loadMyAccountData();
} catch (error) {
  console.error(error);
  setMessage(message, error.message || "Impossible d'envoyer la demande.", "error");
}
}
);

function showRequestSuccess(
title,
text
) {
document.getElementById(
"pro-step-search"
).style.display =
"none";
document.getElementById(
"pro-step-claim"
).style.display =
"none";
document.getElementById(
"pro-step-create"
).style.display =
"none";
document.getElementById(
"pro-step-success"
).style.display =
"block";
document.getElementById(
"request-success-title"
).textContent =
title;
document.getElementById(
"request-success-text"
).textContent =
text;
}

function resetProModal() {
selectedClaimBusiness =
null;
document.getElementById(
"pro-step-search"
).style.display =
"block";
document.getElementById(
"pro-step-claim"
).style.display =
"none";
document.getElementById(
"pro-step-create"
).style.display =
"none";
document.getElementById(
"pro-step-success"
).style.display =
"none";
document.getElementById(
"siret-results"
).innerHTML =
"";
document.getElementById(
"siret-not-found"
).style.display =
"none";
document.getElementById(
"siret-input"
).value =
"";
}

function setupFileLabel(
inputId,
labelId,
fileNameId
) {
const input =
document.getElementById(
inputId
);
input?.addEventListener(
"change",
() => {
const file =
input.files[0];
if (
!file
) {
return;
}
document
.getElementById(
labelId
)
?.classList
.add(
"has-file"
);
if (
fileNameId
) {
document.getElementById(
fileNameId
).textContent =
file.name;
}
}
);
}

setupFileLabel(
"claim-selfie",
"selfie-upload-label",
"selfie-file-name"
);

setupFileLabel(
"claim-identity",
"identity-upload-label",
"identity-file-name"
);

const clientModal =
document.getElementById(
"client-modal"
);

const proModal =
document.getElementById(
"pro-modal"
);

document
.getElementById(
"btn-open-client"
)
?.addEventListener(
"click",
event => {
event.preventDefault();
updateAuthIntentUI();
clientModal.classList.add(
"active"
);
}
);

document
.getElementById(
"btn-open-pro"
)
?.addEventListener(
"click",
async event => {
event.preventDefault();
if (
!(await ensureProLoggedIn())
) {
selectRegisterAccountType(
"pro"
);
return;
}
resetProModal();
proModal.classList.add(
"active"
);
}
);

document
.querySelectorAll(
".modal-close"
)
.forEach(
button => {
button.addEventListener(
"click",
() => {
clientModal
?.classList
.remove(
"active"
);
proModal
?.classList
.remove(
"active"
);
}
);
}
);

document
.getElementById(
"btn-close-success"
)
?.addEventListener(
"click",
() => {
proModal.classList.remove(
"active"
);
}
);

document
.getElementById(
"btn-back-claim"
)
?.addEventListener(
"click",
resetProModal
);

document
.getElementById(
"btn-back-create"
)
?.addEventListener(
"click",
resetProModal
);

document
.getElementById(
"btn-go-create-form"
)
?.addEventListener(
"click",
() => {
document.getElementById(
"pro-step-search"
).style.display =
"none";
document.getElementById(
"pro-step-create"
).style.display =
"block";
document.getElementById(
"new-request-name"
).value =
currentProfile?.full_name
||
currentUser?.user_metadata?.full_name
||
"";
document.getElementById(
"new-request-phone"
).value =
currentProfile?.phone
||
currentUser?.user_metadata?.phone
||
"";
setupNewBusinessTaxonomy();
ensureNewBusinessLocationMap();
}
);

document
.getElementById(
"btn-search-siret"
)
?.addEventListener(
"click",
searchClaimBusiness
);

const tabBtns =
document.querySelectorAll(
".tab-btn"
);

const tabContents =
document.querySelectorAll(
".tab-content"
);

tabBtns.forEach(
button => {
button.addEventListener(
"click",
() => {
tabBtns.forEach(
item =>
item.classList.remove(
"active"
)
);
tabContents.forEach(
content =>
content.style.display =
"none"
);
button.classList.add(
"active"
);
document.getElementById(
button.dataset.tab
).style.display =
"block";
}
);
}
);

document
.querySelectorAll(
"[data-account-type-card]"
)
.forEach(
card => {
card.addEventListener(
"click",
() => {
selectRegisterAccountType(
card.dataset.accountTypeCard
);
}
);
}
);


// ==========================================================
// FICHE PUBLIQUE + ESPACE GERANT
// ==========================================================

const WEEK_DAYS = [
  ["monday", "Lundi"], ["tuesday", "Mardi"], ["wednesday", "Mercredi"],
  ["thursday", "Jeudi"], ["friday", "Vendredi"], ["saturday", "Samedi"], ["sunday", "Dimanche"]
];

function businessMediaUrl(path) {
  if (!path) return null;
  return supabaseClient.storage.from(BUSINESS_MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
}

function safeExternalUrl(value) {
  const v = String(value || "").trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  return `https://${v.replace(/^@/, "")}`;
}

function socialUrl(platform, value) {
  const v = String(value || "").trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  const handle = v.replace(/^@/, "");
  const bases = { instagram:"https://instagram.com/", facebook:"https://facebook.com/", tiktok:"https://tiktok.com/@", linkedin:"https://linkedin.com/" };
  return (bases[platform] || "https://") + handle;
}

function textareaToArray(value) {
  return unique(String(value || "").split(/\n|,/).map(v => v.trim()).filter(Boolean));
}

function arrayToTextarea(value) {
  return Array.isArray(value) ? value.join("\n") : "";
}




// ============================================================
// TAXONOMIE MÉTIER + CARTES DE LOCALISATION
// ============================================================

const REUNION_CENTER = [-21.1151, 55.5364];
const REUNION_COMMUNE_CENTERS = {
  "Bras-Panon": [-20.9965, 55.6780], "Cilaos": [-21.1350,55.4722], "Entre-Deux": [-21.2487,55.4695],
  "L'Étang-Salé": [-21.2708,55.3685], "La Plaine-des-Palmistes": [-21.1346,55.6257], "La Possession": [-20.9296,55.3358],
  "Le Port": [-20.9373,55.2919], "Le Tampon": [-21.2783,55.5180], "Les Avirons": [-21.2411,55.3334],
  "Les Trois-Bassins": [-21.1056,55.2941], "Petite-Île": [-21.3533,55.5658], "Saint-André": [-20.9606,55.6506],
  "Saint-Benoît": [-21.0332,55.7138], "Saint-Denis": [-20.8789,55.4481], "Saint-Joseph": [-21.3785,55.6192],
  "Saint-Leu": [-21.1709,55.2887], "Saint-Louis": [-21.2859,55.4072], "Saint-Paul": [-21.0095,55.2707],
  "Saint-Philippe": [-21.3585,55.7679], "Saint-Pierre": [-21.3393,55.4781], "Sainte-Marie": [-20.8969,55.5496],
  "Sainte-Rose": [-21.1283,55.7905], "Sainte-Suzanne": [-20.9062,55.6073], "Salazie": [-21.0279,55.5397]
};

async function getBusinessTaxonomy(force = false) {
  if (businessTaxonomyCache && !force) return businessTaxonomyCache;
  const [{ data: categories, error: categoryError }, { data: activities, error: activityError }] = await Promise.all([
    supabaseClient.from("business_categories").select("category_key,display_name,icon,sort_order").eq("is_active",true).order("sort_order",{ascending:true}),
    supabaseClient.from("business_activities").select("activity_key,category_key,display_name,sort_order").eq("is_active",true).order("category_key",{ascending:true}).order("sort_order",{ascending:true})
  ]);
  if (categoryError) throw categoryError;
  if (activityError) throw activityError;
  businessTaxonomyCache = { categories: categories || [], activities: activities || [] };
  return businessTaxonomyCache;
}

function activityOptionsHtml(activities, selected = "") {
  return `<option value="">Sélectionnez une activité</option>` + activities.map(item => `<option value="${escapeHtml(item.activity_key)}" ${item.activity_key === selected ? "selected" : ""}>${escapeHtml(item.display_name)}</option>`).join("");
}

async function setupNewBusinessTaxonomy() {
  const categorySelect = document.getElementById("new-business-category");
  const activitySelect = document.getElementById("new-business-activity");
  if (!categorySelect || !activitySelect) return;
  try {
    const taxonomy = await getBusinessTaxonomy();
    categorySelect.innerHTML = `<option value="">Sélectionnez une catégorie</option>` + taxonomy.categories.map(item => `<option value="${escapeHtml(item.category_key)}">${escapeHtml(item.display_name)}</option>`).join("");
    activitySelect.innerHTML = `<option value="">Choisissez d'abord une catégorie</option>`;
    activitySelect.disabled = true;
  } catch (error) {
    console.error(error);
    categorySelect.innerHTML = `<option value="">Impossible de charger les catégories</option>`;
  }
}

async function updateNewBusinessActivityOptions() {
  const categorySelect = document.getElementById("new-business-category");
  const activitySelect = document.getElementById("new-business-activity");
  if (!categorySelect || !activitySelect) return;
  const categoryKey = categorySelect.value;
  if (!categoryKey) {
    activitySelect.innerHTML = `<option value="">Choisissez d'abord une catégorie</option>`;
    activitySelect.disabled = true;
    return;
  }
  const taxonomy = await getBusinessTaxonomy();
  const rows = taxonomy.activities.filter(item => item.category_key === categoryKey);
  activitySelect.innerHTML = activityOptionsHtml(rows);
  activitySelect.disabled = false;
}

function updateNewBusinessLocationFields(latlng) {
  const lat = Number(latlng.lat), lng = Number(latlng.lng);
  document.getElementById("new-business-latitude").value = lat.toFixed(7);
  document.getElementById("new-business-longitude").value = lng.toFixed(7);
  const status = document.getElementById("new-business-location-status");
  if (status) status.textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

function ensureNewBusinessLocationMap() {
  const target = document.getElementById("new-business-location-map");
  if (!target) return;
  if (!newBusinessLocationMap) {
    newBusinessLocationMap = L.map(target, { zoomControl:true }).setView(REUNION_CENTER, 10);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", { attribution:"&copy; OpenStreetMap &copy; CARTO", subdomains:"abcd", maxZoom:19 }).addTo(newBusinessLocationMap);
    newBusinessLocationMarker = L.marker(REUNION_CENTER, { draggable:true, icon:createCustomPin("standard") }).addTo(newBusinessLocationMap);
    newBusinessLocationMarker.on("dragend", () => updateNewBusinessLocationFields(newBusinessLocationMarker.getLatLng()));
    newBusinessLocationMap.on("click", event => { newBusinessLocationMarker.setLatLng(event.latlng); updateNewBusinessLocationFields(event.latlng); });
    updateNewBusinessLocationFields(newBusinessLocationMarker.getLatLng());
  }
  setTimeout(() => newBusinessLocationMap?.invalidateSize(), 80);
}

function centerNewBusinessMapOnCity() {
  ensureNewBusinessLocationMap();
  const city = document.getElementById("new-business-city")?.value;
  const center = REUNION_COMMUNE_CENTERS[city] || REUNION_CENTER;
  newBusinessLocationMap?.setView(center, city ? 14 : 10, { animate:true });
  newBusinessLocationMarker?.setLatLng(center);
  updateNewBusinessLocationFields({lat:center[0],lng:center[1]});
}

function updateEditorLocationFields(latlng, isOfficial = false) {
  const lat = Number(latlng.lat), lng = Number(latlng.lng);
  document.getElementById("editor-map-latitude").value = lat.toFixed(7);
  document.getElementById("editor-map-longitude").value = lng.toFixed(7);
  const status = document.getElementById("editor-location-status");
  if (status) status.textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)}${isOfficial ? " · position officielle" : " · position personnalisée"}`;
  if (typeof refreshEditorDirtyState === "function") refreshEditorDirtyState();
}

function ensureEditorLocationMap() {
  const target = document.getElementById("editor-location-map");
  if (!target || !currentManagedBusiness) return;
  const officialLat = Number(currentManagedBusiness.latitude), officialLng = Number(currentManagedBusiness.longitude);
  const profileLat = Number(currentManagedProfile?.map_latitude), profileLng = Number(currentManagedProfile?.map_longitude);
  const hasOverride = Number.isFinite(profileLat) && Number.isFinite(profileLng);
  const lat = hasOverride ? profileLat : (Number.isFinite(officialLat) ? officialLat : REUNION_CENTER[0]);
  const lng = hasOverride ? profileLng : (Number.isFinite(officialLng) ? officialLng : REUNION_CENTER[1]);
  if (!editorLocationMap) {
    editorLocationMap = L.map(target,{zoomControl:true}).setView([lat,lng],15);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", { attribution:"&copy; OpenStreetMap &copy; CARTO", subdomains:"abcd", maxZoom:19 }).addTo(editorLocationMap);
    editorLocationMarker = L.marker([lat,lng],{draggable:true,icon:createCustomPin(currentManagedBusiness.abonnement || "free")}).addTo(editorLocationMap);
    editorLocationMarker.on("dragend",()=>updateEditorLocationFields(editorLocationMarker.getLatLng(),false));
    editorLocationMap.on("click",event=>{editorLocationMarker.setLatLng(event.latlng);updateEditorLocationFields(event.latlng,false);});
  } else {
    editorLocationMarker.setLatLng([lat,lng]);
    editorLocationMap.setView([lat,lng],15,{animate:false});
  }
  updateEditorLocationFields({lat,lng},!hasOverride);
  setTimeout(()=>editorLocationMap?.invalidateSize(),80);
}

function resetEditorLocationToOfficial() {
  if (!currentManagedBusiness) return;
  const lat = Number(currentManagedBusiness.latitude), lng = Number(currentManagedBusiness.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return alert("Aucune position officielle n'est disponible pour cet établissement.");
  editorLocationMarker?.setLatLng([lat,lng]);
  editorLocationMap?.setView([lat,lng],15,{animate:true});
  updateEditorLocationFields({lat,lng},true);
  document.getElementById("editor-map-latitude").dataset.resetOfficial = "1";
  if (typeof refreshEditorDirtyState === "function") refreshEditorDirtyState();
}

// ============================================================
// ABONNEMENTS PROFESSIONNELS
// ============================================================

const PLAN_FALLBACKS = {
  free: {
    plan_key:"free", display_name:"Essentiel", monthly_price_cents:0,
    photo_limit:3, service_limit:3,
    can_logo:false, can_cover:false, can_website:false, can_socials:false,
    can_whatsapp:false, can_booking:false, analytics_level:"none",
    map_priority:1, search_priority:1, description:"L'essentiel pour présenter gratuitement votre établissement."
  },
  standard: {
    plan_key:"standard", display_name:"Standard", monthly_price_cents:1990,
    photo_limit:10, service_limit:10,
    can_logo:true, can_cover:false, can_website:true, can_socials:true,
    can_whatsapp:true, can_booking:false, analytics_level:"basic",
    map_priority:2, search_priority:2, description:"Une vraie fiche professionnelle avec vos coordonnées, votre logo et une visibilité renforcée."
  },
  premium: {
    plan_key:"premium", display_name:"Premium", monthly_price_cents:3990,
    photo_limit:30, service_limit:null,
    can_logo:true, can_cover:true, can_website:true, can_socials:true,
    can_whatsapp:true, can_booking:true, analytics_level:"advanced",
    map_priority:4, search_priority:4, description:"Mettez réellement votre commerce en valeur avec une bannière personnalisée, des statistiques avancées et une priorité très haute."
  },
  elite: {
    plan_key:"elite", display_name:"Élite", monthly_price_cents:7990,
    photo_limit:null, service_limit:null,
    can_logo:true, can_cover:true, can_website:true, can_socials:true,
    can_whatsapp:true, can_booking:true, analytics_level:"advanced",
    map_priority:8, search_priority:8, description:"La formule la plus puissante de Zotadress : contenus illimités, badge Élite et priorité maximale partout où la visibilité compte."
  }
};

async function getBusinessPlans() {
  if (cachedBusinessPlans) return cachedBusinessPlans;
  const { data, error } = await supabaseClient
    .from("business_plans")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending:true });
  if (error) {
    console.warn("Impossible de charger business_plans, fallback local utilisé.", error);
    cachedBusinessPlans = Object.values(PLAN_FALLBACKS);
    return cachedBusinessPlans;
  }
  cachedBusinessPlans = data?.length ? data : Object.values(PLAN_FALLBACKS);
  return cachedBusinessPlans;
}

async function getBusinessSubscription(entrepriseId) {
  const { data, error } = await supabaseClient
    .from("business_subscriptions")
    .select("*")
    .eq("entreprise_id", entrepriseId)
    .maybeSingle();
  if (error) {
    console.warn("Impossible de charger l'abonnement.", error);
    return { entreprise_id:entrepriseId, plan_key:"free", requested_plan_key:null, status:"active" };
  }
  return data || { entreprise_id:entrepriseId, plan_key:"free", requested_plan_key:null, status:"active" };
}

async function getPlanForKey(planKey) {
  const plans = await getBusinessPlans();
  return plans.find(p => p.plan_key === planKey) || PLAN_FALLBACKS[planKey] || PLAN_FALLBACKS.free;
}

function planLimitLabel(limit) {
  return limit === null || limit === undefined ? "Illimité" : String(limit);
}

function getPlanPriorityLabel(priority) {
  const value = Number(priority) || 1;
  if (value >= 8) return "Maximale";
  if (value >= 4) return "Très haute";
  if (value >= 2) return "Renforcée";
  return "Normale";
}

function planFeatureRows(plan) {

  if (!plan) {
    return [];
  }

  const key =
    plan.plan_key ||
    "free";

  const rowsByPlan = {

    free: [
      [true, "3 photos"],
      [true, "3 services"],
      [true, "Fiche présente sur Zotadress"],
      [true, "Présence sur la carte"],
      [true, "Présence dans les résultats"],
      [false, "Logo personnalisé"],
      [false, "Bannière personnalisée"],
      [false, "Site internet / réseaux / WhatsApp"],
      [false, "Statistiques"]
    ],

    standard: [
      [true, "10 photos"],
      [true, "10 services"],
      [true, "Logo personnalisé"],
      [true, "Site internet"],
      [true, "Réseaux sociaux"],
      [true, "Bouton WhatsApp"],
      [true, "Statistiques basiques"],
      [true, "Priorité renforcée sur la carte"],
      [true, "Priorité renforcée dans les résultats"],
      [false, "Bannière personnalisée"],
      [false, "Lien de réservation"]
    ],

    premium: [
      [true, "30 photos"],
      [true, "Services illimités"],
      [true, "Logo personnalisé"],
      [true, "Bannière personnalisée"],
      [true, "Site internet + réseaux sociaux"],
      [true, "WhatsApp + lien de réservation"],
      [true, "Statistiques avancées"],
      [true, "Priorité très haute sur la carte"],
      [true, "Priorité très haute dans les résultats"],
      [true, "Fiche visuellement mise en avant"]
    ],

    elite: [
      [true, "Photos illimitées"],
      [true, "Services illimités"],
      [true, "Toutes les fonctions Premium"],
      [true, "Bannière personnalisée"],
      [true, "Statistiques avancées"],
      [true, "Badge Élite distinctif"],
      [true, "Priorité maximale sur la carte"],
      [true, "Priorité maximale dans les résultats"],
      [true, "Priorité maximale si plusieurs pins se superposent"],
      [true, "Visibilité Zotadress la plus forte"]
    ]

  };

  return rowsByPlan[key] || rowsByPlan.free;

}
async function renderBusinessPlanModal(entrepriseId) {
  const modal = document.getElementById("business-plan-modal");
  const grid = document.getElementById("business-plan-grid");
  const notice = document.getElementById("business-plan-notice");
  if (!modal || !grid) return;

  const [plans, subscription] = await Promise.all([
    getBusinessPlans(),
    getBusinessSubscription(entrepriseId)
  ]);
  currentManagedSubscription = subscription;
  const currentKey = subscription?.plan_key || "free";
  const requestedKey = subscription?.requested_plan_key;

  notice.style.display = "none";
  notice.className = "business-plan-notice";
  if (requestedKey && requestedKey !== currentKey && subscription?.status === "pending") {
    const requestedPlan = plans.find(p => p.plan_key === requestedKey) || PLAN_FALLBACKS[requestedKey];
    notice.style.display = "block";
    notice.classList.add("warning");
    notice.textContent = `Votre demande pour le forfait ${requestedPlan?.display_name || requestedKey} est enregistrée. Le forfait actuel reste ${((plans.find(p=>p.plan_key===currentKey)||PLAN_FALLBACKS[currentKey])?.display_name)||currentKey} tant que le paiement n'est pas activé.`;
  }

  grid.innerHTML = plans.map(plan => {
    const active = plan.plan_key === currentKey;
    const requested = plan.plan_key === requestedKey && requestedKey !== currentKey;
    const price = Number(plan.monthly_price_cents || 0) / 100;
    const features = planFeatureRows(plan).filter(([enabled]) => enabled).slice(0,8);
    return `
      <article class="business-plan-card ${plan.plan_key === "premium" ? "recommended" : ""}">
        ${plan.plan_key === "premium" ? `<span class="business-plan-recommended">Le plus équilibré</span>` : ""}
        <div class="business-plan-name">${escapeHtml(plan.display_name)}</div>
        <div class="business-plan-price"><strong>${price === 0 ? "0 €" : `${price.toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})} €`}</strong><span>${price === 0 ? "pour toujours" : "/ mois"}</span></div>
        <p class="business-plan-description">${escapeHtml(plan.description || "")}</p>
        <ul class="business-plan-list">
          ${features.map(([,label]) => `<li><i class="fa-solid fa-check"></i><span>${escapeHtml(label)}</span></li>`).join("")}
        </ul>
        <button type="button" class="business-plan-select ${active ? "secondary" : ""}" data-select-plan="${plan.plan_key}" ${active ? "disabled" : ""}>
          ${active ? "Forfait actuel" : requested ? "Demande en attente" : plan.plan_key === "free" ? "Choisir Essentiel" : `Choisir ${escapeHtml(plan.display_name)}`}
        </button>
        ${requested ? `<span class="business-plan-status"><i class="fa-regular fa-clock"></i> Activation en attente</span>` : ""}
      </article>`;
  }).join("");

  grid.querySelectorAll("[data-select-plan]").forEach(button => {
    button.addEventListener("click", async () => {
      const planKey = button.dataset.selectPlan;
      button.disabled = true;
      const original = button.textContent;
      button.textContent = "Enregistrement…";
      const { error } = await supabaseClient.rpc("request_business_plan", {
        p_entreprise_id: entrepriseId,
        p_plan_key: planKey
      });
      if (error) {
        console.error(error);
        button.disabled = false;
        button.textContent = original;
        alert(error.message || "Impossible d'enregistrer ce choix.");
        return;
      }
      currentManagedSubscription = await getBusinessSubscription(entrepriseId);
      await renderBusinessPlanModal(entrepriseId);
      if (planKey === "free") {
        notice.style.display = "block";
        notice.className = "business-plan-notice";
        notice.textContent = "Forfait Essentiel sélectionné. Vous pouvez continuer gratuitement.";
      } else {
        notice.style.display = "block";
        notice.className = "business-plan-notice warning";
        notice.textContent = "Votre choix est enregistré. Le forfait payant sera activé lorsque le paiement Stripe sera branché.";
      }
      await applyManagedPlanUI();
      await loadMyAccountData();
    });
  });
}

async function openBusinessPlanModal(entrepriseId) {
  const modal = document.getElementById("business-plan-modal");
  if (!modal) return;
  modal.classList.add("active");
  modal.setAttribute("aria-hidden","false");
  await renderBusinessPlanModal(entrepriseId);
}

function closeBusinessPlanModal() {
  const modal = document.getElementById("business-plan-modal");
  modal?.classList.remove("active");
  modal?.setAttribute("aria-hidden","true");
}

document.getElementById("btn-close-business-plan")?.addEventListener("click", closeBusinessPlanModal);
document.getElementById("btn-change-business-plan")?.addEventListener("click", () => {
  if (currentManagedBusiness?.id) openBusinessPlanModal(currentManagedBusiness.id);
});

function setPlanFieldAccess(id, allowed) {
  const input = document.getElementById(id);
  if (!input) return;
  input.disabled = !allowed;
  const group = input.closest(".form-group") || input.closest(".media-feature-card");
  group?.classList.toggle("plan-locked-field", !allowed);
}

async function applyManagedPlanUI() {
  if (!currentManagedBusiness) return;
  if (!currentManagedSubscription) currentManagedSubscription = await getBusinessSubscription(currentManagedBusiness.id);
  const plan = await getPlanForKey(currentManagedSubscription?.plan_key || currentManagedBusiness.abonnement || "free");

  const badge = document.getElementById("editor-current-plan-badge");
  if (badge) {
    badge.textContent = plan.display_name;
    badge.className = `editor-current-plan-badge plan-${plan.plan_key}`;
  }
  document.getElementById("editor-plan-name").textContent = plan.display_name;
  document.getElementById("editor-plan-description").textContent = plan.description || "";
  document.getElementById("editor-photo-usage").textContent = `${currentManagedPhotos.length} / ${planLimitLabel(plan.photo_limit)}`;
  const serviceCount = textareaToArray(document.getElementById("editor-services")?.value || "").length;
  document.getElementById("editor-service-usage").textContent = `${serviceCount} / ${planLimitLabel(plan.service_limit)}`;
  document.getElementById("editor-map-priority").textContent = getPlanPriorityLabel(plan.map_priority);

  const featureBox = document.getElementById("editor-plan-features");
  if (featureBox) {
    featureBox.innerHTML = planFeatureRows(plan).map(([enabled,label]) => `<div class="editor-plan-feature ${enabled ? "" : "locked"}"><i class="fa-solid ${enabled ? "fa-circle-check" : "fa-lock"}"></i><span>${escapeHtml(label)}</span></div>`).join("");
  }

  setPlanFieldAccess("editor-whatsapp", !!plan.can_whatsapp);
  setPlanFieldAccess("editor-website", !!plan.can_website);
  setPlanFieldAccess("editor-appointment-url", !!plan.can_booking);
  ["editor-instagram","editor-facebook","editor-tiktok","editor-linkedin"].forEach(id => setPlanFieldAccess(id, !!plan.can_socials));

  const logoInput = document.getElementById("editor-logo-file");
  const coverInput = document.getElementById("editor-cover-file");
  if (logoInput) logoInput.disabled = !plan.can_logo;
  if (coverInput) coverInput.disabled = !plan.can_cover;
  logoInput?.closest(".media-feature-card")?.classList.toggle("plan-locked-field", !plan.can_logo);
  coverInput?.closest(".media-feature-card")?.classList.toggle("plan-locked-field", !plan.can_cover);

  const galleryInput = document.getElementById("editor-gallery-files");
  const photoLimitReached = plan.photo_limit !== null && plan.photo_limit !== undefined && currentManagedPhotos.length >= Number(plan.photo_limit);
  if (galleryInput) galleryInput.disabled = photoLimitReached;
  const galleryLabel = galleryInput?.closest("label");
  if (galleryLabel) galleryLabel.style.opacity = photoLimitReached ? ".5" : "1";
  const galleryText = document.getElementById("editor-gallery-limit-text");
  if (galleryText) galleryText.textContent = `Votre forfait ${plan.display_name} permet ${planLimitLabel(plan.photo_limit)} photo${plan.photo_limit === 1 ? "" : "s"}. Vous en utilisez ${currentManagedPhotos.length}.`;

  return plan;
}

async function validateManagedProfileAgainstPlan(payload) {
  const plan = await getPlanForKey(currentManagedSubscription?.plan_key || currentManagedBusiness?.abonnement || "free");
  if (plan.service_limit !== null && plan.service_limit !== undefined && payload.services.length > Number(plan.service_limit)) {
    throw new Error(`Votre forfait ${plan.display_name} permet ${plan.service_limit} service(s) maximum.`);
  }
  if (!plan.can_whatsapp) payload.whatsapp = null;
  if (!plan.can_website) payload.website = null;
  if (!plan.can_booking) payload.appointment_url = null;
  if (!plan.can_socials) {
    payload.instagram = null; payload.facebook = null; payload.tiktok = null; payload.linkedin = null;
  }
  return { payload, plan };
}


async function fetchBusinessBundle(entrepriseId) {
  const { data: business, error: businessError } = await supabaseClient.from("entreprises")
    .select("id,siret,siren,nom,nom_usuel,enseigne,adresse,code_postal,ville,latitude,longitude,activite,section_activite,classe_activite,abonnement,category_key,activity_key")
    .eq("id", entrepriseId).maybeSingle();
  if (businessError || !business) throw businessError || new Error("Entreprise introuvable.");

  const [{ data: profile }, { data: photos }] = await Promise.all([
    supabaseClient.from("business_profiles").select("*").eq("entreprise_id", entrepriseId).maybeSingle(),
    supabaseClient.from("business_photos").select("*").eq("entreprise_id", entrepriseId).order("sort_order", { ascending:true }).order("created_at", { ascending:true })
  ]);
  return { business, profile: profile || null, photos: photos || [] };
}

function renderHoursPublic(hours) {
  const source = hours && typeof hours === "object" ? hours : {};
  return WEEK_DAYS.map(([key,label]) => {
    const day = source[key];
    const value = day?.closed || !day ? "Fermé" : `${day.open || "--:--"} – ${day.close || "--:--"}`;
    return `<div class="public-hour-row"><span>${label}</span><span>${escapeHtml(value)}</span></div>`;
  }).join("");
}

async function openBusinessProfile(entrepriseId) {
  const modal = document.getElementById("business-profile-modal");
  const content = document.getElementById("business-profile-content");
  modal.classList.add("active"); modal.setAttribute("aria-hidden", "false");
  content.innerHTML = `<div class="business-profile-loading"><span class="map-loading-spinner"></span> Chargement de la fiche…</div>`;
  try {
    const { business, profile, photos } = await fetchBusinessBundle(entrepriseId);
    const biz = normalizeBusiness(business);
    const displayName = profile?.display_name || biz.name;
    const address = [profile?.display_address || business.adresse, profile?.display_postal_code || business.code_postal, profile?.display_city || business.ville].filter(Boolean).join(", ");
    const cover = businessMediaUrl(profile?.cover_path);
    const logo = businessMediaUrl(profile?.logo_path);
    const gallery = photos.map(p => ({...p, url:businessMediaUrl(p.storage_path)})).filter(p => p.url);
    const phone = profile?.phone?.trim();
    const whatsapp = profile?.whatsapp?.trim();
    const website = safeExternalUrl(profile?.website);
    const appointment = safeExternalUrl(profile?.appointment_url);
    const socialRows = [["instagram","fa-instagram",profile?.instagram],["facebook","fa-facebook",profile?.facebook],["tiktok","fa-tiktok",profile?.tiktok],["linkedin","fa-linkedin",profile?.linkedin]].filter(x => x[2]);
    const routeLat = Number(profile?.map_latitude ?? biz.lat);
    const routeLng = Number(profile?.map_longitude ?? biz.lng);
    const routeURL = Number.isFinite(routeLat) && Number.isFinite(routeLng) ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${routeLat},${routeLng}`)}` : null;

    content.innerHTML = `
      <div class="public-cover">${cover ? `<img src="${cover}" alt="Couverture ${escapeHtml(displayName)}">` : ""}</div>
      <div class="public-profile-body">
        <div class="public-profile-head">
          <div class="public-profile-identity">
            <div class="public-logo">${logo ? `<img src="${logo}" alt="Logo ${escapeHtml(displayName)}">` : `<i class="fa-solid fa-store"></i>`}</div>
            <div class="public-profile-title"><h2>${escapeHtml(displayName)}</h2><p>${escapeHtml(biz.activityLabel)} • ${escapeHtml(profile?.display_city || biz.city)} ${tierLabels[biz.tier] && biz.tier !== "free" ? `• ${escapeHtml(tierLabels[biz.tier])}` : ""}</p></div>
          </div>
          <div class="public-profile-actions">
            ${phone ? `<a class="public-action coral" href="tel:${escapeHtml(phone)}"><i class="fa-solid fa-phone"></i> Appeler</a>` : ""}
            ${routeURL ? `<a class="public-action primary" href="${routeURL}" target="_blank" rel="noopener"><i class="fa-solid fa-diamond-turn-right"></i> Itinéraire</a>` : ""}
            ${website ? `<a class="public-action secondary" href="${website}" target="_blank" rel="noopener"><i class="fa-solid fa-globe"></i> Site web</a>` : ""}
            ${appointment ? `<a class="public-action secondary" href="${appointment}" target="_blank" rel="noopener"><i class="fa-regular fa-calendar-check"></i> Réserver</a>` : ""}
          </div>
        </div>
        <div class="public-profile-grid">
          <div>
            ${profile?.description ? `<section class="public-section"><h3>À propos</h3><div class="public-description">${escapeHtml(profile.description)}</div></section>` : ""}
            ${gallery.length ? `<section class="public-section"><h3>Photos</h3><div class="public-gallery">${gallery.slice(0,9).map(p => `<button type="button"><img src="${p.url}" alt="${escapeHtml(p.caption || displayName)}"></button>`).join("")}</div></section>` : ""}
            ${profile?.services?.length ? `<section class="public-section"><h3>Services</h3><div class="public-service-list">${profile.services.map(s => `<span class="public-service-chip">${escapeHtml(s)}</span>`).join("")}</div></section>` : ""}
            ${(profile?.payment_methods?.length || profile?.accessibility?.length) ? `<section class="public-section"><h3>Informations pratiques</h3>${profile?.payment_methods?.length ? `<p class="public-description"><strong>Paiements :</strong> ${escapeHtml(profile.payment_methods.join(" • "))}</p>` : ""}${profile?.accessibility?.length ? `<p class="public-description" style="margin-top:8px"><strong>Accessibilité / équipements :</strong> ${escapeHtml(profile.accessibility.join(" • "))}</p>` : ""}</section>` : ""}
          </div>
          <aside>
            <section class="public-section"><h3>Contact</h3><div class="public-contact-list">
              ${address ? `<div class="public-contact-row"><i class="fa-solid fa-location-dot"></i><span>${escapeHtml(address)}</span></div>` : ""}
              ${phone ? `<div class="public-contact-row"><i class="fa-solid fa-phone"></i><a href="tel:${escapeHtml(phone)}">${escapeHtml(phone)}</a></div>` : ""}
              ${whatsapp ? `<div class="public-contact-row"><i class="fa-brands fa-whatsapp"></i><span>${escapeHtml(whatsapp)}</span></div>` : ""}
              ${profile?.public_email ? `<div class="public-contact-row"><i class="fa-regular fa-envelope"></i><a href="mailto:${escapeHtml(profile.public_email)}">${escapeHtml(profile.public_email)}</a></div>` : ""}
              ${website ? `<div class="public-contact-row"><i class="fa-solid fa-globe"></i><a href="${website}" target="_blank" rel="noopener">Site internet</a></div>` : ""}
              ${socialRows.map(([platform,icon,value]) => `<div class="public-contact-row"><i class="fa-brands ${icon}"></i><a href="${socialUrl(platform,value)}" target="_blank" rel="noopener">${escapeHtml(value)}</a></div>`).join("")}
            </div></section>
            ${profile?.opening_hours && Object.keys(profile.opening_hours).length ? `<section class="public-section"><h3>Horaires</h3><div class="public-hours">${renderHoursPublic(profile.opening_hours)}</div></section>` : ""}
            ${profile?.service_area ? `<section class="public-section"><h3>Zone desservie</h3><p class="public-description">${escapeHtml(profile.service_area)}</p></section>` : ""}
            <section class="public-section"><h3>Informations officielles</h3><div class="public-official">SIRET : ${escapeHtml(business.siret || "-")}<br>SIREN : ${escapeHtml(business.siren || "-")}<br>Activité : ${escapeHtml(biz.activityLabel)}</div></section>
          </aside>
        </div>
      </div>`;
  } catch (error) {
    console.error(error); content.innerHTML = `<div class="business-profile-loading">Impossible de charger cette fiche.</div>`;
  }
}

function buildHoursEditor(hours = {}) {
  const grid = document.getElementById("editor-hours-grid");
  grid.innerHTML = WEEK_DAYS.map(([key,label]) => {
    const d = hours[key] || { closed:true, open:"09:00", close:"18:00" };
    return `<div class="editor-hour-row" data-hour-day="${key}"><span class="editor-hour-day">${label}</span><label class="editor-hour-toggle"><input type="checkbox" class="editor-hour-open" ${d.closed ? "" : "checked"}> Ouvert</label><input type="time" class="editor-hour-start" value="${escapeHtml(d.open || "09:00")}" ${d.closed ? "disabled" : ""}><span class="editor-hour-separator">à</span><input type="time" class="editor-hour-end" value="${escapeHtml(d.close || "18:00")}" ${d.closed ? "disabled" : ""}></div>`;
  }).join("");
  grid.querySelectorAll(".editor-hour-open").forEach(box => box.addEventListener("change", () => { const row=box.closest(".editor-hour-row"); row.querySelectorAll('input[type="time"]').forEach(i => i.disabled=!box.checked); }));
}

function collectHoursEditor() {
  const result = {};
  document.querySelectorAll("[data-hour-day]").forEach(row => {
    const key=row.dataset.hourDay, opened=row.querySelector(".editor-hour-open").checked;
    result[key] = { closed:!opened, open:row.querySelector(".editor-hour-start").value || "09:00", close:row.querySelector(".editor-hour-end").value || "18:00" };
  });
  return result;
}

function renderEditorMedia() {
  const logoPreview=document.getElementById("editor-logo-preview"), coverPreview=document.getElementById("editor-cover-preview"), gallery=document.getElementById("editor-gallery-grid");
  if(!logoPreview || !coverPreview || !gallery) return;

  const logo=businessMediaUrl(currentManagedProfile?.logo_path), cover=businessMediaUrl(currentManagedProfile?.cover_path);
  logoPreview.innerHTML=logo?`<img src="${logo}" alt="Logo"><span class="media-save-badge"><i class="fa-solid fa-check"></i> Enregistré</span>`:`<i class="fa-regular fa-image"></i>`;
  coverPreview.innerHTML=cover?`<img src="${cover}" alt="Couverture"><span class="media-save-badge"><i class="fa-solid fa-check"></i> Enregistrée</span>`:`<i class="fa-regular fa-image"></i>`;

  const feedback = currentGalleryUploadFeedback || [];
  gallery.classList.toggle("gallery-empty-clickable", !currentManagedPhotos.length && !feedback.length);

  const savedHtml=currentManagedPhotos.map(p=>`
    <div class="editor-gallery-item is-saved-media">
      <img src="${businessMediaUrl(p.storage_path)}" alt="Photo">
      <span class="gallery-save-badge"><i class="fa-solid fa-check"></i> Enregistrée</span>
      <button type="button" class="editor-gallery-delete" data-delete-photo="${p.id}" data-delete-path="${escapeHtml(p.storage_path)}" aria-label="Supprimer la photo"><i class="fa-solid fa-trash"></i></button>
    </div>`).join("");

  const feedbackHtml=feedback.map(item=>{
    const preview=item.previewUrl || "";
    if(item.state === "uploading") {
      return `<div class="editor-gallery-item gallery-upload-card is-uploading" data-upload-feedback="${item.id}">
        ${preview?`<img src="${preview}" alt="Photo en cours d’envoi">`:""}
        <div class="gallery-upload-overlay"><i class="fa-solid fa-spinner fa-spin"></i><strong>Envoi en cours…</strong><span>La photo sera enregistrée automatiquement.</span></div>
      </div>`;
    }
    return `<div class="editor-gallery-item gallery-upload-card is-error" data-upload-feedback="${item.id}">
      ${preview?`<img src="${preview}" alt="Photo dont l’envoi a échoué">`:""}
      <div class="gallery-upload-overlay"><i class="fa-solid fa-triangle-exclamation"></i><strong>Échec de l’envoi</strong><span>${escapeHtml(item.error || "Impossible d’envoyer cette photo.")}</span><button type="button" class="gallery-retry-upload" data-retry-upload="${item.id}"><i class="fa-solid fa-rotate-right"></i> Réessayer</button></div>
    </div>`;
  }).join("");

  if(currentManagedPhotos.length || feedback.length) {
    gallery.innerHTML=savedHtml + feedbackHtml;
  } else {
    gallery.innerHTML=`<button type="button" class="editor-gallery-empty-add" id="editor-gallery-empty-add"><i class="fa-solid fa-images"></i><strong>Ajouter vos premières photos</strong><span>Cliquez ici pour choisir des images · elles seront enregistrées automatiquement</span></button>`;
  }

  document.getElementById("editor-gallery-empty-add")?.addEventListener("click",()=>document.getElementById("editor-gallery-files")?.click());
  gallery.querySelectorAll("[data-delete-photo]").forEach(btn=>btn.addEventListener("click",()=>deleteBusinessPhoto(btn.dataset.deletePhoto,btn.dataset.deletePath)));
  gallery.querySelectorAll("[data-retry-upload]").forEach(btn=>btn.addEventListener("click",()=>retryGalleryUpload(btn.dataset.retryUpload)));
}

async function openBusinessEditor(entrepriseId) {
  if (!currentUser) return;
  const modal=document.getElementById("business-editor-modal"), loading=document.getElementById("business-editor-loading"), form=document.getElementById("business-editor-form");
  modal.classList.add("active"); modal.setAttribute("aria-hidden","false"); loading.style.display="block"; form.style.display="none";
  try {
    const bundle=await fetchBusinessBundle(entrepriseId);
    currentManagedBusiness=bundle.business; currentManagedProfile=bundle.profile || {}; currentManagedPhotos=bundle.photos || []; currentGalleryUploadFeedback = [];
    currentManagedSubscription = await getBusinessSubscription(entrepriseId);
    document.getElementById("editor-entreprise-id").value=entrepriseId;
    document.getElementById("business-editor-title").textContent=bundle.profile?.display_name || bundle.business.enseigne || bundle.business.nom || "Gérer mon établissement";
    document.getElementById("business-editor-subtitle").textContent=`${bundle.business.ville || ""} · SIRET ${bundle.business.siret || ""}`;
    const map={"editor-display-name":"display_name","editor-service-area":"service_area","editor-description":"description","editor-phone":"phone","editor-whatsapp":"whatsapp","editor-public-email":"public_email","editor-website":"website","editor-appointment-url":"appointment_url","editor-instagram":"instagram","editor-facebook":"facebook","editor-tiktok":"tiktok","editor-linkedin":"linkedin","editor-display-address":"display_address","editor-display-postal":"display_postal_code","editor-display-city":"display_city"};
    Object.entries(map).forEach(([id,key])=>{ document.getElementById(id).value=bundle.profile?.[key] || ""; });
    document.getElementById("editor-is-published").checked=!!bundle.profile?.is_published;
    document.getElementById("editor-services").value=arrayToTextarea(bundle.profile?.services);
    document.getElementById("editor-payment-methods").value=arrayToTextarea(bundle.profile?.payment_methods);
    document.getElementById("editor-accessibility").value=arrayToTextarea(bundle.profile?.accessibility);
    buildHoursEditor(bundle.profile?.opening_hours || {});
    document.getElementById("editor-map-latitude").value = bundle.profile?.map_latitude ?? bundle.business.latitude ?? "";
    document.getElementById("editor-map-longitude").value = bundle.profile?.map_longitude ?? bundle.business.longitude ?? "";
    document.getElementById("editor-map-latitude").dataset.resetOfficial = "";
    document.getElementById("editor-official-data").innerHTML=[["Raison sociale",bundle.business.nom],["Enseigne RNE",bundle.business.enseigne],["SIRET",bundle.business.siret],["SIREN",bundle.business.siren],["Adresse officielle",[bundle.business.adresse,bundle.business.code_postal,bundle.business.ville].filter(Boolean).join(", ")],["Activité",bundle.business.classe_activite||bundle.business.section_activite||bundle.business.activite]].map(([l,v])=>`<div class="official-data-card"><span>${escapeHtml(l)}</span><strong>${escapeHtml(v||"Non renseigné")}</strong></div>`).join("");
    renderEditorMedia(); loading.style.display="none"; form.style.display="block"; switchEditorSection("identity");
    await applyManagedPlanUI();
    captureBusinessEditorSavedState();
    if (!currentManagedSubscription?.requested_plan_key) {
      setTimeout(() => openBusinessPlanModal(entrepriseId), 180);
    }
  } catch(error){ console.error(error); loading.textContent="Impossible de charger l'espace de gestion."; }
}

function switchEditorSection(section) {
  document.querySelectorAll(".editor-nav-item").forEach(b=>b.classList.toggle("active",b.dataset.editorSection===section));
  document.querySelectorAll(".editor-section").forEach(p=>p.classList.toggle("active",p.dataset.editorPanel===section));
  document.querySelector(".business-editor-main")?.scrollTo({top:0,behavior:"smooth"});
  if (section === "location") ensureEditorLocationMap();
}

document.querySelectorAll(".editor-nav-item").forEach(button=>button.addEventListener("click",()=>switchEditorSection(button.dataset.editorSection)));
document.getElementById("btn-close-business-profile")?.addEventListener("click",()=>{ const m=document.getElementById("business-profile-modal"); m.classList.remove("active"); m.setAttribute("aria-hidden","true"); });
document.getElementById("btn-close-business-editor")?.addEventListener("click",()=>{ const m=document.getElementById("business-editor-modal"); m.classList.remove("active"); m.setAttribute("aria-hidden","true"); });
document.getElementById("btn-preview-managed-business")?.addEventListener("click",()=>{ if(currentManagedBusiness){ document.getElementById("business-editor-modal").classList.remove("active"); openBusinessProfile(currentManagedBusiness.id); } });

async function uploadBusinessMedia(file, kind) {
  if (!currentManagedBusiness || !file) return null;
  const plan = await getPlanForKey(currentManagedSubscription?.plan_key || currentManagedBusiness.abonnement || "free");
  if (kind === "logo" && !plan.can_logo) throw new Error(`Le logo est disponible à partir du forfait Standard.`);
  if (kind === "cover" && !plan.can_cover) throw new Error(`La bannière personnalisée est disponible à partir du forfait Premium.`);
  if (kind === "gallery" && plan.photo_limit !== null && plan.photo_limit !== undefined && currentManagedPhotos.length >= Number(plan.photo_limit)) throw new Error(`Votre forfait ${plan.display_name} est limité à ${plan.photo_limit} photo(s).`);
  if (file.size > 10*1024*1024 || !["image/jpeg","image/png","image/webp"].includes(file.type)) throw new Error("Image invalide : JPG, PNG ou WebP, 10 Mo maximum.");
  const ext=getFileExtension(file), path=`${currentManagedBusiness.id}/${kind}/${kind}-${Date.now()}-${Math.random().toString(36).slice(2,7)}.${ext}`;
  const { error }=await supabaseClient.storage.from(BUSINESS_MEDIA_BUCKET).upload(path,file,{contentType:file.type,upsert:false});
  if(error) throw error; return path;
}

async function saveSingleMedia(kind, file) {
  if(!file) return;
  const status=document.getElementById("editor-save-status"); status.textContent="Envoi de l'image…";
  try{
    const path=await uploadBusinessMedia(file,kind);
    const field=kind==="logo"?"logo_path":"cover_path";
    const payload={entreprise_id:currentManagedBusiness.id,[field]:path};
    const {data,error}=await supabaseClient.from("business_profiles").upsert(payload,{onConflict:"entreprise_id"}).select().single();
    if(error) throw error; currentManagedProfile={...currentManagedProfile,...data}; renderEditorMedia(); showZotToast("Image enregistrée ✓","success"); refreshEditorDirtyState();
  }catch(error){console.error(error);status.textContent=error.message||"Erreur pendant l'envoi.";}
}

document.getElementById("editor-logo-file")?.addEventListener("change",e=>saveSingleMedia("logo",e.target.files?.[0]));
document.getElementById("editor-cover-file")?.addEventListener("change",e=>saveSingleMedia("cover",e.target.files?.[0]));
async function uploadOneGalleryFeedbackItem(item) {
  if(!item?.file || !currentManagedBusiness) return;
  item.state = "uploading";
  item.error = "";
  renderEditorMedia();

  try {
    const path = await uploadBusinessMedia(item.file,"gallery");
    const {data,error}=await supabaseClient.from("business_photos").insert({entreprise_id:currentManagedBusiness.id,storage_path:path,sort_order:currentManagedPhotos.length}).select().single();
    if(error) throw error;
    currentManagedPhotos.push(data);
    if(item.previewUrl) { try { URL.revokeObjectURL(item.previewUrl); } catch(_) {} }
    currentGalleryUploadFeedback = currentGalleryUploadFeedback.filter(x=>x.id!==item.id);
    renderEditorMedia();
    await applyManagedPlanUI();
    showZotToast("Photo ajoutée à votre fiche ✓","success");
    const status=document.getElementById("editor-save-status");
    if(status && getBusinessEditorSnapshot() === businessEditorSavedSnapshot) {
      status.textContent="✓ Photo enregistrée automatiquement";
      status.classList.add("is-saved");
      clearTimeout(uploadOneGalleryFeedbackItem._statusTimer);
      uploadOneGalleryFeedbackItem._statusTimer=setTimeout(()=>setEditorSaveState("clean"),1800);
    }
  } catch(error) {
    console.error(error);
    item.state = "error";
    item.error = error.message || "Impossible d’envoyer cette photo.";
    renderEditorMedia();
    showZotToast("Échec de l’envoi d’une photo","error");
  }
}

async function retryGalleryUpload(feedbackId) {
  const item=currentGalleryUploadFeedback.find(x=>String(x.id)===String(feedbackId));
  if(!item) return;
  await uploadOneGalleryFeedbackItem(item);
}

document.getElementById("editor-gallery-files")?.addEventListener("change",async e=>{
  const files=[...(e.target.files||[])];
  if(!files.length||!currentManagedBusiness)return;

  try{
    const plan = await getPlanForKey(currentManagedSubscription?.plan_key || currentManagedBusiness.abonnement || "free");
    const activeOrPending=currentManagedPhotos.length + currentGalleryUploadFeedback.filter(x=>x.state==="uploading").length;
    if (plan.photo_limit !== null && plan.photo_limit !== undefined && activeOrPending + files.length > Number(plan.photo_limit)) {
      throw new Error(`Votre forfait ${plan.display_name} permet ${plan.photo_limit} photo(s) maximum. Il vous reste ${Math.max(0, Number(plan.photo_limit)-activeOrPending)} emplacement(s).`);
    }

    const items=files.map(file=>({
      id: randomId(),
      file,
      state:"uploading",
      error:"",
      previewUrl: URL.createObjectURL(file)
    }));
    currentGalleryUploadFeedback.push(...items);
    renderEditorMedia();
    showZotToast(files.length===1?"Envoi de la photo…":"Envoi des photos…","info");
    e.target.value="";

    for(const item of items) {
      await uploadOneGalleryFeedbackItem(item);
    }
  }catch(error){
    console.error(error);
    showZotToast(error.message||"Erreur pendant l’envoi.","error");
  }
});

async function deleteBusinessPhoto(id,path){
  if(!confirm("Supprimer cette photo ?")) return;
  try {
    const {error}=await supabaseClient.from("business_photos").delete().eq("id",id);
    if(error) throw error;
    const {error:storageError}=await supabaseClient.storage.from(BUSINESS_MEDIA_BUCKET).remove([path]);
    if(storageError) console.warn("Photo supprimée de la fiche mais nettoyage Storage incomplet :",storageError);
    currentManagedPhotos=currentManagedPhotos.filter(p=>String(p.id)!==String(id));
    renderEditorMedia();
    await applyManagedPlanUI();
    showZotToast("Photo supprimée de votre fiche ✓","success");
    const status=document.getElementById("editor-save-status");
    if(status && getBusinessEditorSnapshot() === businessEditorSavedSnapshot){
      status.textContent="✓ Photo supprimée automatiquement";
      status.classList.add("is-saved");
      clearTimeout(deleteBusinessPhoto._statusTimer);
      deleteBusinessPhoto._statusTimer=setTimeout(()=>setEditorSaveState("clean"),1800);
    }
    refreshEditorDirtyState();
  } catch(error) {
    console.error(error);
    showZotToast(error.message||"Impossible de supprimer la photo.","error");
  }
}


function showZotToast(message, type="success") {
  const toast=document.getElementById("zot-toast"); if(!toast)return;
  toast.textContent=message; toast.className=`zot-toast ${type} show`;
  clearTimeout(showZotToast._timer); showZotToast._timer=setTimeout(()=>toast.classList.remove("show"),2400);
}

let businessEditorSavedSnapshot = "";
let businessEditorSaveInProgress = false;
let businessEditorSavedTimer = null;

function getBusinessEditorComparableState() {
  if (!currentManagedBusiness) return null;
  const value = id => document.getElementById(id)?.value.trim() || null;
  const latField = document.getElementById("editor-map-latitude");
  const lngField = document.getElementById("editor-map-longitude");
  const resetOfficial = latField?.dataset.resetOfficial === "1";
  const mapLat = Number(latField?.value);
  const mapLng = Number(lngField?.value);

  return {
    display_name:value("editor-display-name"),
    description:value("editor-description"),
    phone:value("editor-phone"),
    whatsapp:value("editor-whatsapp"),
    public_email:value("editor-public-email"),
    website:value("editor-website"),
    appointment_url:value("editor-appointment-url"),
    instagram:value("editor-instagram"),
    facebook:value("editor-facebook"),
    tiktok:value("editor-tiktok"),
    linkedin:value("editor-linkedin"),
    display_address:value("editor-display-address"),
    display_postal_code:value("editor-display-postal"),
    display_city:value("editor-display-city"),
    service_area:value("editor-service-area"),
    map_latitude:resetOfficial ? null : (Number.isFinite(mapLat) ? Number(mapLat.toFixed(7)) : null),
    map_longitude:resetOfficial ? null : (Number.isFinite(mapLng) ? Number(mapLng.toFixed(7)) : null),
    opening_hours:collectHoursEditor(),
    services:textareaToArray(document.getElementById("editor-services")?.value || ""),
    payment_methods:textareaToArray(document.getElementById("editor-payment-methods")?.value || ""),
    accessibility:textareaToArray(document.getElementById("editor-accessibility")?.value || ""),
    is_published:!!document.getElementById("editor-is-published")?.checked
  };
}

function getBusinessEditorSnapshot() {
  const state = getBusinessEditorComparableState();
  return state ? JSON.stringify(state) : "";
}

function setEditorSaveState(state) {
  const button=document.getElementById("btn-save-business-profile"), status=document.getElementById("editor-save-status");
  if(!button||!status)return;
  clearTimeout(businessEditorSavedTimer);
  button.classList.remove("is-saving","is-saved","is-clean");
  status.classList.remove("is-dirty","is-saved");

  if(state==="saving") {
    businessEditorSaveInProgress=true;
    button.disabled=true;
    button.classList.add("is-saving");
    button.innerHTML='<i class="fa-solid fa-spinner fa-spin"></i> Enregistrement…';
    status.textContent="Enregistrement en cours…";
  } else if(state==="saved") {
    businessEditorSaveInProgress=false;
    button.disabled=true;
    button.classList.add("is-saved");
    button.innerHTML='<i class="fa-solid fa-check"></i> Enregistré';
    status.textContent="✓ Tout est enregistré";
    status.classList.add("is-saved");
    businessEditorSavedTimer=setTimeout(()=>setEditorSaveState("clean"),1400);
  } else if(state==="dirty") {
    businessEditorSaveInProgress=false;
    button.disabled=false;
    button.innerHTML='<i class="fa-solid fa-floppy-disk"></i> Enregistrer';
    status.textContent="Modifications non enregistrées";
    status.classList.add("is-dirty");
  } else {
    businessEditorSaveInProgress=false;
    button.disabled=true;
    button.classList.add("is-clean");
    button.innerHTML='<i class="fa-solid fa-check"></i> Tout est enregistré';
    status.textContent="✓ Aucune modification à enregistrer";
    status.classList.add("is-saved");
  }
}

function captureBusinessEditorSavedState() {
  businessEditorSavedSnapshot=getBusinessEditorSnapshot();
  setEditorSaveState("clean");
}

function refreshEditorDirtyState() {
  if (businessEditorSaveInProgress || !currentManagedBusiness || !businessEditorSavedSnapshot) return;
  setEditorSaveState(getBusinessEditorSnapshot() === businessEditorSavedSnapshot ? "clean" : "dirty");
}

const businessEditorForm=document.getElementById("business-editor-form");
businessEditorForm?.addEventListener("input",e=>{ if(!e.target.matches('input[type="file"]')) refreshEditorDirtyState(); });
businessEditorForm?.addEventListener("change",e=>{ if(!e.target.matches('input[type="file"]')) refreshEditorDirtyState(); });

document.getElementById("business-editor-form")?.addEventListener("submit",async event=>{
  event.preventDefault();
  if(!currentManagedBusiness || getBusinessEditorSnapshot() === businessEditorSavedSnapshot) {
    setEditorSaveState("clean");
    return;
  }
  const button=document.getElementById("btn-save-business-profile"), status=document.getElementById("editor-save-status");
  setEditorSaveState("saving");
  const v=id=>document.getElementById(id).value.trim()||null;
  const latField=document.getElementById("editor-map-latitude"), lngField=document.getElementById("editor-map-longitude");
  const resetOfficial=latField?.dataset.resetOfficial === "1";
  const mapLat=Number(latField?.value), mapLng=Number(lngField?.value);
  const payload={entreprise_id:currentManagedBusiness.id,display_name:v("editor-display-name"),description:v("editor-description"),phone:v("editor-phone"),whatsapp:v("editor-whatsapp"),public_email:v("editor-public-email"),website:v("editor-website"),appointment_url:v("editor-appointment-url"),instagram:v("editor-instagram"),facebook:v("editor-facebook"),tiktok:v("editor-tiktok"),linkedin:v("editor-linkedin"),display_address:v("editor-display-address"),display_postal_code:v("editor-display-postal"),display_city:v("editor-display-city"),service_area:v("editor-service-area"),map_latitude:resetOfficial?null:(Number.isFinite(mapLat)?mapLat:null),map_longitude:resetOfficial?null:(Number.isFinite(mapLng)?mapLng:null),opening_hours:collectHoursEditor(),services:textareaToArray(document.getElementById("editor-services").value),payment_methods:textareaToArray(document.getElementById("editor-payment-methods").value),accessibility:textareaToArray(document.getElementById("editor-accessibility").value),is_published:document.getElementById("editor-is-published").checked};
  try{
    const checked = await validateManagedProfileAgainstPlan(payload);
    const {data,error}=await supabaseClient.from("business_profiles").upsert(checked.payload,{onConflict:"entreprise_id"}).select().single();
    if(error)throw error;
    currentManagedProfile={...currentManagedProfile,...data};
    latField.dataset.resetOfficial="";
    searchCache.clear();
    await applyManagedPlanUI();
    businessEditorSavedSnapshot=getBusinessEditorSnapshot();
    setEditorSaveState("saved");
    showZotToast("Modifications enregistrées ✓","success");
    if(!searchActive) refreshMapData().catch(error=>console.warn("Rafraîchissement carte différé :",error));
  }
  catch(error){
    console.error(error);
    businessEditorSaveInProgress=false;
    refreshEditorDirtyState();
    showZotToast(error.message||"Impossible d’enregistrer.","error");
  }
});

document.getElementById("editor-services")?.addEventListener("input", () => { if (currentManagedBusiness) applyManagedPlanUI(); });

async function loadAdminData() {
if (
!currentIsAdmin
) {
return;
}
const {
data: claims,
error: claimsError
} =
await supabaseClient
.from(
"business_claims"
)
.select(`
*,
entreprises (
id,
nom,
enseigne,
siret,
siren,
adresse,
code_postal,
ville,
activite,
classe_activite
)
`)
.order(
"created_at",
{
ascending:
false
}
);
if (
claimsError
) {
console.error(
claimsError
);
}
const {
data: newRequests,
error: newError
} =
await supabaseClient
.from(
"new_business_requests"
)
.select(
"*"
)
.order(
"created_at",
{
ascending:
false
}
);
if (
newError
) {
console.error(
newError
);
}
adminClaims =
claims ||
[];
adminNewRequests =
newRequests ||
[];
updateAdminStats();
renderAdminRequests();
}

function updateAdminStats() {
const pendingClaims =
adminClaims.filter(
item =>
[
"pending",
"under_review"
].includes(
item.status
)
);
const pendingNew =
adminNewRequests.filter(
item =>
[
"pending",
"under_review"
].includes(
item.status
)
);
document.getElementById(
"admin-pending-total"
).textContent =
pendingClaims.length
+
pendingNew.length;
document.getElementById(
"admin-claim-total"
).textContent =
pendingClaims.length;
document.getElementById(
"admin-new-total"
).textContent =
pendingNew.length;
document.getElementById(
"badge-pending-count"
).textContent =
pendingClaims.length
+
pendingNew.length;
}

function getStatusClass(
status
) {
if (
status ===
"approved"
) {
return "status-approved";
}
if (
status ===
"rejected"
) {
return "status-rejected";
}
if (
status ===
"under_review"
) {
return "status-review";
}
return "status-pending";
}

function getStatusLabel(
status
) {
return {
pending:
"En attente",
under_review:
"En cours",
approved:
"Validée",
rejected:
"Refusée"
}[status]
||
status;
}

function renderAdminRequests() {
const container =
document.getElementById(
"admin-request-list"
);
const search =
document.getElementById(
"admin-search-input"
).value.trim().toLowerCase();
let items =
[];
adminClaims.forEach(
claim => {
items.push({
type:
"claim",
raw:
claim,
id:
claim.id,
status:
claim.status,
name:
claim.entreprises?.enseigne
||
claim.entreprises?.nom
||
"Entreprise",
siret:
claim.siret,
city:
claim.entreprises?.ville
||
"",
applicant:
claim.applicant_full_name,
email:
claim.applicant_email,
created:
claim.created_at
});
}
);
adminNewRequests.forEach(
request => {
items.push({
type:
"new",
raw:
request,
id:
request.id,
status:
request.status,
name:
request.business_name,
siret:
request.siret,
city:
request.city,
applicant:
request.applicant_full_name,
email:
request.applicant_email,
created:
request.created_at
});
}
);
if (
adminCurrentView ===
"pending"
) {
items =
items.filter(
item =>
[
"pending",
"under_review"
].includes(
item.status
)
);
}
if (
adminCurrentView ===
"claims"
) {
items =
items.filter(
item =>
item.type ===
"claim"
);
}
if (
adminCurrentView ===
"new"
) {
items =
items.filter(
item =>
item.type ===
"new"
);
}
if (
adminCurrentView ===
"approved"
) {
items =
items.filter(
item =>
item.status ===
"approved"
);
}
if (
adminCurrentView ===
"rejected"
) {
items =
items.filter(
item =>
item.status ===
"rejected"
);
}
if (
search
) {
items =
items.filter(
item =>
[
item.name,
item.siret,
item.city,
item.applicant,
item.email
]
.join(
" "
)
.toLowerCase()
.includes(
search
)
);
}
if (
!items.length
) {
container.innerHTML = `
<div class="admin-empty">
Aucune demande dans cette section.
</div>
`;
return;
}
container.innerHTML =
"";
items.forEach(
item => {
const card =
document.createElement(
"div"
);
card.className =
"admin-request-card";
const icon =
item.type ===
"claim"
? "fa-user-check"
: "fa-store";
card.innerHTML = `
<div class="admin-request-type">
<i class="fa-solid ${icon}"></i>
</div>
<div>
<h3>
${escapeHtml(
item.name
)}
</h3>
<p>
${escapeHtml(
item.city
)}
· SIRET
${escapeHtml(
item.siret
)}
</p>
<span
class="
status-pill
${getStatusClass(item.status)}
"
>
${getStatusLabel(
item.status
)}
</span>
</div>
<div class="admin-request-person">
<strong>
${escapeHtml(
item.applicant
)}
</strong>
<small>
${escapeHtml(
item.email
)}
</small>
</div>
<button
type="button"
class="btn-examine"
>
Examiner
</button>
`;
card
.querySelector(
".btn-examine"
)
.addEventListener(
"click",
() =>
openAdminReview(
item
)
);
container.appendChild(
card
);
}
);
}

async function createPrivatePreview(
path
) {
if (
!path
) {
return null;
}
const {
data,
error
} =
await supabaseClient
.storage
.from(
PRIVATE_BUCKET
)
.createSignedUrl(
path,
300
);
if (
error
) {
console.error(
error
);
return null;
}
return data.signedUrl;
}

async function openAdminReview(
item
) {
currentReviewRequest =
item;
const modal =
document.getElementById(
"admin-review-modal"
);
const content =
document.getElementById(
"review-content"
);
modal.classList.add(
"active"
);
content.innerHTML = `
<div class="admin-empty">
Chargement du dossier sécurisé…
</div>
`;
if (
item.status ===
"pending"
&&
item.type ===
"claim"
) {
await supabaseClient.rpc(
"review_business_claim",
{
p_claim_id:
item.id
}
);
}
const selfieURL =
await createPrivatePreview(
item.raw.selfie_path
);
const identityURL =
await createPrivatePreview(
item.raw.identity_document_path
);
const isPDF =
item.raw.identity_document_path
?.toLowerCase()
.endsWith(
".pdf"
);
const entreprise =
item.type ===
"claim"
? item.raw.entreprises
: null;
const name =
item.type ===
"claim"
? (
entreprise?.enseigne
||
entreprise?.nom
||
"Entreprise"
)
: item.raw.business_name;
const address =
item.type ===
"claim"
? [
entreprise?.adresse,
entreprise?.code_postal,
entreprise?.ville
]
.filter(
Boolean
)
.join(
", "
)
: [
item.raw.address,
item.raw.postal_code,
item.raw.city
]
.filter(
Boolean
)
.join(
", "
);
const readOnly =
[
"approved",
"rejected"
].includes(
item.status
);
content.innerHTML = `
<p class="review-eyebrow">
${
item.type ===
"claim"
? "Demande de revendication"
: "Demande d'ajout d'établissement"
}
</p>
<h2 class="review-title">
${escapeHtml(
name
)}
</h2>
<p class="review-subtitle">
SIRET
${escapeHtml(
item.siret
)}
·
${escapeHtml(
address
)}
</p>
<div class="review-section">
<h3>
Demandeur
</h3>
<div class="review-data-grid">
<div class="review-data">
<span>
Identité déclarée
</span>
<strong>
${escapeHtml(
item.raw.applicant_full_name
)}
</strong>
</div>
<div class="review-data">
<span>
Email
</span>
<strong>
${escapeHtml(
item.raw.applicant_email
)}
</strong>
</div>
<div class="review-data">
<span>
Téléphone
</span>
<strong>
${escapeHtml(
item.raw.applicant_phone
||
"Non renseigné"
)}
</strong>
</div>
<div class="review-data">
<span>
Statut
</span>
<strong>
${getStatusLabel(
item.status
)}
</strong>
</div>
</div>
</div>
<div class="review-section">
<h3>
Vérification visuelle
</h3>
<div class="verification-preview-grid">
<div class="verification-preview">
${
selfieURL
? `
<img
src="${selfieURL}"
alt="Photo du demandeur"
>
`
: `
<div class="pdf-preview">
Photo indisponible
</div>
`
}
<div class="verification-preview-footer">
Photo du demandeur
</div>
</div>
<div class="verification-preview">
${
isPDF
? `
<div class="pdf-preview">
<div>
<i class="fa-solid fa-file-pdf"></i>
<a
href="${identityURL || "#"}"
target="_blank"
rel="noopener"
>
Ouvrir le justificatif
</a>
</div>
</div>
`
: identityURL
? `
<img
src="${identityURL}"
alt="Pièce d'identité"
>
`
: `
<div class="pdf-preview">
Document indisponible
</div>
`
}
<div class="verification-preview-footer">
Justificatif d'identité
</div>
</div>
</div>
</div>
<div class="review-section">
<h3>
Informations entreprise
</h3>
<div class="review-data-grid">
<div class="review-data">
<span>
Nom
</span>
<strong>
${escapeHtml(
name
)}
</strong>
</div>
<div class="review-data">
<span>
SIRET
</span>
<strong>
${escapeHtml(
item.siret
)}
</strong>
</div>
<div class="review-data">
<span>
Adresse
</span>
<strong>
${escapeHtml(
address
)}
</strong>
</div>
<div class="review-data">
<span>
Type
</span>
<strong>
${
item.type ===
"claim"
? "Fiche existante"
: "Nouvelle entreprise"
}
</strong>
</div>
</div>
</div>
${
!readOnly
? `
<div class="review-section">
<h3>
Checklist de vérification
</h3>
<div class="review-checklist">
<label class="review-check">
<input
type="checkbox"
class="admin-check-required"
>
Photo cohérente avec la pièce d'identité
</label>
<label class="review-check">
<input
type="checkbox"
class="admin-check-required"
>
Identité et document lisibles
</label>
<label class="review-check">
<input
type="checkbox"
class="admin-check-required"
>
Lien avec l'entreprise vérifié dans les sources officielles
</label>
</div>
<textarea
class="review-notes"
id="review-admin-notes"
placeholder="Notes internes..."
></textarea>
</div>
<div class="review-actions">
<button
type="button"
class="btn-reject-request"
id="btn-reject-current"
>
<i class="fa-solid fa-xmark"></i>
Refuser
</button>
<button
type="button"
class="btn-approve-request"
id="btn-approve-current"
>
<i class="fa-solid fa-check"></i>
Valider la demande
</button>
</div>
`
: ""
}
`;
document
.getElementById(
"btn-approve-current"
)
?.addEventListener(
"click",
approveCurrentRequest
);
document
.getElementById(
"btn-reject-current"
)
?.addEventListener(
"click",
rejectCurrentRequest
);
}

async function approveCurrentRequest() {
if (
!currentReviewRequest
) {
return;
}
const checks = [
...document.querySelectorAll(
".admin-check-required"
)
];
if (
checks.some(
checkbox =>
!checkbox.checked
)
) {
alert(
"Cochez les trois points de vérification avant de valider."
);
return;
}
const confirmed =
confirm(
"Confirmer la validation de cette demande ?"
);
if (
!confirmed
) {
return;
}
let result;
if (
currentReviewRequest.type ===
"claim"
) {
result =
await supabaseClient.rpc(
"approve_business_claim",
{
p_claim_id:
currentReviewRequest.id
}
);
}
else {
result =
await supabaseClient.rpc(
"approve_new_business_request",
{
p_request_id:
currentReviewRequest.id
}
);
}
if (
result.error
) {
alert(
result.error.message
);
return;
}
document
.getElementById(
"admin-review-modal"
)
.classList
.remove(
"active"
);
await loadAdminData();
alert(
"Demande validée."
);
}

async function rejectCurrentRequest() {
if (
!currentReviewRequest
) {
return;
}
const reason =
prompt(
"Indiquez le motif du refus. Il sera visible par le demandeur :"
);
if (
!reason
||
!reason.trim()
) {
return;
}
let result;
if (
currentReviewRequest.type ===
"claim"
) {
result =
await supabaseClient.rpc(
"reject_business_claim",
{
p_claim_id:
currentReviewRequest.id,
p_reason:
reason.trim()
}
);
}
else {
result =
await supabaseClient.rpc(
"reject_new_business_request",
{
p_request_id:
currentReviewRequest.id,
p_reason:
reason.trim()
}
);
}
if (
result.error
) {
alert(
result.error.message
);
return;
}
document
.getElementById(
"admin-review-modal"
)
.classList
.remove(
"active"
);
await loadAdminData();
alert(
"Demande refusée."
);
}

async function openAdminDashboard() {
if (
!currentIsAdmin
) {
alert(
"Accès administrateur requis."
);
return;
}
document.getElementById(
"admin-user-email"
).textContent =
currentUser.email;
document.getElementById(
"admin-modal"
).classList.add(
"active"
);
await loadAdminData();
}

document
.getElementById(
"btn-open-admin-from-account"
)
?.addEventListener(
"click",
() => {
clientModal
?.classList
.remove(
"active"
);
openAdminDashboard();
}
);

document
.getElementById(
"btn-close-admin-dashboard"
)
?.addEventListener(
"click",
() => {
document
.getElementById(
"admin-modal"
)
.classList
.remove(
"active"
);
}
);

document
.getElementById(
"btn-close-review"
)
?.addEventListener(
"click",
() => {
document
.getElementById(
"admin-review-modal"
)
.classList
.remove(
"active"
);
}
);

document
.getElementById(
"btn-admin-refresh"
)
?.addEventListener(
"click",
loadAdminData
);

document
.getElementById(
"admin-search-input"
)
?.addEventListener(
"input",
renderAdminRequests
);

document
.querySelectorAll(
"[data-admin-view]"
)
.forEach(
item => {
item.addEventListener(
"click",
event => {
event.preventDefault();
document
.querySelectorAll(
"[data-admin-view]"
)
.forEach(
link =>
link.classList.remove(
"active"
)
);
item.classList.add(
"active"
);
adminCurrentView =
item.dataset.adminView;
const titles = {
pending:
"Demandes à traiter",
claims:
"Revendications",
new:
"Nouveaux établissements",
approved:
"Demandes validées",
rejected:
"Demandes refusées"
};
document.getElementById(
"admin-view-title"
).textContent =
titles[
adminCurrentView
];
renderAdminRequests();
}
);
}
);

supabaseClient.auth.onAuthStateChange(
(
event,
session
) => {
currentUser =
session?.user
||
null;
setTimeout(
async () => {
await refreshAuthState();
},
0
);
}
);

// ============================================================
// ZOTADRESS — FILTRES MOBILES / BOTTOM SHEET
// ============================================================
function syncMobileFilterUI(preserveMobileDraft = false) {
  const desktopCity = document.getElementById("search-city");
  const desktopValue = desktopCity?.value || "";

  if (!preserveMobileDraft) {
    syncGeoScopeFromValue("mobile", desktopValue);
  }

  document.querySelectorAll("[data-mobile-category]").forEach(button => {
    button.classList.toggle("active", button.dataset.mobileCategory === activeCategory);
  });

  const categoryLabel = activeCategory === "all"
    ? "Toutes les catégories"
    : (CATEGORY_FILTERS[activeCategory]?.label || "Toutes les catégories");

  const mobileDraftValue = document.getElementById("mobile-filter-city")?.value || "";
  const summaryLocationValue = preserveMobileDraft ? mobileDraftValue : desktopValue;

  const locationLabel = summaryLocationValue
    ? getLocationFilterLabel(summaryLocationValue)
    : "Toute La Réunion";

  const summary = document.getElementById("mobile-filter-summary");
  if (summary) summary.textContent = `${locationLabel} • ${categoryLabel}`;

  const count = (summaryLocationValue ? 1 : 0) + (activeCategory !== "all" ? 1 : 0);
  const badge = document.getElementById("mobile-filter-count");

  if (badge) {
    badge.textContent = String(count);
    badge.hidden = count === 0;
  }
}

function openMobileFilters() {
  syncMobileFilterUI();
  document.getElementById("mobile-filter-sheet")?.classList.add("active");
  document.getElementById("mobile-filter-overlay")?.classList.add("active");
  document.getElementById("mobile-filter-sheet")?.setAttribute("aria-hidden", "false");
  document.getElementById("mobile-filter-overlay")?.setAttribute("aria-hidden", "false");
  document.getElementById("mobile-filter-trigger")?.setAttribute("aria-expanded", "true");
  document.body.classList.add("mobile-filter-open");
}

function closeMobileFilters() {
  closeAllZotaSelects();
  document.getElementById("mobile-filter-sheet")?.classList.remove("active");
  document.getElementById("mobile-filter-overlay")?.classList.remove("active");
  document.getElementById("mobile-filter-sheet")?.setAttribute("aria-hidden", "true");
  document.getElementById("mobile-filter-overlay")?.setAttribute("aria-hidden", "true");
  document.getElementById("mobile-filter-trigger")?.setAttribute("aria-expanded", "false");
  document.body.classList.remove("mobile-filter-open");
}

function initMobileFilters() {
  document.getElementById("mobile-filter-trigger")?.addEventListener("click", openMobileFilters);
  document.getElementById("mobile-filter-close")?.addEventListener("click", closeMobileFilters);
  document.getElementById("mobile-filter-overlay")?.addEventListener("click", closeMobileFilters);

  document.querySelectorAll("[data-mobile-category]").forEach(button => {
    button.addEventListener("click", () => {
      setActiveCategory(button.dataset.mobileCategory || "all");
      syncMobileFilterUI(true);
    });
  });

  document.getElementById("mobile-filter-reset")?.addEventListener("click", () => {
    setGeoHiddenValue("desktop", null, null);
    setGeoHiddenValue("mobile", null, null);
    renderGeoCascade("desktop");
    renderGeoCascade("mobile");
    setActiveCategory("all");
    syncMobileFilterUI();
  });

  document.getElementById("mobile-filter-apply")?.addEventListener("click", async () => {
    const mobileValue = document.getElementById("mobile-filter-city")?.value || "";
    syncGeoScopeFromValue("desktop", mobileValue);
    syncMobileFilterUI();
    closeMobileFilters();
    await runSearch();
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeAllZotaSelects();

      if (document.getElementById("mobile-filter-sheet")?.classList.contains("active")) {
        closeMobileFilters();
      }
    }
  });

  syncMobileFilterUI();
}

document.addEventListener(
"DOMContentLoaded",
async () => {
setActiveCategory(
"all"
);
await initLocationFilters();
initMobileFilters();
updateAuthIntentUI();
selectRegisterAccountType(
"client"
);
if (
hasPendingProIntent()
) {
selectRegisterAccountType(
"pro"
);
}
await refreshAuthState();
await updateCounters();
await loadDefaultSidebar();
await refreshMapData();
document
.getElementById(
"search-button"
)
?.addEventListener(
"click",
runSearch
);
document
.getElementById(
"search-query"
)
?.addEventListener(
"keydown",
event => {
if (
event.key ===
"Enter"
) {
event.preventDefault();
runSearch();
}
}
);

}
);

// ===== FIN SCRIPT.JS COMPLET — ZOTADRESS ===== //
// ===== FIN SCRIPT.JS ZOTADRESS — VERSION ABONNEMENTS =====


// ============================================================
// ZOTADRESS — INITIALISATION CATÉGORIES / LOCALISATION / CACHE
// ============================================================

document.getElementById("new-business-category")?.addEventListener("change", updateNewBusinessActivityOptions);
document.getElementById("new-business-city")?.addEventListener("change", centerNewBusinessMapOnCity);
document.getElementById("btn-center-new-business-map")?.addEventListener("click", centerNewBusinessMapOnCity);
document.getElementById("btn-reset-editor-location")?.addEventListener("click", resetEditorLocationToOfficial);

window.addEventListener("focus", async () => {
  searchCache.clear();
  if (currentUser && document.getElementById("client-modal")?.classList.contains("active")) {
    await loadMyAccountData();
  }
  if (!searchActive) await refreshMapData();
});

document.addEventListener("visibilitychange", async () => {
  if (document.visibilityState !== "visible") return;
  searchCache.clear();
});
