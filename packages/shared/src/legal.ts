/**
 * CGU et politique de confidentialité, partagées par l'app (écrans « légal ») et
 * l'API (pages publiques /legal/:doc, dont les stores ont besoin d'une URL).
 * Les champs entre crochets sont à compléter par l'éditeur avant la sortie.
 */

export interface LegalSection {
  title: string;
  paragraphs: readonly string[];
}

export interface LegalDoc {
  id: LegalDocId;
  title: string;
  /** Date de dernière mise à jour, 'YYYY-MM-DD'. */
  updated: string;
  intro: string;
  sections: readonly LegalSection[];
}

export const LEGAL_DOC_IDS = ['cgu', 'confidentialite'] as const;
export type LegalDocId = (typeof LEGAL_DOC_IDS)[number];

export function isLegalDocId(value: unknown): value is LegalDocId {
  return typeof value === 'string' && (LEGAL_DOC_IDS as readonly string[]).includes(value);
}

/** Éditeur de l'application : à compléter avant la publication. */
export const LEGAL_PUBLISHER = {
  name: '[Nom ou raison sociale de l’éditeur]',
  address: '[Adresse postale]',
  contact: '[Adresse email de contact]',
  host: 'Scaleway SAS, 8 rue de la Ville l’Évêque, 75008 Paris, France',
} as const;

const P = LEGAL_PUBLISHER;
const UPDATED = '2026-12-08';

export const LEGAL_DOCS: Readonly<Record<LegalDocId, LegalDoc>> = {
  cgu: {
    id: 'cgu',
    title: 'Conditions générales d’utilisation',
    updated: UPDATED,
    intro:
      'Ces conditions encadrent l’utilisation de l’application Telos. En créant un compte, tu les acceptes.',
    sections: [
      {
        title: '1. Éditeur',
        paragraphs: [
          `Telos est édité par ${P.name}, ${P.address}. Contact : ${P.contact}.`,
          `Hébergement : ${P.host}.`,
        ],
      },
      {
        title: '2. Le service',
        paragraphs: [
          'Telos permet de se fixer des objectifs pour l’année, le mois et le jour, de noter son humeur chaque soir, de faire un bilan mensuel et d’être accompagné par un compagnon qui envoie des rappels.',
          'Telos est un outil d’organisation personnelle. Ce n’est ni un dispositif médical ni un service de suivi psychologique : il ne remplace pas l’avis d’un professionnel de santé.',
        ],
      },
      {
        title: '3. Compte',
        paragraphs: [
          'Un compte est nécessaire pour sauvegarder tes données. Tu dois avoir au moins 15 ans, ou l’accord d’un parent.',
          'Tu es responsable de la confidentialité de ton mot de passe. Signale-nous tout usage de ton compte que tu n’as pas autorisé.',
          'Tu peux supprimer ton compte à tout moment depuis le Profil : toutes tes données sont alors effacées définitivement.',
        ],
      },
      {
        title: '4. Ton contenu',
        paragraphs: [
          'Tes objectifs, humeurs, notes et bilans t’appartiennent. Tu nous autorises seulement à les stocker et à les traiter pour faire fonctionner le service.',
          'Tu peux exporter toutes tes données à tout moment depuis le Profil.',
        ],
      },
      {
        title: '5. Bon usage',
        paragraphs: [
          'Tu t’engages à ne pas perturber le service (tentatives d’intrusion, envoi automatisé massif de requêtes, contournement des limites techniques) ni à l’utiliser à des fins illégales.',
          'En cas de manquement, nous pouvons suspendre le compte concerné, après t’avoir prévenu sauf urgence.',
        ],
      },
      {
        title: '6. Offre et prix',
        paragraphs: [
          'Telos est proposé gratuitement. Si des fonctionnalités payantes sont ajoutées, leurs prix et conditions seront présentés avant tout achat, qui passera par l’App Store ou Google Play.',
        ],
      },
      {
        title: '7. Disponibilité et responsabilité',
        paragraphs: [
          'Nous faisons notre possible pour que Telos fonctionne en continu, sans pouvoir le garantir : des interruptions pour maintenance ou des incidents peuvent arriver.',
          'Nous ne sommes pas responsables des décisions que tu prends sur la base de l’application, ni des pertes indirectes. Rien dans ces conditions ne limite les droits que la loi te garantit en tant que consommateur.',
        ],
      },
      {
        title: '8. Évolution des conditions',
        paragraphs: [
          'Ces conditions peuvent évoluer. En cas de changement important, tu seras prévenu dans l’application avant son entrée en vigueur.',
        ],
      },
      {
        title: '9. Droit applicable',
        paragraphs: [
          'Ces conditions sont soumises au droit français. En cas de litige, contacte-nous d’abord pour trouver une solution amiable ; tu peux aussi recourir gratuitement à un médiateur de la consommation ou à la plateforme européenne de règlement en ligne des litiges.',
        ],
      },
    ],
  },
  confidentialite: {
    id: 'confidentialite',
    title: 'Politique de confidentialité',
    updated: UPDATED,
    intro:
      'Telos garde tes données en France, ne les vend pas et ne les utilise pas pour de la publicité. Voici le détail.',
    sections: [
      {
        title: '1. Responsable du traitement',
        paragraphs: [`${P.name}, ${P.address}. Contact pour toute question : ${P.contact}.`],
      },
      {
        title: '2. Données collectées',
        paragraphs: [
          'Compte : email, prénom (facultatif), mot de passe chiffré (jamais lisible), compagnon et réglages (thème, horaires des rappels, fuseau horaire).',
          'Contenu : tes objectifs, tes humeurs du soir et leurs notes, tes bilans mensuels.',
          'Connexion avec Google ou Apple : l’identifiant fourni par le service et ton email (Apple peut le masquer).',
          'Notifications : l’identifiant de ton téléphone pour les notifications push, si tu les actives.',
          'Saisie vocale : l’enregistrement est envoyé pour être transcrit puis analysé, et n’est jamais conservé. Seul le résultat que tu valides est enregistré.',
          'Nous ne collectons ni ta position, ni tes contacts, ni de données publicitaires.',
        ],
      },
      {
        title: '3. Humeurs : des données sensibles',
        paragraphs: [
          'Ton humeur et tes notes peuvent révéler des informations sur ta santé. Nous les traitons uniquement pour te les afficher (grille de l’année, corrélations, bilan annuel), avec ton consentement explicite, donné en créant ton compte. Tu peux le retirer à tout moment en supprimant tes données ou ton compte.',
        ],
      },
      {
        title: '4. Pourquoi et sur quelle base',
        paragraphs: [
          'Fournir le service (exécution du contrat) : compte, objectifs, bilans, rappels.',
          'Données d’humeur : ton consentement explicite.',
          'Sécurité (limitation des tentatives de connexion, journaux techniques) : notre intérêt légitime à protéger le service.',
          'Les corrélations et le bilan annuel sont calculés sur ton téléphone.',
        ],
      },
      {
        title: '5. Durée de conservation',
        paragraphs: [
          'Tes données sont conservées tant que ton compte existe et effacées dès que tu le supprimes.',
          'Un code de réinitialisation du mot de passe expire au bout de 15 minutes. Les sessions de connexion expirent au bout de 30 jours sans utilisation.',
        ],
      },
      {
        title: '6. Qui les traite',
        paragraphs: [
          'Scaleway (France) : hébergement de l’API, envoi des emails, transcription et analyse de la saisie vocale.',
          'MongoDB Atlas (centre de données à Paris) : base de données.',
          'Google (Firebase Cloud Messaging) et Apple (APNs) : acheminement des notifications push, si tu les actives.',
          'Google et Apple : vérification de ton identité si tu te connectes avec eux.',
          'Ces prestataires agissent sur nos instructions et ne peuvent pas utiliser tes données pour leur propre compte. Tes données sont stockées dans l’Union européenne.',
        ],
      },
      {
        title: '7. Tes droits',
        paragraphs: [
          'Tu peux accéder à tes données, les corriger, les exporter (Profil → Exporter mes données), les effacer (Profil → Supprimer mon compte), t’opposer à un traitement ou en demander la limitation.',
          `Pour toute demande : ${P.contact}. Nous répondons sous un mois.`,
          'Tu peux aussi adresser une réclamation à la CNIL (www.cnil.fr).',
        ],
      },
      {
        title: '8. Sécurité',
        paragraphs: [
          'Les échanges sont chiffrés (HTTPS), les mots de passe et les codes sont hachés, et chacun n’accède qu’à ses propres données. Sur le téléphone, la clé de session est gardée dans le trousseau sécurisé du système.',
        ],
      },
      {
        title: '9. Mises à jour',
        paragraphs: [
          'Cette politique peut évoluer ; la date de mise à jour figure en haut. En cas de changement important, tu seras prévenu dans l’application.',
        ],
      },
    ],
  },
};
