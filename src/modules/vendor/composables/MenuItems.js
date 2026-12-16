import { computed, ref } from 'vue';

export const useMenuItems = (isAdmin, isTrainer, isProgramEditor, isCourseTrainer, isVendorAdmin) => {
  const adminActiveRoutes = ref({
    management: { open: true },
    users: { open: false },
    pedagogy: { open: false },
    exports: { open: false },
    facturation: { open: false },
  });

  const trainerActiveRoutes = ref({
    administrative: { open: false },
    management: { open: true },
    pedagogy: { open: false },
    billing: { open: false },
  });

  const adminRoutes = computed(() => [
    {
      ref: 'management',
      label: 'Gestion',
      children: [
        { name: 'ni management blended courses', icon: 'mdi-human-male-board', label: 'Formations de groupe' },
        { name: 'ni management single courses', icon: 'mdi-numeric-1-box', label: 'Formations individuelles' },
        { name: 'ni management elearning courses', icon: 'stay_primary_portrait', label: 'Formations eLearning' },
      ],
    },
    {
      ref: 'users',
      label: 'Entités',
      children: [
        { name: 'ni users holdings', icon: 'account_balance', label: 'Sociétés mères' },
        { name: 'ni users companies', icon: 'apartment', label: 'Structures' },
        { name: 'ni users trainers', icon: 'school', label: 'Formateurs' },
        { name: 'ni users learners', icon: 'contacts', label: 'Tous les utilisateurs' },
      ],
    },
    {
      ref: 'pedagogy',
      label: 'Pédagogie',
      children: [
        { name: 'ni pedagogy programs', icon: 'view_headline', label: 'Catalogue' },
        { name: 'ni pedagogy categories', icon: 'category', label: 'Catégories' },
        { name: 'ni pedagogy questionnaires', icon: 'assessment', label: 'Questionnaires' },
        { name: 'ni pedagogy questionnaire answers', icon: 'question_answer', label: 'Réponses questionnaires' },
      ],
    },
    {
      ref: 'exports',
      label: 'Exports',
      children: [
        { name: 'ni exports history vendor', icon: 'history', label: 'Historique' },
        ...isVendorAdmin.value
          ? [{ name: 'ni assistant', icon: 'mdi-message-question-outline', label: 'Génération d\'export IA' }]
          : [],
      ],
    },
    {
      ref: 'facturation',
      label: 'Facturation',
      children: [
        ...isVendorAdmin.value ? [{ name: 'ni billing config', icon: 'settings', label: 'Configuration' }] : [],
        {
          name: 'ni billing completion certificates',
          icon: 'picture_as_pdf',
          label: 'Certificats réalisation mensuels',
        },
        { name: 'ni billing dashboard', icon: 'credit_card', label: 'A facturer' },
        { name: 'ni billing directory', icon: 'receipt', label: 'Factures clients' },
        { name: 'ni billing payments', icon: 'mdi-bank', label: 'Paiements clients' },
        { name: 'ni billing trainers payments', icon: 'mdi-account-cash-outline', label: 'Paiements intervenants' },
        {
          name: 'ni billing trainers follow up',
          icon: 'mdi-account-arrow-right-outline',
          label: 'Facturation intervenants',
        },
      ],
    },
  ]);

  const activeRoutes = computed(() => {
    if (isAdmin.value) return adminActiveRoutes.value;
    if (isTrainer.value) return trainerActiveRoutes.value;
    return {};
  });

  const trainerRoutes = computed(() => [
    {
      ref: 'management',
      label: 'Gestion',
      children: [{ name: 'trainers courses', icon: 'mdi-human-male-board', label: 'Formations' }],
    },
    {
      ref: 'administrative',
      label: 'Administration',
      children: [
        { name: 'trainers info', icon: 'person', label: 'Infos personnelles' },
        { name: 'trainers contracts', icon: 'description', label: 'Ordres de mission' },
      ],
    },
    ...isCourseTrainer.value
      ? [{
        ref: 'billing',
        label: 'Facturation',
        children: [
          { name: 'trainers billing', icon: 'mdi-account-arrow-right-outline', label: 'Facturer' },
          { name: 'trainers billing history', icon: 'history', label: 'Historique' },
        ],
      }]
      : [],
    ...isProgramEditor.value
      ? [{
        ref: 'pedagogy',
        label: 'Pédagogie',
        children: [{ name: 'ni pedagogy programs', icon: 'view_headline', label: 'Catalogue' }],
      }]
      : [],
  ]);

  const routes = computed(() => {
    if (isAdmin.value) return adminRoutes.value;
    if (isTrainer.value) return trainerRoutes.value;
    return [];
  });

  return {
    // Data
    adminActiveRoutes,
    trainerActiveRoutes,
    adminRoutes,
    // Computed
    routes,
    activeRoutes,
    trainerRoutes,
  };
};
