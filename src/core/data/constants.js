export const TOKEN_EXPIRE_DAY = 1; // in days

export const OTHER = 'other';

// MEDIA
export const BLUE_TEXT_LOGO = 'https://storage.googleapis.com/compani-main/icons/compani_texte_bleu.png';
export const DOC_EXTENSIONS = 'application/pdf';
export const CSV_EXTENSION = 'text/csv';
export const IMAGE_EXTENSIONS = 'image/jpg, image/jpeg, image/png';
export const VIDEO_EXTENSIONS = 'video/*';
export const AUDIO_EXTENSIONS = 'audio/*';

// CIVILITY
export const MR = 'mr';
export const MRS = 'mrs';
export const CIVILITY_OPTIONS = [
  { label: 'Monsieur', value: MR },
  { label: 'Madame', value: MRS },
  { label: 'Monsieur / Madame', value: 'couple' },
];

// CONTRACTS
export const CONTRACT = 'contract';

// EMAILS
export const VAEI = 'vaei';
export const START_COURSE = 'start_course';
export const MIDDLE_COURSE = 'middle_course';
export const END_COURSE = 'end_course';
export const RESEND = 'resend';
export const EMAIL_OPTIONS = [
  { label: 'VAEI', value: VAEI },
  { label: 'Début de formation', value: START_COURSE },
  { label: 'Mi-formation', value: MIDDLE_COURSE },
  { label: 'Fin de formation', value: END_COURSE },
  { label: 'Relance', value: RESEND },
  { label: 'Autre', value: OTHER },
];

// EVENTS
export const ABSENCE = 'absence';

export const EDITION = 'edition';
export const DELETION = 'deletion';
export const CREATION = 'creation';

// AVATAR
export const DEFAULT_AVATAR = 'https://storage.googleapis.com/compani-main/default_avatar.png';
export const UNKNOWN_AVATAR = 'https://storage.googleapis.com/compani-main/unknown_avatar.png';

// INTERFACE
export const VENDOR = 'vendor';
export const CLIENT = 'client';

// ROLES CLIENT
export const CLIENT_ADMIN = 'client_admin';
export const COACH = 'coach';
export const CUSTOMER = 'customer';
export const AUXILIARY = 'auxiliary';
export const HELPER = 'helper';
export const PLANNING_REFERENT = 'planning_referent';
export const AUXILIARY_WITHOUT_COMPANY = 'auxiliary_without_company';
export const TUTOR = 'tutor';

// ROLES VENDOR
export const VENDOR_ADMIN = 'vendor_admin';
export const TRAINING_ORGANISATION_MANAGER = 'training_organisation_manager';
export const TRAINER = 'trainer';

// ROLES HOLDING
export const HOLDING_ADMIN = 'holding_admin';

// TRAINER ROLES (fonction pédagogique sur une formation, distincte des rôles de permission ci-dessus)
export const VAEI_COACH = 'vaei_coach';
export const ARCHITECT = 'architect';
export const CODEV_REPRESENTATIVE = 'codev_representative';
export const TRAINER_ROLE_OPTIONS = [
  { label: 'Coach', value: VAEI_COACH },
  { label: 'Architecte de parcours', value: ARCHITECT },
  { label: 'Animateur.rice CODEV', value: CODEV_REPRESENTATIVE },
];

export const AUXILIARY_ROLES = [AUXILIARY, PLANNING_REFERENT, AUXILIARY_WITHOUT_COMPANY];
export const COACH_ROLES = [CLIENT_ADMIN, COACH];
export const ROLE_TRANSLATION = {
  [HELPER]: 'Aidant(e)',
  [AUXILIARY]: 'Auxiliaire',
  [PLANNING_REFERENT]: 'Auxiliaire',
  [AUXILIARY_WITHOUT_COMPANY]: 'Auxiliaire',
  [CLIENT_ADMIN]: 'Administrateur(rice)',
  [VENDOR_ADMIN]: 'Administrateur(rice) Vendeur',
  [COACH]: 'Coach',
  [TRAINING_ORGANISATION_MANAGER]: 'Responsable Formation',
  [TRAINER]: 'Formateur(rice)',
};

// ROLE TRANSLATION
export const ROLES_TRANSLATION = {
  [CLIENT_ADMIN]: 'Administrateur(rice)',
  [COACH]: 'Chargé(e) de formation',
};

// SUBSCRIPTIONS
export const ERP = 'erp';

// PLANNING
export const PLANNING_VIEW_START_HOUR = 0;
export const PLANNING_VIEW_END_HOUR = 23;
export const SECTOR = 'sector';

export const REQUIRED_LABEL = 'Champ requis';
export const INVALID_NUMBER = 'Nombre invalide';

// BILLING
export const BILL = 'bill';
export const TRAINER_SALARY = 'trainer_salary';

// PAYMENTS
export const DIRECT_DEBIT = 'direct_debit';
export const BANK_TRANSFER = 'bank_transfer';
export const CHECK = 'check';
export const CESU = 'cesu';
export const CASH = 'cash';
export const CREDIT = 'credit';
export const CREDIT_OPTION = { label: 'Crédit', value: CREDIT };
export const PAYMENT_OPTIONS = [
  { label: 'Prélèvement', value: DIRECT_DEBIT },
  { label: 'Virement', value: BANK_TRANSFER },
  { label: 'Chèque', value: CHECK },
  { label: 'CESU', value: CESU },
  { label: 'Espèces', value: CASH },
];
export const REFUND = 'refund';
export const PAYMENT = 'payment';
export const PAYMENT_NATURE_OPTIONS = [
  { label: 'Paiement', value: PAYMENT },
  { label: 'Remboursement', value: REFUND },
];
export const RECEIVED = 'received';
export const XML_GENERATED = 'xml_generated';
export const PENDING = 'pending';
export const CANCELLED = 'cancelled';
export const PAYMENT_STATUS_OPTIONS = [
  { label: 'Reçu', value: RECEIVED },
  { label: 'En attente', value: PENDING },
  { label: 'Fichier XML associé', value: XML_GENERATED },
  { label: 'Annulé', value: CANCELLED },
];

// PAY
export const PAY = 'pay';

// COMPANY
export const COMPANY = 'company';

// SMS
export const CONVOCATION = 'convocation';
export const REMINDER = 'reminder';
export const COURSE_SMS = 'Formation';

// COURSE
export const INTRA = 'intra';
export const INTER_B2B = 'inter_b2b';
export const INTRA_HOLDING = 'intra_holding';
export const SINGLE = 'single';
export const COURSE_TYPES = [
  { label: 'Intra', value: INTRA },
  { label: 'Inter B2B', value: INTER_B2B },
  { label: 'Intra société mère', value: INTRA_HOLDING },
  { label: 'Individuelle', value: SINGLE },
];
export const GROUP_COURSE_TYPES = COURSE_TYPES.filter(type => type.value !== SINGLE);
export const SINGLE_TYPE = [{ label: 'Individuelle', value: SINGLE }];
export const BLENDED = 'blended';
export const STRICTLY_E_LEARNING = 'strictly_e_learning';
export const FORTHCOMING = 'forthcoming';
export const IN_PROGRESS = 'inProgress';
export const COMPLETED = 'completed';
export const OPERATIONS = 'operations';
export const PEDAGOGY = 'pedagogy';
export const ARCHIVED_COURSES = 'archived_courses';
export const UNARCHIVED_COURSES = 'unarchived_courses';
export const ARCHIVED_PROGRAMS = 'archived_programs';
export const UNARCHIVED_PROGRAMS = 'unarchived_programs';
export const MONTHLY = 'monthly';
export const GLOBAL = 'global';
export const CERTIFICATE_GENERATION_MODE = [{ label: 'Mensuel', value: MONTHLY }, { label: 'Global', value: GLOBAL }];
export const INTERRUPTED_COURSES = 'interrupted_course';
export const NO_HOLDING = 'no_holding';

// SUBPROGRAM
export const PUBLISHED = 'published';
export const ARCHIVED_SUBPROGRAMS = 'archived_subprograms';
export const UNARCHIVED_SUBPROGRAMS = 'unarchived_subprograms';
export const ALL_SUBPROGRAMS = 'all_subprograms';
export const SUBPROGRAM_STATUS_OPTIONS = [
  { label: 'Sous-programmes non-archivés', value: UNARCHIVED_SUBPROGRAMS },
  { label: 'Sous-programmes archivés', value: ARCHIVED_SUBPROGRAMS },
  { label: 'Tous les sous-programmes', value: ALL_SUBPROGRAMS },
];

// STEP
export const E_LEARNING = 'e_learning';
export const ON_SITE = 'on_site';
export const REMOTE = 'remote';
export const STEP_TYPES = [
  { label: 'eLearning', value: E_LEARNING },
  { label: 'présentiel', value: ON_SITE },
  { label: 'distanciel', value: REMOTE },
];
export const REUSE_STEP = 'reuse_step';
export const CREATE_STEP = 'create_step';
export const STEP_ATTACHEMENT_OPTIONS = [
  { label: 'Créer', value: CREATE_STEP },
  { label: 'Réutiliser', value: REUSE_STEP },
];

// ACTIVITY
export const LESSON = 'lesson';
export const QUIZ = 'quiz';
export const SHARING_EXPERIENCE = 'sharing_experience';
export const VIDEO = 'video';
export const ACTIVITY_TYPES = [
  { label: 'Cours', value: LESSON },
  { label: 'Quiz', value: QUIZ },
  { label: 'Témoignage', value: SHARING_EXPERIENCE },
  { label: 'Vidéo', value: VIDEO },
];

// QUESTIONNAIRE
export const QUESTIONNAIRE = 'questionnaire';
export const VALIDATE = 'validate';
export const ADJUST = 'adjust';

// E-LEARNING CARDS
export const TRANSITION = 'transition';
export const TITLE_TEXT_MEDIA = 'title_text_media';
export const TITLE_TEXT = 'title_text';
export const TEXT_MEDIA = 'text_media';
export const FLASHCARD = 'flashcard';
export const FILL_THE_GAPS = 'fill_the_gaps';
export const MULTIPLE_CHOICE_QUESTION = 'multiple_choice_question';
export const SINGLE_CHOICE_QUESTION = 'single_choice_question';
export const ORDER_THE_SEQUENCE = 'order_the_sequence';
export const OPEN_QUESTION = 'open_question';
export const SURVEY = 'survey';
export const QUESTION_ANSWER = 'question_answer';
export const CARD_TEMPLATES = [
  { label: 'Transition', value: TRANSITION, type: LESSON },
  { label: 'Titre Texte Média', value: TITLE_TEXT_MEDIA, type: LESSON },
  { label: 'Titre Texte', value: TITLE_TEXT, type: LESSON },
  { label: 'Texte Média', value: TEXT_MEDIA, type: LESSON },
  { label: 'Flashcard', value: FLASHCARD, type: LESSON },
  { label: 'Texte à trou', value: FILL_THE_GAPS, type: QUIZ },
  { label: 'QCM', value: MULTIPLE_CHOICE_QUESTION, type: QUIZ },
  { label: 'QCU', value: SINGLE_CHOICE_QUESTION, type: QUIZ },
  { label: 'Mettre dans l\'ordre', value: ORDER_THE_SEQUENCE, type: QUIZ },
  { label: 'Question ouverte', value: OPEN_QUESTION, type: QUESTIONNAIRE },
  { label: 'Sondage', value: SURVEY, type: QUESTIONNAIRE },
  { label: 'Question\t&\tRéponse', value: QUESTION_ANSWER, type: QUESTIONNAIRE },
];

export const CHOICE_QUESTION_MAX_ANSWERS_COUNT = 4;
export const CHOICE_QUESTION_MIN_ANSWERS_COUNT = 2;
export const FILL_THE_GAPS_MIN_ANSWERS_COUNT = 3;
export const FILL_THE_GAPS_MAX_ANSWERS_COUNT = 8;
export const FILL_THE_GAPS_MAX_GAPS_COUNT = 2;
export const QUESTION_OR_TITLE_MAX_LENGTH = 170;
export const ASSISTANT_TITLE_MIN_LENGTH = 3;
export const ASSISTANT_TITLE_MAX_LENGTH = 100;
export const ASSISTANT_QUESTION_MIN_LENGTH = 3;
export const ASSISTANT_QUESTION_MAX_LENGTH = 500;
export const QC_ANSWER_MAX_LENGTH = 70;
export const GAP_ANSWER_MAX_LENGTH = 15;
export const QUESTION_ANSWER_MIN_ANSWERS_COUNT = 2;
export const QUESTION_ANSWER_MAX_ANSWERS_COUNT = 4;
export const FLASHCARD_TEXT_MAX_LENGTH = 450;

// PUBLISHED_DOT
export const PUBLISHED_DOT_ACTIVE = 'active';
export const PUBLISHED_DOT_WARNING = 'warning';

// COURSE HISTORY
export const SLOT_CREATION = 'slot_creation';
export const SLOT_DELETION = 'slot_deletion';
export const SLOT_EDITION = 'slot_edition';
export const TRAINEE_ADDITION = 'trainee_addition';
export const TRAINEE_DELETION = 'trainee_deletion';
export const ESTIMATED_START_DATE_EDITION = 'estimated_start_date_edition';
export const COMPANY_ADDITION = 'company_addition';
export const COMPANY_DELETION = 'company_deletion';
export const TRAINER_ADDITION = 'trainer_addition';
export const TRAINER_DELETION = 'trainer_deletion';
export const TRAINER_ROLE_UPDATE = 'trainer_role_update';
export const COURSE_INTERRUPTION = 'course_interruption';
export const COURSE_RESTART = 'course_restart';
export const COURSE_INTERRUPTION_ADDITION = 'course_interruption_addition';
export const COURSE_INTERRUPTION_EDITION = 'course_interruption_edition';
export const COURSE_INTERRUPTION_DELETION = 'course_interruption_deletion';
export const SLOT_RESTRICTION = 'slot_restriction';
export const STUDY_TRACK_EDITION = 'study_track_edition';

// MEDIA UPLOAD
export const UPLOAD_IMAGE = 'image';
export const UPLOAD_VIDEO = 'video';
export const UPLOAD_AUDIO = 'audio';
export const UPLOAD_EXTENSION_OPTIONS = [
  { label: 'Image', value: UPLOAD_IMAGE },
  { label: 'Video', value: UPLOAD_VIDEO },
  { label: 'Audio', value: UPLOAD_AUDIO },
];

// TEMPLATE UPLOAD
export const UPLOAD_TEMPLATE_EXTENSIONS = '.docx,.doc';

// ACCESS RULES
export const FREE_ACCESS = 'free';
export const RESTRICTED_ACCESS = 'restricted';
export const ACCESS_OPTIONS = [
  { label: 'Libre accès', value: FREE_ACCESS },
  { label: 'Choisir des structures', value: RESTRICTED_ACCESS },
];

// ORIGIN
export const WEBAPP = 'webapp';

// FORMAT
export const PDF = 'pdf';
export const ALL_PDF = 'all_pdf';
export const ALL_WORD = 'all_word';

// TYPE
export const CUSTOM = 'custom';
export const OFFICIAL = 'official';

// Email
export const TRAINEE = 'trainee';

// STUDY TRACK
export const DEFAULT_STUDY_TRACK_MONTHS = 12;
export const MAX_STUDY_TRACK_MONTHS = 36;
export const MILESTONE_TARGET_OPTIONS = [
  { label: 'Apprenant·e', value: TRAINEE },
  { label: 'Coach', value: VAEI_COACH },
  { label: 'Tuteur·rice', value: TUTOR },
  { label: 'Architecte de parcours', value: ARCHITECT },
  { label: 'Animateur.rice CODEV', value: CODEV_REPRESENTATIVE },
];
export const STEP_TARGET_OPTIONS = MILESTONE_TARGET_OPTIONS.filter(option => option.value !== TRAINEE);

// QUESTIONNAIRE
export const EXPECTATIONS = 'expectations';
export const END_OF_COURSE = 'end_of_course';
export const SELF_POSITIONNING = 'self_positionning';
export const DRAFT = 'draft';
export const ARCHIVED = 'archived';
export const QUESTIONNAIRE_TYPES = {
  [EXPECTATIONS]: 'Recueil des attentes',
  [END_OF_COURSE]: 'Fin de formation',
  [SELF_POSITIONNING]: 'Auto-positionnement',
};
export const REVIEW = 'review';

// EXPORTS
export const SERVICE = 'service';
export const SUBSCRIPTION = 'subscription';
export const FUNDING = 'funding';
export const RUP = 'rup';
export const REFERENT = 'referent';
export const WORKING_EVENT = 'working_event';
export const TRANSPORT = 'transport';
export const EXPORT_TYPES = [
  { label: 'Services', value: SERVICE },
  { label: 'Souscriptions', value: SUBSCRIPTION },
  { label: 'Financements', value: FUNDING },
  { label: 'Auxiliaires', value: AUXILIARY },
  { label: 'Bénéficiaires', value: CUSTOMER },
  { label: 'Aidants', value: HELPER },
  { label: 'Equipes', value: SECTOR },
  { label: 'Registre unique du personnel', value: RUP },
  { label: 'Référents bénéficiaire', value: REFERENT },
];
export const EXPORT_HISTORY_TYPES = [
  { label: 'Interventions et heures internes', value: WORKING_EVENT },
  { label: 'Factures et avoirs', value: BILL },
  { label: 'Paiements et remboursements', value: PAYMENT },
  { label: 'Absences', value: ABSENCE },
  { label: 'Paies et soldes tout compte', value: PAY },
  { label: 'Contrats', value: CONTRACT },
  { label: 'Transports', value: TRANSPORT },
];
export const COURSE = 'course';
export const SINGLE_COURSE = 'single_course';
export const COURSE_SLOT = 'course_slot';
export const SINGLE_COURSE_SLOT = 'single_course_slot';
export const COURSE_BILL = 'course_bill';
export const COURSE_PAYMENT = 'course_payment';
export const TRAINER_PAYMENT = 'trainer_payment';
export const DRAFT_COURSE_BILL = 'draft_course_bill';
export const VENDOR_EXPORT_HISTORY_TYPES = [
  { label: 'Formations de groupe', value: COURSE },
  { label: 'Formations individuelles', value: SINGLE_COURSE },
  { label: 'Créneaux de formation de groupe', value: COURSE_SLOT },
  { label: 'Créneaux de formation individuelle', value: SINGLE_COURSE_SLOT },
  { label: 'Questionnaires de satisfaction', value: END_OF_COURSE },
  { label: 'Factures et avoirs', value: COURSE_BILL },
  { label: 'Factures à venir', value: DRAFT_COURSE_BILL },
  { label: 'Paiements et remboursements clients', value: COURSE_PAYMENT },
  { label: 'Paiements intervenants', value: TRAINER_PAYMENT },
  { label: 'Questionnaires d\'auto-positionnement par groupe', value: SELF_POSITIONNING },

];

// COURSE_BILLS
export const LIST = 'list';
export const BALANCE = 'balance';
export const DASHBOARD = 'dashboard';
export const FUNDING_ORGANISATION = 'funding_organisation';
export const GROUP = 'group';
export const COUNT_UNIT = { [GROUP]: 'groupe', [TRAINEE]: 'stagiaire' };

// KANBAN COURSE FILTERS
export const WITHOUT_TRAINER = 'without_trainer';
export const WITHOUT_SALES_REPRESENTATIVE = 'without_sales_representative';

// END_TO_END TESTS
export const AUTHENTICATION = 'authentication';

// DATE AND DURATION UNITS
export const YEAR = 'year';
export const QUARTER = 'quarter';
export const MONTH = 'month';
export const WEEK = 'week';
export const DAY = 'day';
export const HOUR = 'hour';
export const MINUTE = 'minute';
export const SECOND = 'second';
export const MILLISECOND = 'millisecond';
export const MORNING = 'morning';
export const AFTERNOON = 'afternoon';
export const WHOLE_DAY = 'whole_day';

// COMPANIDURATION
export const PT0S = 'PT0S';

// COMPANIDURATION FORMATS
export const LONG_DURATION_H_MM = 'h\'h\' mm\'min\'';
export const SHORT_DURATION_H_MM = 'h\'h\'mm';

// COMPANIDATE FORMATS
export const DD_MM_YYYY = 'dd/LL/yyyy';
export const DD_MM = 'dd/LL';
export const MM_YYYY = 'LL-yyyy';
export const HHhMM = 'HH\'h\'mm';
export const DAY_MONTH_YEAR = 'DDD';
export const HH_MM = 'T';
export const MONTH_SHORT = 'LLL';
export const MONTH_SHORT_YYYY = 'LLL yyyy';
export const DAY_OF_MONTH = 'd';
export const DAY_OF_WEEK_SHORT = 'ccc';

// LEARNERS
export const DIRECTORY = 'directory';

// BUTTONS TYPES
export const FLOATING = 'floating';
export const MODAL = 'modal';

// QUESTIONNAIRE CARD NAVIGATION
export const DECREMENT = 'decrement';
export const INCREMENT = 'increment';
export const GO_TO_CARD = 'go_to_card';
export const START_CARD_INDEX = -1;

// OPTION GROUP TYPE
export const CHECKBOX = 'checkbox';
export const RADIO = 'radio';

// TRAINER MISSION CREATION METHOD TYPES
export const UPLOAD = 'upload';
export const GENERATION = 'generation';
export const CREATION_METHOD_OPTIONS = [
  { label: 'Téléverser', value: UPLOAD },
  { label: 'Générer', value: GENERATION },
];

// Exports
export const YES = 'Oui';
export const NO = 'Non';
export const NO_DATA = 'Aucune donnée';

// MULTIPLE COURSE BILL CREATION MODES
export const MANUAL = 'manual';
export const PAYMENT_PLAN = 'paymentPlan';
export const HOURLY_PAYMENT_PLAN = 'hourlyPaymentPlan';

// COURSE SLOT STATUS
export const PRESENT = 'present';
export const MISSING = 'missing';
export const NOT_INVOICED = 'not_invoiced';
export const INVOICED = 'invoiced';
export const PAID = 'paid';
export const PARTIALLY_INVOICED = 'partially_invoiced';
export const TRAINER_COURSE_BILLING_STATUS = {
  [NOT_INVOICED]: 'Non facturé',
  [PARTIALLY_INVOICED]: 'Partiellement facturé',
  [INVOICED]: 'Facturé',
  [PAID]: 'Réglé',
};
export const SLOT_STATUS = { [NOT_INVOICED]: 'Non facturé', [INVOICED]: 'Facturé', [PAID]: 'Réglé' };
export const TRAINER_PAYMENT_STATUS_OPTIONS = [
  { label: 'En attente', value: PENDING },
  { label: 'Fichier XML associé', value: XML_GENERATED },
  { label: 'Réglé', value: PAID },
];

// SLOT ATTENDANCE STATUS
export const TO_PLAN = 'to_plan';
export const UPCOMING = 'upcoming';
export const NOT_SIGNED = 'not_signed';
export const PARTIALLY_SIGNED = 'partially_signed';
export const SIGNED_WITHOUT_SHEET = 'signed_without_sheet';
export const AWAITING_SIGNATURE = 'awaiting_signature';
export const SIGNED = 'signed';
export const SLOT_ATTENDANCE_STATUS = {
  [TO_PLAN]: { label: 'À programmer', class: 'bg-copper-grey-100 text-copper-grey-700' },
  [UPCOMING]: { label: 'À venir', class: 'bg-copper-100 text-copper-500' },
  [NOT_SIGNED]: { label: 'Non émargé', class: 'bg-orange-500 text-white' },
  [PARTIALLY_SIGNED]: { label: 'Partiellement émargé', class: 'bg-yellow-200 text-copper-grey-700' },
  [SIGNED_WITHOUT_SHEET]: {
    label: 'Émargé · sans feuille d\'émargement',
    class: 'bg-yellow-200 text-copper-grey-700',
    tooltip: 'L\'intervenant.e doit faire la demande d\'émargement depuis l\'application mobile.',
  },
  [AWAITING_SIGNATURE]: { label: 'En attente de signature', class: 'bg-yellow-200 text-copper-grey-700' },
  [SIGNED]: { label: 'Émargé', class: 'bg-green-100 text-copper-grey-800' },
};
export const SLOT_STATUSES_TO_REGULARIZE = [NOT_SIGNED, PARTIALLY_SIGNED, SIGNED_WITHOUT_SHEET, AWAITING_SIGNATURE];
export const SIGNED_SLOT_STATUSES = [SIGNED, SIGNED_WITHOUT_SHEET, AWAITING_SIGNATURE];

// SLOTS TABLES
export const SLOTS_TO_HANDLE_TABLE = 'slots_to_handle_table';
export const OTHER_SLOTS_TABLE = 'other_slots_table';
