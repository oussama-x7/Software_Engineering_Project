import type { Brand, CandidateApplication, CompanyBrand, DashboardStat, FeaturedCompany, Job, PipelineStage } from '../types'

export const jobs: Job[] = [
  { title: 'Développeur Full-Stack', company: 'Atlas Tech Alger', place: 'Alger', type: 'CDI', salary: '120 000 – 160 000 DA', age: 'Il y a 2 jours', mark: 'AT' },
  { title: 'Responsable Logistique', company: 'Sahara Logistics', place: 'Oran', type: 'CDI', salary: '140 000 – 180 000 DA', age: 'Il y a 4 jours', mark: 'SL' },
  { title: 'Comptable senior', company: 'Tassili Foods', place: 'Sétif', type: 'CDD', salary: '95 000 – 120 000 DA', age: 'Il y a 5 jours', mark: 'TF' },
  { title: 'Ingénieur Génie Civil', company: 'Atlas Construction', place: 'Béjaïa', type: 'CDI', salary: '150 000 DA / mois', age: 'Hier', mark: 'AC' },
]

export const companyBranding: Record<Brand, CompanyBrand> = {
  atlas:{name:'Atlas Tech Alger',logo:'ATLAS/TECH',tag:'L’avenir numérique se construit ici.',copy:'Rejoignez l’équipe qui imagine les produits technologiques de demain, depuis Alger.',cta:'Explorer nos opportunités',image:'https://images.unsplash.com/photo-1605692024639-04377ef2fd90?auto=format&fit=crop&w=1600&q=85'},
  tassili:{name:'Tassili Foods',logo:'Tassili Foods',tag:'Le goût de grandir ensemble.',copy:'Des produits aimés par les familles algériennes. Des métiers qui nourrissent vos ambitions.',cta:'Découvrir nos métiers',image:'https://images.unsplash.com/photo-1702966600106-a964e69b0b5e?auto=format&fit=crop&w=1600&q=85'},
  bank:{name:'Banque El Djazair',logo:'BE◇D',tag:'Bâtir la confiance. Révéler les talents.',copy:'Rejoignez une institution engagée dans l’avenir économique de l’Algérie depuis plus de trente ans.',cta:'Voir nos offres',image:'https://images.unsplash.com/photo-1758448721149-aa0ce8e1b2c9?auto=format&fit=crop&w=1600&q=85'}
}
export const brandData = companyBranding

export const popularCategories = ['Développement', 'Finance', 'Logistique', 'Ingénierie']
export const platformMetrics = [
  { value: '380+', label: 'Entreprises vérifiées' },
  { value: '48', label: 'Wilayas couvertes' },
  { value: '12k', label: 'Candidats recrutés' },
]
export const wilayas = ['Alger', 'Oran', 'Constantine', 'Sétif']
export const jobFilters = ['Wilaya', 'Catégorie', 'Type de contrat', 'Mode de travail', 'Expérience', 'Salaire mensuel']
export const contractTypes = ['CDI', 'CDD', 'Stage']
export const otherFilterOptions = {
  default: ['Tous', 'Alger', 'Oran'],
  contracts: contractTypes,
}

export const candidateDashboardStats: DashboardStat[] = [
  { value: '08', label: 'Candidatures', note: '+2 ce mois' },
  { value: '03', label: 'En cours', note: 'À suivre' },
  { value: '05', label: 'Offres sauvegardées', note: '2 expirent bientôt' },
]
export const companyDashboardStats: DashboardStat[] = [
  { value: '12', label: 'Offres actives', note: '+3 ce mois' },
  { value: '48', label: 'Nouvelles candidatures', note: '+18% cette semaine' },
  { value: '06', label: 'Entretiens', note: 'Cette semaine' },
]
export const adminDashboardStats: DashboardStat[] = [
  { value: '4 820', label: 'Candidats actifs', note: '+12% ce mois' },
  { value: '386', label: 'Entreprises', note: '18 à vérifier' },
  { value: '2 480', label: 'Offres publiées', note: '32 signalées' },
]
export const upcomingInterview = {
  day: '26',
  month: 'JUIN',
  title: 'Entretien technique · Atlas Tech Alger',
  details: 'Jeudi à 10:30 · Google Meet · avec Karim B.',
}

export const featuredCompanies: FeaturedCompany[] = [
  { mark: 'AT', name: 'Atlas Tech Alger', sector: 'Technologie · Alger', openings: '12 offres' },
  { mark: 'SL', name: 'Sahara Logistics', sector: 'Transport · Oran', openings: '8 offres' },
  { mark: 'TF', name: 'Tassili Foods', sector: 'Agroalimentaire · Sétif', openings: '6 offres' },
]

export const verificationQueue = [
  { company: 'Numidia Digital', location: 'Alger', sector: 'Technologie' },
  { company: 'El Bahdja Santé', location: 'Oran', sector: 'Santé' },
  { company: 'Hodna Industries', location: 'Sétif', sector: 'Industrie' },
]

export const candidateApplications: CandidateApplication[] = jobs.slice(0, 3).map((job, index) => ({
  ...job,
  status: ['Entretien', 'En examen', 'Présélectionné'][index] ?? '',
  updated: ['Demain, 10:30', 'Mise à jour hier', 'Il y a 3 jours'][index] ?? '',
}))

export const pipelineStages: PipelineStage[] = [
  { name: 'Postulé', candidates: ['Lina B.', 'Amine K.', 'Sofiane D.'] },
  { name: 'En examen', candidates: ['Youcef K.', 'Meriem H.'] },
  { name: 'Présélectionné', candidates: ['Nadia Benali', 'Riad M.'] },
  { name: 'Entretien', candidates: ['Samira A.'] },
  { name: 'Accepté', candidates: ['Walid F.'] },
]

export const recruitmentFunnel: { label: string; count: number; width: number }[] = [
  { label: 'Candidatures', count: 182, width: 100 },
  { label: 'En examen', count: 96, width: 70 },
  { label: 'Présélection', count: 42, width: 48 },
  { label: 'Entretiens', count: 18, width: 30 },
  { label: 'Offres', count: 7, width: 18 },
]

export const recruitmentActivity = [
  'Nadia Benali a confirmé son entretien',
  'Youcef K. a postulé au poste Full-Stack',
  'Sara a déplacé 3 candidats',
  'L’offre Product Designer est publiée',
]

