'use client'

import { FormEvent, useEffect, useMemo, useState } from 'react'
import SitePhotoManager, { type SitePhoto } from '@/components/site-photo-manager'
import { ArrowLeft, ArrowRight, Building2, Check, CheckCircle2, ChevronDown, ExternalLink, Filter, MapPin, MessageCircle, Pencil, Search, ShieldCheck, Sparkles, StickyNote, Trash2, X, MapPinned, LoaderCircle, UtensilsCrossed } from 'lucide-react'

type LeadStatus = 'A contactar' | 'Em negociação' | 'Fechado' | 'Rejeitado'
type WhatsappCheck = 'Não verificado' | 'Confirmado no WhatsApp' | 'Não encontrado no WhatsApp'
type Lead = { id: string; name: string; niche: string; city: string; state: string; country: string; status: LeadStatus; whatsapp: string; notes: string; whatsappCheck?: WhatsappCheck }
type DeletedCompany = { name: string; city: string; state: string; country: string; niche: string; cep: string; mapsUrl: string }
type SiteRecord = { id: string; slug: string; site_data: { leadId?: string; name: string; niche: string; city: string; state: string; country: string; whatsapp: string; logoUrl?: string; photos?: SitePhoto[] }; payment_status: 'pending' | 'paid'; site_status: 'preview' | 'published'; pix_key: string; price: number }
type FoodLead = { id: string; name: string; niche: string; city: string; state: string; whatsapp: string; address: string; whatsappCheck?: WhatsappCheck }
const statuses: LeadStatus[] = ['A contactar', 'Em negociação', 'Fechado', 'Rejeitado']
const exampleLeads: Lead[] = [
  { id: 'example-1', name: 'Pizzaria Bella Napoli', niche: 'Pizzaria', city: 'Campinas', state: 'SP', country: 'Brasil', status: 'A contactar', whatsapp: '5519998765432', notes: 'Encontrada no Google Maps. Instagram ativo, mas sem site próprio.' },
  { id: 'example-2', name: 'Auto Center Horizonte', niche: 'Oficina', city: 'Belo Horizonte', state: 'MG', country: 'Brasil', status: 'Em negociação', whatsapp: '5531987654321', notes: 'Proprietário pediu para receber o portfólio na próxima semana.' },
  { id: 'example-3', name: 'Studio Corte & Estilo', niche: 'Salão de Beleza', city: 'Curitiba', state: 'PR', country: 'Brasil', status: 'Fechado', whatsapp: '5541987654321', notes: 'Projeto aprovado. Aguardando envio do briefing inicial.' },
]
const statusStyles: Record<LeadStatus, string> = { 'A contactar': 'bg-amber-50 text-[#9a7b3f] ring-amber-200', 'Em negociação': 'bg-blue-50 text-[#347d79] ring-blue-200', Fechado: 'bg-emerald-50 text-[#347d79] ring-emerald-200', Rejeitado: 'bg-slate-100 text-slate-500 ring-slate-200' }
const normalizePhone = (phone: string, country = 'Brasil') => {
  let digits = phone.replace(/\D/g, '')
  const key = country.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
  const isNorthAmerica = ['us', 'eua', 'estados unidos', 'united states', 'united states of america', 'usa', 'canada', 'ca'].includes(key)

  // Leads dos EUA/Canadá devem usar +1. Remove um +55 antigo que possa ter
  // sido acrescentado incorretamente antes de aplicar o código internacional correto.
  if (isNorthAmerica) {
    if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) digits = digits.slice(2)
    digits = digits.replace(/^0+/, '')
    if (digits.length === 10) digits = '1' + digits
    return digits
  }

  const codes: Record<string, string> = {
    'reino unido': '44', 'united kingdom': '44', uk: '44', gb: '44',
    alemanha: '49', germany: '49', de: '49', franca: '33', france: '33', fr: '33',
    italia: '39', italy: '39', it: '39', espanha: '34', spain: '34', es: '34',
    portugal: '351', pt: '351', mexico: '52', mx: '52', argentina: '54', ar: '54',
    colombia: '57', co: '57', chile: '56', cl: '56', australia: '61', au: '61',
    japao: '81', japan: '81', jp: '81', india: '91', in: '91',
    brasil: '55', brazil: '55', br: '55'
  }
  const code = codes[key]
  if (code && !digits.startsWith(code)) digits = code + digits.replace(/^0+/, '')
  return digits
}
const internationalMessages = (lead: Pick<Lead, 'name' | 'country'>): string[] => {
  const name = lead.name
  const country = lead.country.trim().toUpperCase()
  if (country === 'BR' || country === 'BRASIL' || country === 'BRAZIL' || !country) return []
  const isUS = ['US', 'UNITED STATES', 'ESTADOS UNIDOS', 'USA', 'EUA'].includes(country)
  const isUK = ['GB', 'UNITED KINGDOM', 'REINO UNIDO', 'UK'].includes(country)
  const isSpanish = ['DE', 'FR', 'IT', 'ES', 'PT', 'NL', 'BE', 'IE', 'AT'].includes(country)
  if (!isUS && !isUK && !isSpanish) return []
  const currency = isUS ? '$' : isUK ? '£' : '€'
  const unitPrice = isUS ? '12.90' : isUK ? '10.90' : '11,90'
  const promoPrice = isUS ? '42.69' : isUK ? '24.90' : '27,90'
  const original = isUS ? '64.50' : isUK ? '54.50' : '59,50'
  if (isSpanish) return [
    `¡Hola, ${name}! ¿Cómo está? 😊\n\nSoy Francielly, de LinkFácil QR. Creamos placas virtuales personalizadas para reunir pagos, reseñas de Google Maps, Wi-Fi, Instagram y WhatsApp en un solo lugar.\n\nYo mismo configuro los datos de ${name} antes de la entrega.\n\nPrecios: una placa ${unitPrice} €; las cinco, de ${original} € por ${promoPrice} € en la promoción de hoy. Sin mensualidad.\n\n¿Prefiere conocerlas mediante un video de 14 segundos o un enlace de demostración personalizado?`,
    `Hola, ${name}. ¡Mucho gusto! 👋\n\nTrabajo en marketing y publicidad con LinkFácil QR. Ofrecemos placas digitales que facilitan el acceso de sus clientes a pagos, opiniones en Google Maps, Wi-Fi, Instagram y WhatsApp.\n\nLa configuración se realiza personalmente para su negocio. Cada placa cuesta ${unitPrice} € y el paquete de cinco está hoy a ${promoPrice} € (antes ${original} €). No hay cuotas mensuales.\n\n¿Le gustaría recibir una vista previa en video o por enlace?`,
    `¡Buen día, equipo de ${name}!\n\nSoy Francielly y quería presentarles las placas virtuales de LinkFácil QR. Son personalizables y pueden mostrar los accesos importantes de su negocio: pagos, reseñas, Wi-Fi, Instagram y WhatsApp.\n\nUna unidad cuesta ${unitPrice} €; el conjunto de cinco tiene una oferta de ${promoPrice} € en lugar de ${original} €. Sin pagos mensuales.\n\nPuedo enviar un video breve de 14 segundos o un enlace para ver los modelos. ¿Qué opción prefieren?`,
    `Hola, ${name}! 😊\n\n¿Han considerado reunir los accesos digitales de su negocio en placas virtuales? En LinkFácil QR personalizamos placas para pagos, reseñas de Google Maps, Wi-Fi, Instagram y WhatsApp.\n\nYo preparo la configuración antes de la entrega. Los precios son ${unitPrice} € por unidad o ${promoPrice} € por las cinco, con descuento desde ${original} €. Sin mensualidad.\n\n¿Puedo compartir una demostración por video o un enlace personalizado?`,
    `Hola, ${name}. Soy Francielly, de LinkFácil QR.\n\nMe gustaría mostrarles una forma sencilla de facilitar a sus clientes el acceso a pagos, reseñas, Wi-Fi, Instagram y WhatsApp mediante placas virtuales personalizadas.\n\nLa unidad cuesta ${unitPrice} € y hoy el conjunto de cinco cuesta ${promoPrice} € (precio habitual: ${original} €). No cobramos mensualidad y yo configuro todo antes de entregar.\n\n¿Prefieren ver un video de 14 segundos o una demostración por enlace?`
  ]
  const sign = currency
  return [
    `Hi, ${name}! How are you? 😊\n\nI'm Francielly from LinkFácil QR. We create custom digital signs that bring your business links together: payments, Google Maps reviews, Wi-Fi, Instagram, and WhatsApp.\n\nI personally configure each sign with ${name}'s information before delivery.\n\nPricing: ${sign}${unitPrice} for one, or ${sign}${promoPrice} for a set of five (regularly ${sign}${original}) in today's promotion. No monthly fees.\n\nWould you prefer a 14-second video preview or a personalized demo link?`,
    `Hello, ${name}! 👋\n\nI work with marketing and advertising at LinkFácil QR. We help businesses make it easier for customers to reach their payment options, Google Maps reviews, Wi-Fi, Instagram, and WhatsApp through personalized digital signs.\n\nI set everything up for your business before delivery. One sign is ${sign}${unitPrice}; the five-sign package is ${sign}${promoPrice} today, reduced from ${sign}${original}. There are no monthly charges.\n\nMay I send you a short video or a demo link?`,
    `Good day, ${name}!\n\nI'm Francielly, representing LinkFácil QR. I'd love to introduce our customizable digital signs, designed to keep your key customer links in one convenient place: payments, Google Maps reviews, Wi-Fi, Instagram, and WhatsApp.\n\nPrices are ${sign}${unitPrice} per sign or ${sign}${promoPrice} for all five (regular price ${sign}${original}). No subscription. I handle the setup personally.\n\nWould a quick 14-second video or a personalized preview link be more useful?`,
    `Hi there, ${name}! 😊\n\nDoes your business already have an easy way for customers to find its payment links, Google reviews, Wi-Fi, Instagram, and WhatsApp? LinkFácil QR brings these shortcuts together in personalized digital signs.\n\nI configure the signs before delivery. Today, one costs ${sign}${unitPrice}, while a set of five is ${sign}${promoPrice} instead of ${sign}${original}. No monthly fee.\n\nWould you like me to share a video preview or a demo link?`,
    `Hello, ${name}. I'm Francielly from LinkFácil QR.\n\nI'm reaching out to show you our personalized digital signs. They make it simple for customers to access payments, Google Maps reviews, Wi-Fi, Instagram, and WhatsApp without searching for each link.\n\nI take care of the setup. The price is ${sign}${unitPrice} for one sign, or ${sign}${promoPrice} for five during today's offer (normally ${sign}${original}). No monthly fees.\n\nWould you rather see a short video or an online demo?`
  ]
}
const brazilStates = [{uf:'AC',name:'Acre'},{uf:'AL',name:'Alagoas'},{uf:'AP',name:'Amapá'},{uf:'AM',name:'Amazonas'},{uf:'BA',name:'Bahia'},{uf:'CE',name:'Ceará'},{uf:'DF',name:'Distrito Federal'},{uf:'ES',name:'Espírito Santo'},{uf:'GO',name:'Goiás'},{uf:'MA',name:'Maranhão'},{uf:'MT',name:'Mato Grosso'},{uf:'MS',name:'Mato Grosso do Sul'},{uf:'MG',name:'Minas Gerais'},{uf:'PA',name:'Pará'},{uf:'PB',name:'Paraíba'},{uf:'PR',name:'Paraná'},{uf:'PE',name:'Pernambuco'},{uf:'PI',name:'Piauí'},{uf:'RJ',name:'Rio de Janeiro'},{uf:'RN',name:'Rio Grande do Norte'},{uf:'RS',name:'Rio Grande do Sul'},{uf:'RO',name:'Rondônia'},{uf:'RR',name:'Roraima'},{uf:'SC',name:'Santa Catarina'},{uf:'SP',name:'São Paulo'},{uf:'SE',name:'Sergipe'},{uf:'TO',name:'Tocantins'}]
const internationalLocations: Record<'US', Array<{ state: string; cities: string[] }>> = {
  US: [
    { state: 'California', cities: ['Los Angeles', 'San Diego', 'San Francisco', 'Sacramento'] },
    { state: 'Florida', cities: ['Miami', 'Orlando', 'Tampa', 'Jacksonville'] },
    { state: 'Texas', cities: ['Houston', 'Austin', 'Dallas', 'San Antonio'] },
    { state: 'New York', cities: ['New York', 'Buffalo', 'Rochester', 'Albany'] },
    { state: 'Nevada', cities: ['Las Vegas', 'Reno', 'Henderson'] },
    { state: 'Illinois', cities: ['Chicago', 'Springfield', 'Rockford'] },
    { state: 'Washington', cities: ['Seattle', 'Spokane', 'Tacoma'] },
    { state: 'Massachusetts', cities: ['Boston', 'Worcester', 'Cambridge'] },
  ],
}
const countryLabels: Record<'BR' | 'US', string> = { BR: 'Brasil', US: 'Estados Unidos' }
const businessNiches = [
  { group: "Alimentação e bebidas", items: ["Açaíteria","Adega","Bar","Bar de tapas","Bistrô","Buffet","Cafeteria","Cervejaria","Choperia","Churrascaria","Comida árabe","Comida chinesa","Comida japonesa","Comida mexicana","Comida vegana","Creperia","Doceria","Empório","Food truck","Hamburgueria","Lanchonete","Marmitaria","Padaria","Pastelaria","Pizzaria","Restaurante","Restaurante italiano","Restaurante self-service","Salgaderia","Sorveteria"] },
  { group: "Saúde e bem-estar", items: ["Acupuntura","Cardiologista","Clínica de exames","Clínica de fisioterapia","Clínica médica","Clínica odontológica","Dermatologista","Endocrinologista","Fonoaudiólogo","Ginecologista","Laboratório de análises clínicas","Médico","Nutricionista","Oftalmologista","Ortopedista","Pediatra","Psicólogo","Psiquiatra","Quiropraxia","Terapeuta ocupacional","Veterinário"] },
  { group: "Beleza e cuidados pessoais", items: ["Barbearia","Cabeleireiro","Clínica de estética","Depilação","Designer de sobrancelhas","Esmalteria","Maquiador","Manicure e pedicure","Massoterapia","Salão de beleza","Spa","Tatuador"] },
  { group: "Automóveis e transporte", items: ["Autoelétrica","Autoescola","Autopeças","Centro automotivo","Concessionária","Despachante veicular","Estacionamento","Funilaria e pintura","Guincho","Locadora de veículos","Lava-jato","Mecânica de motos","Oficina mecânica","Pneus e borracharia","Som automotivo","Transporte executivo"] },
  { group: "Comércio e lojas", items: ["Armarinho","Casa de materiais de construção","Depósito de bebidas","Loja de artigos esportivos","Loja de brinquedos","Loja de celulares","Loja de colchões","Loja de cosméticos","Loja de decoração","Loja de eletrônicos","Loja de informática","Loja de móveis","Loja de presentes","Loja de roupas","Loja de roupas infantis","Loja de calçados","Loja de variedades","Loja de instrumentos musicais","Loja de joias e bijuterias","Loja de produtos naturais","Loja de suplementos","Mercado","Papelaria","Perfumaria","Pet shop","Supermercado","Utilidades domésticas","Ótica"] },
  { group: "Casa, obras e manutenção", items: ["Ar-condicionado","Arquiteto","Chaveiro","Eletricista","Encanador","Energia solar","Empresa de reformas","Gesso e drywall","Jardinagem","Marcenaria","Marmoraria","Materiais elétricos","Materiais hidráulicos","Pedreiro","Pintor","Piscinas","Serralheria","Vidraçaria"] },
  { group: "Serviços profissionais", items: ["Advogado","Agência de publicidade","Agência de marketing digital","Assessoria empresarial","Contador","Consultoria","Corretor de seguros","Design gráfico","Despachante","Fotógrafo","Imobiliária","Imobiliária de aluguel por temporada","Tradutor","Recursos humanos"] },
  { group: "Educação e cursos", items: ["Autoescola","Berçário","Escola de idiomas","Escola particular","Escola técnica","Faculdade","Curso de informática","Curso profissionalizante","Curso preparatório","Creche","Professor particular","Reforço escolar"] },
  { group: "Turismo e hospedagem", items: ["Agência de turismo","Aluguel de temporada","Camping","Guia turístico","Hotel","Pousada","Resort","Passeios turísticos"] },
  { group: "Esportes e lazer", items: ["Academia","Arena esportiva","Escola de dança","Escola de futebol","Estúdio de pilates","Estúdio de yoga","Quadra esportiva","Personal trainer","Piscina e natação"] },
  { group: "Eventos e festas", items: ["Buffet para eventos","Casa de festas","Cerimonialista","Decoração de festas","DJ","Filmagem de eventos","Locação de brinquedos","Locação de equipamentos para festas","Organização de eventos","Salão de festas"] },
  { group: "Animais", items: ["Banho e tosa","Clínica veterinária","Hotel para animais","Pet shop","Adestrador de cães"] },
  { group: "Outros serviços locais", items: ["Assistência técnica","Costureira","Lavanderia","Lavagem de estofados","Dedetizadora","Funerária","Gráfica","Igreja","Organização sem fins lucrativos","Serviços de limpeza","Serviços de mudança","Segurança eletrônica","Segurança patrimonial","Telecomunicações","Outro segmento"] },
]
const allBusinessNiches = [...new Set(businessNiches.flatMap((group) => group.items))].sort((a, b) => a.localeCompare(b, 'pt-BR'))

export default function Page() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [deletedCompanyHistory, setDeletedCompanyHistory] = useState<Array<DeletedCompany | string>>([])
  const [deletedHistorySearch, setDeletedHistorySearch] = useState('')
  const [historyLoaded, setHistoryLoaded] = useState(false)
  const [search, setSearch] = useState('')
  const [nicheFilter, setNicheFilter] = useState('Todos')
  const [statusFilter, setStatusFilter] = useState<'Todos' | LeadStatus>('Todos')
  const [leadMarket, setLeadMarket] = useState<'Brasil' | 'Internacional'>('Brasil')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingLead, setEditingLead] = useState<Lead | null>(null)
  const [demoLead, setDemoLead] = useState<Lead | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  const [mapsNiche, setMapsNiche] = useState('')
  const [mapsCountry, setMapsCountry] = useState<'BR' | 'US'>('BR')
  const [usedSearchCombos, setUsedSearchCombos] = useState<string[]>([])
  const [mapsCity, setMapsCity] = useState('')
  const [mapsState, setMapsState] = useState('')
  const [mapsCities, setMapsCities] = useState<string[]>([])
  const [citiesLoading, setCitiesLoading] = useState(false)
  const [mapsLoading, setMapsLoading] = useState(false)
  const [mapsError, setMapsError] = useState('')
  const [mapsMessage, setMapsMessage] = useState('')
  const [sites, setSites] = useState<SiteRecord[]>([])
  const [adminToken, setAdminToken] = useState('')
  const [siteMessage, setSiteMessage] = useState('')
  const [siteBusy, setSiteBusy] = useState<string | null>(null)
  const [dailyApproaches, setDailyApproaches] = useState(0)
  const [foodDailyApproaches, setFoodDailyApproaches] = useState(0)
  const [approachResetAt, setApproachResetAt] = useState('')
  const [countdownNow, setCountdownNow] = useState(Date.now())
  const [scheduleModeEnabled, setScheduleModeEnabled] = useState(true)
  const [floatingLeadMinimized, setFloatingLeadMinimized] = useState(false)
  const [foodFloatingMinimized, setFoodFloatingMinimized] = useState(false)
  const [activeProject, setActiveProject] = useState<'main' | 'food'>('main')
  const [foodLeads, setFoodLeads] = useState<FoodLead[]>([])
  const [foodApproachHistory, setFoodApproachHistory] = useState<FoodLead[]>([])
  const [foodHistorySearch, setFoodHistorySearch] = useState('')
  const [foodNiche, setFoodNiche] = useState('Restaurante')
  const [foodCity, setFoodCity] = useState('')
  const [foodState, setFoodState] = useState('')
  const [foodLoading, setFoodLoading] = useState(false)
  const [foodError, setFoodError] = useState('')
  const [foodMessage, setFoodMessage] = useState('')
  const [foodUsedCombos, setFoodUsedCombos] = useState<string[]>([])
  const foodCategories = ['Restaurante', 'Pizzaria', 'Lanchonete', 'Salgaderia']
  const approachDayKey = () => {
    const now = new Date()
    const local = new Date(now.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }))
    if (local.getHours() < 8) local.setDate(local.getDate() - 1)
    return `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, '0')}-${String(local.getDate()).padStart(2, '0')}`
  }
  const refreshApproachCounter = () => {
    const day = approachDayKey()
    try {
      const saved = JSON.parse(window.localStorage.getItem('prospecmap-daily-approaches') || '{}')
      if (saved.day !== day) {
        window.localStorage.setItem('prospecmap-daily-approaches', JSON.stringify({ day, count: 0 }))
        setDailyApproaches(0)
      } else setDailyApproaches(Number(saved.count) || 0)
    } catch { setDailyApproaches(0) }
    setApproachResetAt(day)
  }
  const adjustApproachCount = (delta: number) => {
    const day = approachDayKey()
    const next = Math.max(0, dailyApproaches + delta)
    try {
      window.localStorage.setItem('prospecmap-daily-approaches', JSON.stringify({ day, count: next }))
      setDailyApproaches(next)
      setApproachResetAt(day)
    } catch {
      window.alert('Não foi possível atualizar o contador neste navegador.')
    }
  }
  const getApproachWindow = () => {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }))
    const dayOfWeek = now.getDay()
    const minutes = now.getHours() * 60 + now.getMinutes()
    if (dayOfWeek === 0 || dayOfWeek === 6) return { allowed: false, slot: '', message: 'Envio bloqueado aos sábados e domingos. Disponível somente de segunda a sexta-feira.' }
    const windows = [
      { slot: 'manha', start: 9 * 60 + 33, end: 9 * 60 + 40, label: '09:33–09:40' },
      { slot: 'tarde1', start: 14 * 60 + 34, end: 14 * 60 + 40, label: '14:34–14:40' },
      { slot: 'tarde2', start: 16 * 60 + 32, end: 16 * 60 + 40, label: '16:32–16:40' },
    ]
    const active = windows.find((item) => minutes >= item.start && minutes < item.end)
    if (!active) return { allowed: false, slot: '', message: 'Envio bloqueado. Horários (Brasília): 09:33–09:40, 14:34–14:40 e 16:32–16:40.' }
    try {
      const saved = JSON.parse(window.localStorage.getItem('prospecmap-approach-windows') || '{}')
      const slotLimit = active.slot === 'manha' ? 7 : active.slot === 'tarde1' ? 7 : 6
      if ((Number(saved[approachDayKey() + '-' + active.slot]) || 0) >= slotLimit) return { allowed: false, slot: active.slot, message: 'Limite de ' + slotLimit + ' mensagens desta janela atingido. Aguarde a próxima janela.' }
    } catch {}
    const slotLimit = active.slot === 'manha' ? 7 : active.slot === 'tarde1' ? 7 : 6
    return { allowed: true, slot: active.slot, message: 'Janela ativa: ' + active.label + '. Limite de ' + slotLimit + ' mensagens.' }
  }
  const refreshFoodApproachCounter = () => {
    const day = approachDayKey()
    try {
      const saved = JSON.parse(window.localStorage.getItem('comandafacil-daily-approaches') || '{}')
      if (saved.day !== day) {
        window.localStorage.setItem('comandafacil-daily-approaches', JSON.stringify({ day, count: 0 }))
        setFoodDailyApproaches(0)
      } else setFoodDailyApproaches(Number(saved.count) || 0)
    } catch { setFoodDailyApproaches(0) }
  }
  const adjustFoodApproachCount = (delta: number) => {
    const day = approachDayKey()
    const next = Math.max(0, foodDailyApproaches + delta)
    try {
      window.localStorage.setItem('comandafacil-daily-approaches', JSON.stringify({ day, count: next }))
      setFoodDailyApproaches(next)
    } catch {
      window.alert('Não foi possível atualizar o contador do Comanda Fácil neste navegador.')
    }
  }
  useEffect(() => {
    refreshApproachCounter()
    const timer = window.setInterval(refreshApproachCounter, 30000)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => { refreshFoodApproachCounter() }, [])
  useEffect(() => {
    try { setScheduleModeEnabled(window.localStorage.getItem('prospecmap-schedule-mode-enabled') !== 'false') } catch {}
  }, [])
  useEffect(() => {
    try { window.localStorage.setItem('prospecmap-schedule-mode-enabled', String(scheduleModeEnabled)) } catch {}
  }, [scheduleModeEnabled])
  useEffect(() => {
    const timer = window.setInterval(() => setCountdownNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const getNextApproachCountdown = () => {
    const now = new Date(new Date(countdownNow).toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }))
    const windows = [{ start: 9 * 60 + 33, label: '09:33' }, { start: 14 * 60 + 34, label: '14:34' }, { start: 16 * 60 + 32, label: '16:32' }]
    const minutes = now.getHours() * 60 + now.getMinutes()
    let target = windows.find((item) => item.start > minutes)
    let dayOffset = 0
    if (!target) { dayOffset = 1; target = windows[0] }
    const targetDate = new Date(now)
    targetDate.setDate(targetDate.getDate() + dayOffset)
    while (targetDate.getDay() === 0 || targetDate.getDay() === 6) targetDate.setDate(targetDate.getDate() + 1)
    targetDate.setHours(Math.floor(target.start / 60), target.start % 60, 0, 0)
    const diff = Math.max(0, targetDate.getTime() - now.getTime())
    const days = Math.floor(diff / 86400000)
    const hours = Math.floor((diff % 86400000) / 3600000)
    const mins = Math.floor((diff % 3600000) / 60000)
    const secs = Math.floor((diff % 60000) / 1000)
    const pad = (value: number) => String(value).padStart(2, '0')
    return { label: target.label, text: (days ? days + 'd ' : '') + pad(hours) + ':' + pad(mins) + ':' + pad(secs) }
  }
  const nextApproachCountdown = getNextApproachCountdown()


  useEffect(() => { try { const saved = window.localStorage.getItem('prospecmap-used-search-combos'); setUsedSearchCombos(saved ? JSON.parse(saved) : []) } catch { setUsedSearchCombos([]) } }, [])
  useEffect(() => { window.localStorage.setItem('prospecmap-used-search-combos', JSON.stringify(usedSearchCombos)) }, [usedSearchCombos])
  useEffect(() => { const saved = window.localStorage.getItem('prospecmap-leads'); setLeads(saved ? JSON.parse(saved) : exampleLeads); setIsLoaded(true) }, [])
  useEffect(() => { try { const saved = window.localStorage.getItem('prospecmap-deleted-company-history'); setDeletedCompanyHistory(saved ? JSON.parse(saved) : []) } catch { setDeletedCompanyHistory([]) } finally { setHistoryLoaded(true) } }, [])
  useEffect(() => { if (historyLoaded) window.localStorage.setItem('prospecmap-deleted-company-history', JSON.stringify(deletedCompanyHistory)) }, [deletedCompanyHistory, historyLoaded])
  useEffect(() => { if (isLoaded) window.localStorage.setItem('prospecmap-leads', JSON.stringify(leads)) }, [leads, isLoaded])
  useEffect(() => { try { const saved = window.localStorage.getItem('prospecmap-food-leads'); setFoodLeads(saved ? JSON.parse(saved) : []) } catch { setFoodLeads([]) } }, [])
  useEffect(() => { try { const saved = window.localStorage.getItem('comandafacil-approach-history'); setFoodApproachHistory(saved ? JSON.parse(saved) : []) } catch { setFoodApproachHistory([]) } }, [])
  useEffect(() => { window.localStorage.setItem('comandafacil-approach-history', JSON.stringify(foodApproachHistory)) }, [foodApproachHistory])
  useEffect(() => { window.localStorage.setItem('prospecmap-food-leads', JSON.stringify(foodLeads)) }, [foodLeads])
  useEffect(() => { try { setFoodUsedCombos(JSON.parse(window.localStorage.getItem('prospecmap-food-used-combos') || '[]')) } catch { setFoodUsedCombos([]) } }, [])
  useEffect(() => { window.localStorage.setItem('prospecmap-food-used-combos', JSON.stringify(foodUsedCombos)) }, [foodUsedCombos])
  useEffect(() => {
    if (mapsCountry !== 'BR' || !mapsState) { setMapsCities([]); setMapsCity(''); return }
    let cancelled = false
    setCitiesLoading(true)
    setMapsCity('')
    fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${mapsState}/municipios?orderBy=nome`)
      .then((response) => { if (!response.ok) throw new Error('Não foi possível carregar as cidades'); return response.json() })
      .then((data: Array<{ nome: string }>) => { if (!cancelled) setMapsCities(data.map((city) => city.nome)) })
      .catch(() => { if (!cancelled) setMapsCities([]) })
      .finally(() => { if (!cancelled) setCitiesLoading(false) })
    return () => { cancelled = true }
  }, [mapsState])
  const loadSites = async () => {
    if (!adminToken.trim()) { setSiteMessage('Digite a credencial administrativa para carregar os sites.'); return }
    try {
      const response = await fetch('/api/sites', { headers: { 'x-admin-token': adminToken }, cache: 'no-store' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Não foi possível carregar os sites.')
      setSites(Array.isArray(data.sites) ? data.sites : [])
      setSiteMessage('Lista de sites atualizada.')
    } catch (error) { setSiteMessage(error instanceof Error ? error.message : 'Erro ao carregar sites.') }
  }

  const createSitePreview = async (lead: Lead) => {
    const priceText = window.prompt('Qual será o valor do site em reais? Ex.: 299,90', '299,90')
    if (priceText === null) return
    const price = Number(priceText.trim().replace(',', '.'))
    if (!Number.isFinite(price) || price <= 0) { window.alert('Informe um valor válido maior que zero.'); return }
    const pixKey = window.prompt('Informe a chave Pix que será enviada ao cliente:')
    if (!pixKey?.trim()) return
    setSiteBusy(lead.id); setSiteMessage('Criando link de prévia...')
    try {
      const response = await fetch('/api/sites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lead, price, pixKey: pixKey.trim() }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Não foi possível criar a prévia.')
      setSites((current) => [data.site, ...current.filter((item) => item.id !== data.site.id)])
      const link = window.location.origin + '/site/' + data.site.slug
      const generationNote = data.generator === 'v0-ai' ? 'Site personalizado com IA v0.' : `A IA v0 não foi confirmada. Foi usado o layout por segmento. ${typeof data.generationMessage === 'string' ? data.generationMessage : 'Confira a configuração da API v0.'}`
      setSiteMessage(generationNote + ' Link criado: ' + link)
      try { await navigator.clipboard.writeText(link); setSiteMessage(generationNote + ' Link criado e copiado: ' + link) } catch {}
    } catch (error) { setSiteMessage(error instanceof Error ? error.message : 'Erro ao criar prévia.') }
    finally { setSiteBusy(null) }
  }

  const manageSite = async (site: SiteRecord, action: 'confirm_payment' | 'publish' | 'unpublish') => {
    if (!adminToken.trim()) { setSiteMessage('Digite a credencial administrativa para confirmar o Pix ou publicar.'); return }
    const confirmText = action === 'confirm_payment' ? 'Confirma que verificou o recebimento do Pix no banco?' : action === 'publish' ? 'Publicar este site agora?' : 'Retirar este site do ar?'
    if (!window.confirm(confirmText)) return
    setSiteBusy(site.id); setSiteMessage('Atualizando status do site...')
    try {
      const response = await fetch('/api/sites/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: adminToken, siteId: site.id, action }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Não foi possível atualizar o site.')
      const refreshResponse = await fetch('/api/sites', { headers: { 'x-admin-token': adminToken }, cache: 'no-store' }); const refresh = await refreshResponse.json(); if (!refreshResponse.ok) throw new Error(refresh.error || 'Não foi possível atualizar a lista.')
      if (Array.isArray(refresh.sites)) setSites(refresh.sites)
      setSiteMessage(action === 'confirm_payment' ? 'Pix confirmado manualmente.' : action === 'publish' ? 'Site publicado com sucesso.' : 'Site retirado do ar.')
    } catch (error) { setSiteMessage(error instanceof Error ? error.message : 'Erro ao atualizar site.') }
    finally { setSiteBusy(null) }
  }

  const confirmPixAndPublish = async (site: SiteRecord) => {
    if (!adminToken.trim()) { setSiteMessage('Digite a credencial administrativa para confirmar o Pix e publicar.'); return }
    if (!window.confirm('Confirme somente se você já verificou no aplicativo do banco que o Pix deste cliente caiu na sua conta. O sistema marcará o pagamento como recebido e publicará o site.')) return
    setSiteBusy(site.id); setSiteMessage('Confirmando recebimento e publicando o site...')
    try {
      const requestAction = async (action: 'confirm_payment' | 'publish') => {
        const response = await fetch('/api/sites/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: adminToken, siteId: site.id, action }) })
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Não foi possível atualizar o site.')
        return data
      }
      if (site.payment_status !== 'paid') await requestAction('confirm_payment')
      await requestAction('publish')
      const refreshResponse = await fetch('/api/sites', { headers: { 'x-admin-token': adminToken }, cache: 'no-store' })
      const refresh = await refreshResponse.json()
      if (!refreshResponse.ok) throw new Error(refresh.error || 'Pagamento processado, mas não foi possível atualizar a lista. Toque em Carregar sites.')
      if (Array.isArray(refresh.sites)) setSites(refresh.sites)
      setSiteMessage('Pix confirmado manualmente e site publicado com sucesso.')
    } catch (error) {
      setSiteMessage(error instanceof Error ? error.message : 'Erro ao confirmar Pix e publicar.')
    } finally { setSiteBusy(null) }
  }

  const niches = useMemo(() => [...new Set(leads.map((lead) => lead.niche))].sort(), [leads])
  const filteredLeads = useMemo(() => leads.filter((lead) => `${lead.name} ${lead.city} ${lead.state} ${lead.niche} ${lead.notes}`.toLowerCase().includes(search.toLowerCase()) && (nicheFilter === 'Todos' || lead.niche === nicheFilter) && (statusFilter === 'Todos' || lead.status === statusFilter)), [leads, search, nicheFilter, statusFilter])
  const displayedLeads = useMemo(() => filteredLeads.filter((lead) => {
    const normalizedCountry = (lead.country || 'Brasil').trim().toUpperCase()
    const isBrazil = normalizedCountry === 'BR' || normalizedCountry === 'BRASIL' || normalizedCountry === 'BRAZIL'
    return leadMarket === 'Brasil' ? isBrazil : !isBrazil
  }), [filteredLeads, leadMarket])
  const openNew = () => { setEditingLead(null); setIsFormOpen(true) }
  const openEdit = (lead: Lead) => { setEditingLead(lead); setIsFormOpen(true) }
  const saveLead = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const form = new FormData(event.currentTarget); const data = { name: String(form.get('name') || '').trim(), niche: String(form.get('niche') || '').trim(), city: String(form.get('city') || '').trim(), state: String(form.get('state') || '').trim().toUpperCase(), country: String(form.get('country') || 'Brasil').trim(), status: String(form.get('status') || 'A contactar') as LeadStatus, whatsapp: normalizePhone(String(form.get('whatsapp') || ''), String(form.get('country') || 'Brasil')), notes: String(form.get('notes') || '').trim() }; setLeads((current) => editingLead ? current.map((lead) => lead.id === editingLead.id ? { ...editingLead, ...data } : lead) : [{ id: crypto.randomUUID(), ...data }, ...current]); setIsFormOpen(false) }
  const leadKey = (lead: Pick<Lead, 'name' | 'city' | 'state'>) => [lead.name, lead.city, lead.state].map((value) => value.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').trim().toLowerCase()).join('|')
  const removeLead = (id: string) => {
    const lead = leads.find((item) => item.id === id)
    if (!lead) return
    try {
      const saved = JSON.parse(window.localStorage.getItem('prospecmap-excluded-leads') || '[]') as string[]
      const excluded = new Set(saved)
      excluded.add(leadKey(lead))
      window.localStorage.setItem('prospecmap-excluded-leads', JSON.stringify([...excluded]))
    } catch {}
    setDeletedCompanyHistory((current) => [{ name: lead.name, city: lead.city, state: lead.state, country: lead.country || 'Não informado', niche: lead.niche || 'Não informado', cep: lead.notes.match(/\b\d{5}-?\d{3}\b/)?.[0] || 'Não informado', mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lead.name} ${lead.city} ${lead.state}`)}` }, ...current])
    setLeads((current) => current.filter((item) => item.id !== id))
  }
  const sendLeadToWhatsapp = (id: string): boolean => {
    const lead = leads.find((item) => item.id === id)
    if (!lead) return false

    // Impede uma nova abordagem quando a empresa já foi contatada ou já consta no histórico.
    const normalizeCompanyText = (value: string) => value.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').trim().toLowerCase()
    const currentPhone = normalizePhone(lead.whatsapp, lead.country)
    const isSameCompany = (entry: DeletedCompany | string) => {
      if (typeof entry === 'string') return normalizeCompanyText(entry) === normalizeCompanyText(lead.name)
      const sameNameAndCity = normalizeCompanyText(entry.name) === normalizeCompanyText(lead.name)
        && normalizeCompanyText(entry.city) === normalizeCompanyText(lead.city)
        && normalizeCompanyText(entry.state) === normalizeCompanyText(lead.state)
      return sameNameAndCity
    }
    const repeatedInLeads = leads.some((item) => item.id !== id && (
      leadKey(item) === leadKey(lead)
      || Boolean(currentPhone && normalizePhone(item.whatsapp, item.country) === currentPhone)
    ))
    const repeatedInHistory = deletedCompanyHistory.some(isSameCompany)
    if (repeatedInLeads || repeatedInHistory) {
      window.alert('Empresa repetida! Esta empresa já está cadastrada ou já recebeu uma abordagem. A mensagem pelo WhatsApp foi bloqueada.')
      return false
    }

    const day = approachDayKey()
    try {
      const saved = JSON.parse(window.localStorage.getItem('prospecmap-daily-approaches') || '{}')
      const count = saved.day === day ? Number(saved.count) || 0 : 0
      const nextCount = count + 1
      window.localStorage.setItem('prospecmap-daily-approaches', JSON.stringify({ day, count: nextCount }))
      setDailyApproaches(nextCount)
      setDeletedCompanyHistory((current) => [{
        name: lead.name,
        city: lead.city,
        state: lead.state,
        country: lead.country || 'Não informado',
        niche: lead.niche || 'Não informado',
        cep: lead.notes.match(/\b\d{5}-?\d{3}\b/)?.[0] || 'Não informado',
        mapsUrl: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(lead.name + ' ' + lead.city + ' ' + lead.state),
      }, ...current])
      setLeads((current) => current.filter((item) => item.id !== id))
    } catch {
      window.alert('Não foi possível registrar a abordagem neste navegador.')
      return false
    }
    // O clique registra a abordagem automaticamente e remove a empresa da carteira.
    return true
  }
  const generateUniqueSearchCombo = async () => {
    const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('pt-BR')
    const used = new Set(usedSearchCombos)
    const niches = [...allBusinessNiches]
    setCitiesLoading(true)
    setMapsError('')
    setMapsMessage('')
    try {
      let stateName = mapsState
      let cityNames = mapsCities
      if (mapsCountry === 'BR') {
        // Sempre sortear um estado novo para a pesquisa nacional; não reutilizar
        // o estado que ficou selecionado na pesquisa anterior.
        const availableStates = brazilStates.filter((item) => item.uf !== mapsState)
        const state = availableStates[Math.floor(Math.random() * availableStates.length)] || brazilStates[Math.floor(Math.random() * brazilStates.length)]
        stateName = state.uf
        cityNames = []
        const response = await fetch('https://servicodados.ibge.gov.br/api/v1/localidades/estados/' + state.uf + '/municipios?orderBy=nome')
        if (!response.ok) throw new Error('Não foi possível carregar as cidades do IBGE.')
        const data = await response.json() as Array<{ nome: string }>
        cityNames = data.map((city) => city.nome)
      } else {
        const location = internationalLocations.US[Math.floor(Math.random() * internationalLocations.US.length)]
        stateName = location.state
        cityNames = location.cities
      }
      if (cityNames.length === 0) throw new Error('Não foram encontradas cidades para essa região.')
      for (let attempt = 0; attempt < 250; attempt++) {
        const niche = niches[Math.floor(Math.random() * niches.length)]
        const city = cityNames[Math.floor(Math.random() * cityNames.length)]
        const key = [mapsCountry, niche, city, stateName].map(normalize).join('|')
        if (used.has(key)) continue
        setMapsState(stateName)
        setMapsCities(cityNames)
        setMapsNiche(niche)
        setMapsCity(city)
        setUsedSearchCombos((current) => current.includes(key) ? current : [...current, key])
        setMapsMessage('Nicho, cidade e região escolhidos automaticamente.')
        return { niche, city, state: stateName }
      }
      setMapsError('Não encontrei uma combinação nova. Tente gerar novamente.')
    } catch (error) {
      setMapsError(error instanceof Error ? error.message : 'Não foi possível gerar a combinação agora. Tente novamente.')
    } finally {
      setCitiesLoading(false)
    }
  }
  const clearFilters = () => { setSearch(''); setNicheFilter('Todos'); setStatusFilter('Todos') }
  const searchGoogleMaps = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMapsLoading(true)
    setMapsError('')
    setMapsMessage('')
    let searchNiche = mapsNiche.trim()
    let searchCity = mapsCity.trim()
    let searchState = mapsState.trim()
    try {
      // No mercado nacional, cada pesquisa sorteia automaticamente um novo nicho,
      // estado e cidade, sem exigir seleção manual dos campos.
      if (mapsCountry === 'BR' || !searchNiche || !searchCity || !searchState) {
        const generated = await generateUniqueSearchCombo()
        if (!generated) throw new Error('Não foi possível sortear uma nova combinação de nicho, cidade e estado. Tente novamente.')
        searchNiche = generated.niche
        searchCity = generated.city
        searchState = generated.state
      }
      // Em vez de pesquisar apenas um nicho, sorteia um segmento diferente
      // de vários setores e consulta todos na mesma cidade aleatória.
      const selectedNiches = mapsCountry === 'BR'
        ? businessNiches
            .map((group) => ({ group, niche: group.items[Math.floor(Math.random() * group.items.length)] }))
            .sort(() => Math.random() - 0.5)
            .slice(0, 8)
            .map((item) => item.niche)
        : [searchNiche]
      // Evita disparar oito consultas simultâneas na HasData, o que pode
      // provocar bloqueios por limite de requisições. Consulta em lotes de 2.
      const searches: PromiseSettledResult<{ niche: string; results: Array<{ name?: string; phone?: string; website?: string; address?: string; type?: string; rating?: number | string; reviews?: number | string; placeId?: string }> }>[] = []
      for (let index = 0; index < selectedNiches.length; index += 2) {
        const batch = selectedNiches.slice(index, index + 2)
        const settled = await Promise.allSettled(batch.map(async (niche) => {
          const response = await fetch('/api/hasdata/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ niche, city: searchCity, state: searchState, country: mapsCountry }),
          })
          const payload = await response.json()
          if (!response.ok) throw new Error(payload.error || `Falha ao pesquisar ${niche}.`)
          return { niche, results: Array.isArray(payload.results) ? payload.results : [] }
        }))
        searches.push(...settled)
        if (index + 2 < selectedNiches.length) await new Promise((resolve) => setTimeout(resolve, 1200))
      }
      const successfulSearches = searches
        .filter((result): result is PromiseFulfilledResult<{ niche: string; results: Array<{ name?: string; phone?: string; website?: string; address?: string; type?: string; rating?: number | string; reviews?: number | string; placeId?: string }> }> => result.status === 'fulfilled')
        .map((result) => result.value)
      if (!successfulSearches.length) {
        const failed = searches.find((result): result is PromiseRejectedResult => result.status === 'rejected')
        throw new Error(failed?.reason instanceof Error ? failed.reason.message : 'Não foi possível pesquisar os nichos desta cidade.')
      }
      const imported: Lead[] = successfulSearches.flatMap(({ niche, results }) => results
        .filter((place) => Boolean(place.name?.trim()) && Boolean(place.phone?.trim()) && !place.website?.trim())
        .map((place) => ({
          id: crypto.randomUUID(),
          name: place.name!.trim(),
          niche: place.type || niche,
          city: searchCity,
          state: searchState.toUpperCase(),
          country: countryLabels[mapsCountry],
          status: 'A contactar' as LeadStatus,
          whatsapp: normalizePhone(place.phone || '', mapsCountry === 'BR' ? 'Brasil' : countryLabels[mapsCountry]),
          notes: [
            place.address ? `Endereço: ${place.address}` : '',
            place.website ? `Site: ${place.website}` : '',
            place.rating !== undefined ? `Avaliação Google: ${place.rating}${place.reviews !== undefined ? ` (${place.reviews} avaliações)` : ''}` : '',
            place.placeId ? `Google Maps ID: ${place.placeId}` : '',
          ].filter(Boolean).join(' · '),
        })))
      const existingKeys = new Set(leads.map(leadKey))
      let excludedKeys: string[] = []
      try { excludedKeys = JSON.parse(window.localStorage.getItem('prospecmap-excluded-leads') || '[]') as string[] } catch {}
      const excluded = new Set(excludedKeys)
      const uniqueImported = imported.filter((lead, index) => {
        const key = leadKey(lead)
        if (existingKeys.has(key) || excluded.has(key)) return false
        existingKeys.add(key)
        return imported.findIndex((item) => leadKey(item) === key) === index
      })
      setLeads((current) => [...uniqueImported, ...current])
      const searchedNiches = successfulSearches.map((item) => item.niche)
      const failedSearches = searches.filter((result): result is PromiseRejectedResult => result.status === 'rejected')
      const failedCount = failedSearches.length
      const failureHint = failedCount
        ? ` ${failedCount} nicho(s) falharam: ${[...new Set(failedSearches.map((item) => item.reason instanceof Error ? item.reason.message : 'Erro desconhecido'))].slice(0, 2).join(' / ')}.`
        : ''
      setMapsMessage(uniqueImported.length
        ? `${uniqueImported.length} empresa(s) de ${searchedNiches.length} nichos diferentes importada(s) de ${searchCity}, ${searchState.toUpperCase()}.${imported.length > uniqueImported.length ? ` ${imported.length - uniqueImported.length} repetida(s) ou já excluída(s) ignorada(s).` : ''}${failureHint}`
        : `Não foram encontradas empresas novas nos ${searchedNiches.length} nichos consultados em ${searchCity}, ${searchState.toUpperCase()}. As empresas já cadastradas ou excluídas foram ignoradas.${failureHint}`)
    } catch (error) {
      setMapsError(error instanceof Error ? error.message : 'Erro inesperado na pesquisa.')
    } finally {
      setMapsLoading(false)
    }
  }


  const searchFoodBusinesses = async () => {
    setFoodLoading(true); setFoodError(''); setFoodMessage('')
    try {
      const state = brazilStates[Math.floor(Math.random() * brazilStates.length)]
      const cityResponse = await fetch('https://servicodados.ibge.gov.br/api/v1/localidades/estados/' + state.uf + '/municipios?orderBy=nome')
      if (!cityResponse.ok) throw new Error('Não foi possível sortear uma cidade do IBGE. Tente novamente.')
      const cityData = await cityResponse.json() as Array<{ nome: string }>
      const cityNames = cityData.map((item) => item.nome)
      if (!cityNames.length) throw new Error('Não foram encontradas cidades para a busca.')
      const used = new Set(foodUsedCombos)
      const available = foodCategories.flatMap((category) => cityNames.map((city) => ({ category, city, state: state.uf }))).filter((item) => !used.has([item.category, item.city, item.state].join('|')))
      if (!available.length) { setFoodUsedCombos([]); throw new Error('As combinações desta região já foram pesquisadas. Clique novamente para iniciar uma nova rodada.') }
      const chosen = available[Math.floor(Math.random() * available.length)]
      const combo = [chosen.category, chosen.city, chosen.state].join('|')
      setFoodUsedCombos((current) => [...current, combo])
      const response = await fetch('/api/hasdata/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ niche: chosen.category, city: chosen.city, state: chosen.state, country: 'BR' }) })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Não foi possível pesquisar estabelecimentos.')
      const results = Array.isArray(payload.results) ? payload.results : []
      const imported: FoodLead[] = results.filter((p: {name?:string;phone?:string}) => Boolean(p.name?.trim()) && Boolean(p.phone?.trim())).map((p: {name:string;phone:string;address?:string;type?:string}) => ({ id: crypto.randomUUID(), name: p.name.trim(), niche: p.type || chosen.category, city: chosen.city, state: chosen.state, whatsapp: normalizePhone(p.phone, 'Brasil'), address: p.address || '' }))
      const normalizeFoodName = (value: string) => value.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').trim().toLocaleLowerCase('pt-BR')
      const knownLeads = [...foodLeads, ...foodApproachHistory]
      const isKnownFoodLead = (candidate: FoodLead) => knownLeads.some((saved) => (
        (normalizeFoodName(saved.name) === normalizeFoodName(candidate.name)
          && normalizeFoodName(saved.city) === normalizeFoodName(candidate.city)
          && normalizeFoodName(saved.state) === normalizeFoodName(candidate.state))
        || Boolean(candidate.whatsapp && saved.whatsapp && normalizePhone(saved.whatsapp, 'Brasil') === normalizePhone(candidate.whatsapp, 'Brasil'))
      ))
      const unique = imported.filter((candidate) => !isKnownFoodLead(candidate))
      const duplicateCount = imported.length - unique.length
      setFoodLeads((current) => [...unique, ...current])
      setFoodMessage(chosen.category + ' · ' + chosen.city + '/' + chosen.state + ': ' + (unique.length ? unique.length+' estabelecimento(s) novo(s) adicionado(s).' : 'nenhum estabelecimento novo foi encontrado.') + (duplicateCount ? ' ' + duplicateCount + ' repetido(s) identificado(s) e bloqueado(s).' : ''))
    } catch (error) { setFoodError(error instanceof Error ? error.message : 'Erro na pesquisa.') }
    finally { setFoodLoading(false) }
  }
  const openFoodWhatsapp = (lead: FoodLead) => {
    const message = `Olá ${lead.name}, tudo bem? 😊

Meu nome é Francielly e gostaria de apresentar o Comanda Fácil, uma solução para modernizar o atendimento do seu estabelecimento.

Com o garçom virtual, o cliente aponta a câmera para o QR Code, acessa o cardápio digital e faz o pedido com praticidade, sem precisar chamar o garçom a todo momento. Sua equipe ganha agilidade e o estabelecimento organiza melhor os pedidos.

Assista ao vídeo de apresentação: https://shre.ink/ComandaFacil\n\nAcesse o painel do Comanda Fácil: https://shre.ink/PainelComandaFacil`
    const phone = lead.whatsapp.replace(/\\D/g, '')
    if (!phone) { window.alert('Telefone inválido para WhatsApp.'); return }
    const opened = window.open('https://wa.me/'+phone+'?text='+encodeURIComponent(message), '_blank', 'noopener,noreferrer')
    return Boolean(opened)
  }
  const approachFoodLead = (lead: FoodLead) => {
    // Reproduz a proteção do ProspecMap: não permite abordar empresa já cadastrada
    // na carteira nem estabelecimento que já consta no histórico de abordagens.
    const normalizeFoodName = (value: string) => value.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').trim().toLocaleLowerCase('pt-BR')
    const sameFoodBusiness = (saved: FoodLead) => (
      (normalizeFoodName(saved.name) === normalizeFoodName(lead.name)
        && normalizeFoodName(saved.city) === normalizeFoodName(lead.city)
        && normalizeFoodName(saved.state) === normalizeFoodName(lead.state))
      || Boolean(saved.whatsapp && lead.whatsapp && normalizePhone(saved.whatsapp, 'Brasil') === normalizePhone(lead.whatsapp, 'Brasil'))
    )
    const repeatedInWallet = foodLeads.some((saved) => saved.id !== lead.id && sameFoodBusiness(saved))
    const repeatedInHistory = foodApproachHistory.some(sameFoodBusiness)
    if (repeatedInWallet || repeatedInHistory) {
      window.alert('Estabelecimento repetido! Ele já está cadastrado ou já recebeu uma abordagem. O envio pelo WhatsApp foi bloqueado.')
      setFoodMessage('Abordagem bloqueada: estabelecimento repetido. Nenhuma mensagem foi enviada.')
      return
    }
    const day = approachDayKey()
    try {
      const saved = JSON.parse(window.localStorage.getItem('comandafacil-daily-approaches') || '{}')
      const count = saved.day === day ? Number(saved.count) || 0 : 0
      const nextCount = count + 1
      window.localStorage.setItem('comandafacil-daily-approaches', JSON.stringify({ day, count: nextCount }))
      setFoodDailyApproaches(nextCount)
      setFoodApproachHistory((current) => [{ ...lead, approachedAt: new Date().toISOString() } as FoodLead, ...current])
      setFoodLeads((current) => current.filter((item) => item.id !== lead.id))
    } catch {
      window.alert('Não foi possível registrar a abordagem neste navegador.')
      return
    }
    openFoodWhatsapp(lead)
    setFoodMessage(lead.name + ' foi registrada no histórico de abordagens. Próximo estabelecimento carregado.')
  }

  if (demoLead) return <EditorialDemoPage lead={demoLead} onBack={() => setDemoLead(null)} />
  return <main className="prospecmap-dashboard min-h-screen w-full min-w-0 overflow-x-hidden bg-[#0b1319] text-white">
    <header className="relative overflow-hidden bg-[#14283d] text-white"><div className="mx-auto max-w-6xl px-4 pb-7 pt-5 sm:px-6 lg:px-8"><div className="flex items-center justify-between gap-4 pr-28"><div className="flex items-center gap-3"><img src="/icon.svg" alt="Ícone do ProspecMap" className="size-10 rounded-2xl object-cover shadow-sm" /><div><p className="text-lg font-bold tracking-tight">ProspecMap</p><p className="text-xs text-slate-300">Prospecção de plaquinhas virtuais</p><p className="text-xs text-slate-300">{leads.length} leads na carteira</p></div></div></div><div className="mt-7"><p className="text-sm font-medium text-[#d9c28f]">Painel de prospecção</p><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Encontre sua próxima oportunidade.</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Encontre empresas, confira o contato e prepare uma mensagem personalizada para apresentar sua plaquinha virtual.</p></div><div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold text-slate-200"><span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5">1. Busque empresas</span><span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5">2. Confira o WhatsApp</span><span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5">3. Gere sua abordagem</span></div></div></header>
    <section className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 lg:px-8"><div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-[#142630] p-2">
      <button type="button" onClick={() => setActiveProject('main')} className={`rounded-xl px-3 py-3 text-sm font-bold ${activeProject === 'main' ? 'bg-white text-[#172b42]' : 'text-slate-300'}`}>ProspecMap</button>
      <button type="button" onClick={() => setActiveProject('food')} className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold ${activeProject === 'food' ? 'bg-emerald-400 text-[#08251d]' : 'text-slate-300'}`}><UtensilsCrossed className="size-4" />Comanda Fácil</button>
    </div></section>
    {activeProject === 'food' ? <div className="mx-auto max-w-6xl px-4 pb-12 pt-5 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-emerald-300/20 bg-gradient-to-br from-[#123a32] to-[#14283d] p-5 sm:p-7"><p className="text-xs font-bold uppercase tracking-wider text-emerald-300">Projeto independente · alimentação</p><h2 className="mt-2 text-2xl font-black text-white sm:text-3xl">Prospecção Comanda Fácil</h2><p className="mt-2 text-sm leading-6 text-slate-300">Busque exclusivamente restaurantes, pizzarias, lanchonetes e salgaderias. A carteira é separada do ProspecMap.</p></div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-slate-900"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Na carteira</p><p className="mt-2 text-3xl font-black">{foodLeads.length}</p><p className="mt-1 text-xs text-slate-500">Estabelecimentos disponíveis</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-slate-900"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Abordados</p><p className="mt-2 text-3xl font-black">{foodApproachHistory.length}</p><p className="mt-1 text-xs text-slate-500">No histórico</p></div>
        <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 sm:col-span-1"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total encontrado</p><p className="mt-2 text-3xl font-black">{foodLeads.length + foodApproachHistory.length}</p><p className="mt-1 text-xs text-slate-500">Carteira + abordagens</p></div>
      </div>
      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 sm:p-5"><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><UtensilsCrossed className="size-5" /></span><div><h3 className="font-bold">Busca automática de estabelecimentos</h3><p className="text-xs text-slate-500">O painel sorteia o tipo de negócio, a cidade e o estado. Não precisa preencher nada.</p></div></div>
        <button type="button" onClick={searchFoodBusinesses} disabled={foodLoading} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60 sm:w-auto">{foodLoading?<LoaderCircle className="size-4 animate-spin"/>:<Search className="size-4"/>}{foodLoading?'Buscando aleatoriamente...':'Buscar estabelecimentos'}</button>
        {foodError&&<p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{foodError}</p>}{foodMessage&&<p role="status" className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{foodMessage}</p>}
      </div>
      {foodLeads.length>0&&<div className="fixed inset-x-3 bottom-2 z-40 mx-auto w-auto max-w-md overflow-hidden rounded-xl bg-[#0b1820] p-1 shadow-2xl shadow-black/40 ring-1 ring-white/15"><div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#142630] px-3 py-2"><div className="min-w-0"><p className="truncate text-sm font-bold text-white">{foodLeads[0].name}</p><p className="text-[11px] text-slate-300">{foodFloatingMinimized ? "Cartão do estabelecimento minimizado" : "Cartão flutuante do estabelecimento"}</p></div><button type="button" onClick={()=>setFoodFloatingMinimized((value)=>!value)} aria-expanded={!foodFloatingMinimized} className="flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#bfa153]/60 bg-white/5 px-3 text-xs font-bold text-[#f0d78e] hover:bg-white/10">{foodFloatingMinimized?<><ChevronDown className="size-4"/>Expandir</>:<><ChevronDown className="size-4 rotate-180"/>Minimizar</>}</button></div>{!foodFloatingMinimized&&<article className="rounded-lg border border-white/10 bg-white p-3 text-slate-900"><div className="mb-3 flex items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-500">Estabelecimento 1 de {foodLeads.length}</span><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">{foodLeads.length} encontrados</span></div><h4 className="font-bold">{foodLeads[0].name}</h4><p className="mt-1 text-xs text-emerald-700">{foodLeads[0].niche} · {foodLeads[0].city}, {foodLeads[0].state}</p>{foodLeads[0].address&&<p className="mt-2 text-xs text-slate-500">{foodLeads[0].address}</p>}<p className="mt-2 text-xs text-slate-500">Telefone: {foodLeads[0].whatsapp}</p><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${foodLeads[0].whatsappCheck === 'Confirmado no WhatsApp' ? 'bg-emerald-50 text-[#347d79] ring-emerald-200' : foodLeads[0].whatsappCheck === 'Não encontrado no WhatsApp' ? 'bg-red-50 text-red-700 ring-red-200' : 'bg-amber-50 text-[#9a7b3f] ring-amber-200'}`}>WhatsApp: {foodLeads[0].whatsappCheck || 'Não verificado'}</span><a href={foodLeads[0].whatsapp.replace(/\\D/g, '') ? `https://wa.me/${foodLeads[0].whatsapp.replace(/\\D/g, '')}` : undefined} target="_blank" rel="noreferrer" aria-disabled={!foodLeads[0].whatsapp.replace(/\\D/g, '')} onClick={(event)=>{if(!foodLeads[0].whatsapp.replace(/\\D/g, '')) event.preventDefault()}} className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"><Search className="size-4"/>Conferir número no WhatsApp</a></div><div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#0b1820] px-3 py-2"><div><p className="text-[10px] font-semibold uppercase tracking-wide text-slate-300">Controle diário</p><p className={`text-xl font-black tabular-nums ${foodDailyApproaches>=20?"text-red-300":"text-emerald-300"}`}>{foodDailyApproaches}</p></div><div className="flex gap-2"><button type="button" onClick={()=>adjustFoodApproachCount(-1)} aria-label="Diminuir contador de envios do Comanda Fácil" className="flex size-9 items-center justify-center rounded-lg bg-white/10 text-lg font-bold text-white hover:bg-white/20">−</button><button type="button" onClick={()=>adjustFoodApproachCount(1)} aria-label="Aumentar contador de envios do Comanda Fácil" className="flex size-9 items-center justify-center rounded-lg bg-emerald-600 text-lg font-bold text-white hover:bg-emerald-500">+</button></div></div><div className="mt-3 flex gap-2"><button type="button" onClick={()=>approachFoodLead(foodLeads[0])} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#16834b] px-3 py-2.5 text-xs font-bold text-white"><MessageCircle className="size-4"/>Abordar pelo WhatsApp</button><button type="button" onClick={()=>setFoodLeads((cur)=>cur.filter((x)=>x.id!==foodLeads[0].id))} className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-600">Excluir</button></div></article>}</div>}
      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Registro de abordagens</p><h3 className="mt-1 text-lg font-bold text-slate-950">Histórico de estabelecimentos abordados</h3></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">{foodApproachHistory.length}</span></div>
        <label className="mb-3 block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Pesquisar no histórico</span><input type="search" value={foodHistorySearch} onChange={(event)=>setFoodHistorySearch(event.target.value)} placeholder="Digite nome, cidade ou nicho..." className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"/></label>
        {(()=>{const q=foodHistorySearch.trim().toLocaleLowerCase('pt-BR');const matches=foodApproachHistory.filter((entry)=>[entry.name,entry.city,entry.state,entry.niche,entry.whatsapp].some((value)=>value.toLocaleLowerCase('pt-BR').includes(q)));return matches.length===0?<p className="rounded-xl bg-slate-50 px-3 py-4 text-sm text-slate-500">{foodApproachHistory.length===0?'Os estabelecimentos abordados aparecerão aqui.':'Nenhum estabelecimento encontrado para essa pesquisa.'}</p>:<ul className="max-h-80 space-y-2 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin]">{matches.map((entry,index)=><li key={entry.id||index} className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-3 text-sm text-slate-700"><p className="font-bold text-slate-900">{entry.name}</p><p className="mt-1">Cidade: {entry.city}, {entry.state} · Nicho: {entry.niche}</p><p className="mt-1 text-xs text-slate-500">Telefone: {entry.whatsapp}{(entry as FoodLead & {approachedAt?:string}).approachedAt?' · Abordado em '+new Date((entry as FoodLead & {approachedAt?:string}).approachedAt!).toLocaleString('pt-BR'):''}</p></li>)}</ul>})()}
      </section>
    </div> : <> 
    <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total de leads</span><Building2 className="size-4 text-[#347d79]" /></div><p className="mt-3 text-3xl font-black tracking-tight text-slate-900">{leads.length}</p><p className="mt-1 text-xs text-slate-500">Empresas na carteira</p></div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-slate-500">A contactar</span><MessageCircle className="size-4 text-[#9a7b3f]" /></div><p className="mt-3 text-3xl font-black tracking-tight text-slate-900">{leads.filter((lead) => lead.status === 'A contactar').length}</p><p className="mt-1 text-xs text-slate-500/80">Próximas oportunidades</p></div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Em negociação</span><Sparkles className="size-4 text-[#347d79]" /></div><p className="mt-3 text-3xl font-black tracking-tight text-slate-900">{leads.filter((lead) => lead.status === 'Em negociação').length}</p><p className="mt-1 text-xs text-slate-500/80">Conversas em andamento</p></div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-slate-500">WhatsApp conferido</span><Check className="size-4 text-[#347d79]" /></div><p className="mt-3 text-3xl font-black tracking-tight text-slate-900">{leads.filter((lead) => lead.whatsappCheck === 'Confirmado no WhatsApp').length}</p><p className="mt-1 text-xs text-slate-500/80">Confirmados manualmente</p></div>
      </div>
    </section>
    
    <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
      <form onSubmit={searchGoogleMaps} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-[#347d79]"><MapPinned className="size-5" /></div>
          <div className="min-w-0"><h2 className="font-bold text-slate-900">Buscar empresas no Google Maps</h2><p className="mt-1 text-sm leading-5 text-slate-500">Escolha o mercado, informe os dados da região e pesquise empresas sem site. Duplicadas são ignoradas.</p></div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1" role="group" aria-label="Mercado da pesquisa">
          <button type="button" onClick={() => { setMapsCountry('BR'); setMapsState(''); setMapsCity(''); setMapsCities([]) }} className={`rounded-lg px-3 py-2.5 text-sm font-bold transition ${mapsCountry === 'BR' ? 'bg-white text-[#176b57] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Empresas nacionais</button>
          <button type="button" onClick={() => { setMapsCountry('US'); setMapsState(''); setMapsCity(''); setMapsCities([]) }} className={`rounded-lg px-3 py-2.5 text-sm font-bold transition ${mapsCountry === 'US' ? 'bg-white text-[#176b57] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Empresas internacionais</button>
        </div>
        <button type="button" onClick={generateUniqueSearchCombo} disabled={citiesLoading} className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#176b57] bg-emerald-50 px-4 py-3 text-sm font-bold text-[#176b57] hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50">{citiesLoading ? 'Gerando combinação...' : 'Gerar nicho, cidade e estado automaticamente (não repetir)'}</button>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1.5 text-sm font-semibold text-slate-700"><span style={{color:"#17252d"}}>Nicho / tipo de empresa</span><select style={{backgroundColor:"#f4f7f9",color:"#17252d",borderColor:"#aebdc6",colorScheme:"light",WebkitTextFillColor:"#17252d"}} value={mapsNiche} onChange={(e) => setMapsNiche(e.target.value)} className="h-11 min-w-0 rounded-xl border border-slate-200 bg-white px-3 font-normal outline-none focus:border-[#347d79]"><option value="">Selecione o nicho</option>{businessNiches.map((group) => <optgroup key={group.group} label={group.group}>{group.items.map((niche) => <option key={niche} value={niche}>{niche}</option>)}</optgroup>)}</select></label>
          <label className="grid gap-1.5 text-sm font-semibold text-slate-700"><span style={{color:"#17252d"}}>Cidade (gerada automaticamente)</span><select style={{backgroundColor:mapsState && !citiesLoading && mapsCities.length > 0 ? "#f4f7f9" : "#dce4e9",color:"#17252d",borderColor:"#aebdc6",colorScheme:"light",WebkitTextFillColor:"#17252d",opacity:1}} value={mapsCity} onChange={(e) => setMapsCity(e.target.value)} disabled={!mapsState || citiesLoading || mapsCities.length === 0} className="h-11 min-w-0 rounded-xl border border-slate-200 bg-white px-3 font-normal outline-none focus:border-[#347d79] disabled:bg-slate-100"><option value="">{!mapsState ? 'Selecione primeiro o estado' : citiesLoading ? 'Carregando cidades...' : 'Selecione a cidade'}</option>{mapsCities.map((city) => <option key={city} value={city}>{city}</option>)}</select></label>
          <label className="grid gap-1.5 text-sm font-semibold text-slate-700"><span style={{color:"#17252d"}}>{mapsCountry === 'BR' ? 'Estado' : 'Estado / região'}</span>{mapsCountry === 'BR' ? <select style={{backgroundColor:"#f4f7f9",color:"#17252d",borderColor:"#aebdc6",colorScheme:"light",WebkitTextFillColor:"#17252d"}} value={mapsState} onChange={(e) => setMapsState(e.target.value)} className="h-11 min-w-0 rounded-xl border border-slate-200 bg-white px-3 font-normal outline-none focus:border-[#347d79]"><option value="">Selecione o estado</option>{brazilStates.map((state) => <option key={state.uf} value={state.uf}>{state.name} ({state.uf})</option>)}</select> : <input value={mapsState} onChange={(e) => setMapsState(e.target.value)} placeholder="Ex.: California" className="h-11 min-w-0 rounded-xl border border-slate-200 bg-white px-3 font-normal text-slate-900 outline-none focus:border-[#347d79]" required />}</label>
        </div>
        <button type="submit" disabled={mapsLoading} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#176b57] px-4 text-sm font-bold text-white hover:bg-[#125642] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
          {mapsLoading ? <LoaderCircle className="size-4 animate-spin" /> : <Search className="size-4" />}{mapsLoading ? 'Pesquisando empresas...' : 'Pesquisar e importar empresas'}
        </button>
        {mapsError && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{mapsError}</p>}
        {mapsMessage && <p role="status" className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-slate-500">{mapsMessage}</p>}
      </form>
    </section>
    <section className="mx-auto mt-5 max-w-6xl px-4 sm:px-6 lg:px-8"><div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"><label className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-[#347d79]"><Search className="size-5 text-slate-400" /><span className="sr-only">Buscar leads</span><input value={search} onChange={(e) => setSearch(e.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" placeholder="Buscar por empresa, cidade ou nicho..." />{search && <button type="button" onClick={() => setSearch('')} aria-label="Limpar busca"><X className="size-4 text-slate-400" /></button>}</label><div className="mt-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400"><Filter className="size-3.5" /> Filtros rápidos</div><div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3"><FilterSelect label="Nicho" value={nicheFilter} options={['Todos', ...niches]} onChange={setNicheFilter} /><FilterSelect label="Status" value={statusFilter} options={['Todos', ...statuses]} onChange={(value) => setStatusFilter(value as 'Todos' | LeadStatus)} /><button type="button" onClick={clearFilters} className="h-10 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50">Limpar filtros</button></div></div></section>
    <section className="mx-auto w-full min-w-0 max-w-6xl px-3 pb-10 pt-6 sm:px-6 sm:pt-8 lg:px-8">{displayedLeads.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center"><Building2 className="mx-auto size-9 text-slate-300" /><p className="mt-3 font-semibold text-slate-700">Nenhum lead encontrado</p><p className="mt-1 text-sm text-slate-500">Ajuste os filtros ou adicione uma nova empresa.</p></div> : <div className="grid min-w-0 grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">{displayedLeads.slice(0, 1).map((lead) => <div key={lead.id} className="fixed inset-x-3 bottom-2 z-40 mx-auto w-auto max-w-md overflow-hidden rounded-xl bg-[#0b1820] p-1 shadow-2xl shadow-black/40 ring-1 ring-white/15"><div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#142630] px-3 py-2"><div className="min-w-0"><p className="truncate text-sm font-bold text-white">{lead.name}</p><p className="text-[11px] text-slate-300">{floatingLeadMinimized ? "Cartão da empresa minimizado" : "Cartão flutuante da empresa"}</p></div><button type="button" onClick={() => setFloatingLeadMinimized((value) => !value)} aria-expanded={!floatingLeadMinimized} className="flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#bfa153]/60 bg-white/5 px-3 text-xs font-bold text-[#f0d78e] hover:bg-white/10">{floatingLeadMinimized ? <><ChevronDown className="size-4" />Expandir</> : <><ChevronDown className="size-4 rotate-180" />Minimizar</>}</button></div>{!floatingLeadMinimized && <LeadCard lead={lead} onEdit={() => openEdit(lead)} onDelete={() => removeLead(lead.id)} onWhatsappSend={() => sendLeadToWhatsapp(lead.id)} canSendWhatsapp={true} onStatusChange={(status) => setLeads((current) => current.map((item) => item.id === lead.id ? { ...item, status } : item))} onWhatsappCheckChange={(whatsappCheck) => setLeads((current) => current.map((item) => item.id === lead.id ? { ...item, whatsappCheck } : item))} leadMarket={leadMarket} setLeadMarket={setLeadMarket} displayedCount={displayedLeads.length} dailyApproaches={dailyApproaches} adjustApproachCount={adjustApproachCount} />}</div>)}</div>}</section>
<section className="fixed right-3 top-2 z-50 w-auto rounded-xl bg-[#0b1820] p-1"><div className="inline-flex min-h-[88px] items-center justify-center rounded-xl border border-white/15 bg-[#14283d] px-4 py-2 shadow-lg"><div className="flex flex-col items-center justify-center"><span className={`text-2xl font-black tabular-nums leading-none ${dailyApproaches >= 20 ? "text-red-300" : "text-emerald-300"}`}>{dailyApproaches}</span><span className="mt-1 whitespace-nowrap text-[10px] font-semibold text-slate-300">Controle diário</span></div></div></section>
        <section className="mx-auto w-full max-w-6xl px-3 pb-10 sm:px-6 lg:px-8"><div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"><div className="mb-3 flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#347d79]">Registro de exclusões</p><h2 className="mt-1 text-lg font-bold text-slate-950">Histórico de empresas apagadas</h2></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{deletedCompanyHistory.length}</span></div><label className="mb-3 block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Pesquisar estabelecimento em tempo real</span><input type="search" value={deletedHistorySearch} onChange={(event) => setDeletedHistorySearch(event.target.value)} placeholder="Digite nome, cidade ou nicho..." className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#347d79] focus:ring-2 focus:ring-[#347d79]/15" /></label>{(() => { const q = deletedHistorySearch.trim().toLocaleLowerCase('pt-BR'); const matches = deletedCompanyHistory.filter((entry) => { const company = typeof entry === "string" ? { name: entry, city: "", state: "", country: "", niche: "", cep: "" } : entry; return !q || [company.name, company.city, company.state, company.country, company.niche, company.cep].some((value) => value.toLocaleLowerCase('pt-BR').includes(q)); }); return matches.length === 0 ? <p className="rounded-xl bg-slate-50 px-3 py-4 text-sm text-slate-500">{deletedCompanyHistory.length === 0 ? "As empresas apagadas aparecerão aqui com os dados disponíveis." : "Nenhum estabelecimento encontrado para essa pesquisa."}</p> : <ul className="max-h-64 space-y-2 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin]">{matches.map((entry, index) => { const company = typeof entry === "string" ? { name: entry, city: "Não informado", state: "", country: "Não informado", niche: "Não informado", cep: "Não informado" } : entry; return <li key={index} className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-3 text-sm text-slate-700"><p className="font-bold text-slate-900">{company.name}</p><p className="mt-1 font-medium">Cidade: {company.city}{company.state ? `, ${company.state}` : ""} · País: {company.country}</p><p className="mt-1 font-medium">Nicho: {company.niche} · CEP: {company.cep}</p><button type="button" onClick={() => { const mapsUrl = "mapsUrl" in company ? company.mapsUrl : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${company.name} ${company.city} ${company.state}`)}`; navigator.clipboard.writeText(mapsUrl).then(() => window.alert("Link do Google Maps copiado!")).catch(() => window.prompt("Copie o link do Google Maps:", mapsUrl)) }} className="mt-2 inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#347d79] hover:bg-slate-50">Copiar link do Google Maps</button></li> })}</ul> })()}</div></section>
    {isFormOpen && <LeadForm lead={editingLead} onClose={() => setIsFormOpen(false)} onSubmit={saveLead} />}
    </>}
  </main>
}


function SiteAdmin({ lead, sites, onCreate, onManage, busy, adminToken }: { lead: Lead; sites: SiteRecord[]; onCreate: () => void; onManage: (site: SiteRecord, action: 'confirm_payment' | 'publish' | 'unpublish') => void; busy: string | null; adminToken: string }) {
  const base = typeof window !== 'undefined' ? window.location.origin : 'https://mapsgoogle-three.vercel.app'
  return <section className="rounded-2xl border border-[#d8e2e5] bg-white p-4 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-[#347d79]">Prévia e publicação</p><p className="mt-1 text-sm text-slate-600">Crie um link exclusivo para {lead.name} e envie ao cliente.</p></div><button type="button" disabled={Boolean(busy)} onClick={onCreate} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#172b42] px-4 text-sm font-bold text-white disabled:opacity-50"><ExternalLink className="size-4" />{busy === lead.id ? 'Aguarde...' : 'Gerar link de prévia'}</button></div>{sites.map((site) => { const link = base + '/site/' + site.slug; return <div key={site.id} className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3"><a href={link} target="_blank" rel="noreferrer" className="break-all text-sm font-bold text-[#17665a] underline underline-offset-2">{link}</a><div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold"><span className={site.payment_status === 'paid' ? 'rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-800' : 'rounded-full bg-amber-100 px-2.5 py-1 text-amber-900'}>{site.payment_status === 'paid' ? 'Pix confirmado' : 'Aguardando Pix'}</span><span className={site.site_status === 'published' ? 'rounded-full bg-blue-100 px-2.5 py-1 text-blue-800' : 'rounded-full bg-slate-200 px-2.5 py-1 text-slate-700'}>{site.site_status === 'published' ? 'Publicado' : 'Somente prévia'}</span></div><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => navigator.clipboard.writeText(link)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700">Copiar link</button>{site.payment_status !== 'paid' && <button type="button" disabled={Boolean(busy)} onClick={() => onManage(site, 'confirm_payment')} className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-bold text-emerald-800 disabled:opacity-50">Confirmar Pix recebido</button>}{site.payment_status === 'paid' && site.site_status !== 'published' && <button type="button" disabled={Boolean(busy)} onClick={() => onManage(site, 'publish')} className="rounded-lg bg-[#166b53] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Publicar site</button>}{site.site_status === 'published' && <button type="button" disabled={Boolean(busy)} onClick={() => onManage(site, 'unpublish')} className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-700 disabled:opacity-50">Retirar do ar</button>}</div><SitePhotoManager siteId={site.id} token={adminToken} initialPhotos={site.site_data.photos || []} initialLogo={site.site_data.logoUrl || ''} /></div> })}</section>
}

function FilterSelect({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) { return <label className="relative"><span className="sr-only">Filtrar por {label}</span><select value={value} onChange={(e) => onChange(e.target.value)} className="h-10 w-full appearance-none rounded-lg border border-slate-200 bg-white px-2.5 pr-7 text-xs font-semibold text-slate-600 outline-none"><option value={options[0]}>{label}: {options[0]}</option>{options.slice(1).map((option) => <option key={option}>{option}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-3 size-3.5 text-slate-400" /></label> }
function LeadForm({ lead, onClose, onSubmit }: { lead: Lead | null; onClose: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) { return <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#172b42]/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><form onSubmit={onSubmit} className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-7" aria-label="Formulário de lead"><div className="mb-6 flex items-start justify-between"><div><p className="text-sm font-bold text-[#347d79]">{lead ? 'Editar cadastro' : 'Novo cadastro'}</p><h2 className="mt-1 text-2xl font-bold tracking-tight">{lead ? 'Atualizar lead' : 'Adicionar novo lead'}</h2></div><button type="button" onClick={onClose} aria-label="Fechar formulário" className="rounded-full p-2 text-slate-400 hover:bg-slate-100"><X className="size-5" /></button></div><div className="grid gap-4 sm:grid-cols-2"><Field label="Nome da empresa" name="name" placeholder="Ex: Café Central" defaultValue={lead?.name} required /><Field label="Nicho" name="niche" placeholder="Ex: Pizzaria" defaultValue={lead?.niche} required /><Field label="Cidade" name="city" placeholder="Ex: São Paulo" defaultValue={lead?.city} required /><Field label="Estado" name="state" placeholder="Ex: SP" defaultValue={lead?.state} maxLength={2} required /><Field label="País" name="country" placeholder="Brasil" defaultValue={lead?.country || 'Brasil'} required /><Field label="WhatsApp com DDD" name="whatsapp" placeholder="Ex: (11) 99999-9999" defaultValue={lead?.whatsapp} inputMode="tel" required /><label className="grid gap-1.5 text-sm font-semibold text-slate-700 sm:col-span-2">Status<select name="status" defaultValue={lead?.status || 'A contactar'} className="h-11 rounded-xl border border-slate-200 bg-white px-3 font-normal outline-none"><option>A contactar</option>{statuses.slice(1).map((status) => <option key={status}>{status}</option>)}</select></label><label className="grid gap-1.5 text-sm font-semibold text-slate-700 sm:col-span-2">Notas / observações<textarea name="notes" defaultValue={lead?.notes} placeholder="Anote o que percebeu no Google Maps..." rows={3} className="resize-none rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none" /></label></div><button type="submit" className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#172b42] font-bold text-white hover:bg-[#23445a]"><Check className="size-5" />{lead ? 'Salvar alterações' : 'Salvar lead'}</button></form></div> }
function Field({ label, name, placeholder, required, defaultValue, maxLength, inputMode }: { label: string; name: string; placeholder: string; required?: boolean; defaultValue?: string; maxLength?: number; inputMode?: 'tel' }) { return <label className="grid gap-1.5 text-sm font-semibold text-slate-700"><span>{label}</span><input name={name} placeholder={placeholder} defaultValue={defaultValue} required={required} maxLength={maxLength} inputMode={inputMode} className="h-11 rounded-xl border border-slate-200 px-3 font-normal outline-none placeholder:text-slate-400" /></label> }
function LeadCard({ lead, onEdit, onDelete, onWhatsappSend, canSendWhatsapp, onStatusChange, onWhatsappCheckChange, leadMarket, setLeadMarket, displayedCount, dailyApproaches, adjustApproachCount }: { lead: Lead; onEdit: () => void; onDelete: () => void; onWhatsappSend: () => boolean; canSendWhatsapp: boolean; onStatusChange: (status: LeadStatus) => void; onWhatsappCheckChange: (status: WhatsappCheck) => void; leadMarket: string; setLeadMarket: (market: 'Brasil' | 'Internacional') => void; displayedCount: number; dailyApproaches: number; adjustApproachCount: (delta: number) => void }) { const phone = normalizePhone(lead.whatsapp, lead.country); const whatsappTestUrl = `https://wa.me/${phone}`; const [plaquinhaMessage, setPlaquinhaMessage] = useState(''); useEffect(() => { if (!plaquinhaMessage) return; const timer = window.setTimeout(() => document.getElementById('whatsapp-send-' + lead.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120); return () => window.clearTimeout(timer); }, [plaquinhaMessage, lead.id]); const generatePlaquinhaMessage = () => { try { const name = String(lead.name || "sua empresa"); const messages = internationalMessages(lead).length ? internationalMessages(lead) : [
"Olá, " + name + "! Tudo bem? 😊\n\nSou o Francielly e trabalho com marketing e publicidade na LinkFácil QR. Apresento plaquinhas virtuais personalizadas para facilitar o acesso dos clientes ao Pix, à Avaliação no Google Maps, ao Wi-Fi, Instagram e WhatsApp.\n\nEu mesmo configuro as informações de " + name + " antes de entregar.\n\nValores:\n• 1 plaquinha: R$ 30\n• Conjunto com 5: de R$ 150 por R$ 100 na promoção de hoje\n\nSem mensalidade!\n\nVocê prefere receber uma prévia por vídeo de 14 segundos, mostrando apenas as plaquinhas, ou por link personalizado? Se escolher o link, qual modelo gostaria de ver: Pix, Avaliação no Google Maps, Wi-Fi, Instagram ou WhatsApp?",
"Oi, " + name + "! Como vai? 😊\n\nSou o Francielly e trabalho com marketing e publicidade na LinkFácil QR. Temos plaquinhas virtuais com opções como Pix, Avaliação no Google Maps, Wi-Fi, Instagram e WhatsApp. Antes da entrega, eu mesmo configuro tudo com as informações da empresa.\n\nCada plaquinha custa R$ 30. Hoje, o conjunto com as cinco está com uma condição especial: de R$ 150 por R$ 100.\n\nNão tem mensalidade.\n\nPosso enviar uma prévia para você conhecer. Prefere um vídeo de 14 segundos mostrando as plaquinhas ou um link personalizado? Caso escolha o link, qual modelo quer conhecer primeiro?",
"Olá, " + name + "! Espero que esteja bem.\n\nSou o Francielly, trabalho com marketing e publicidade na LinkFácil QR e estou apresentando plaquinhas virtuais personalizadas para empresas, com acesso ao Pix, à Avaliação no Google Maps, ao Wi-Fi, Instagram e WhatsApp.\n\nA configuração é feita por mim antes da entrega, conforme as informações do estabelecimento.\n\nPromoção de hoje:\n• Unidade: R$ 30\n• As 5 plaquinhas: de R$ 150 por R$ 100\n\nSem cobrança mensal.\n\nPara conhecer os modelos, você pode receber uma prévia por vídeo de 14 segundos ou por link personalizado. Se preferir o link, qual plaquinha gostaria de ver: Pix, Avaliação no Google Maps, Wi-Fi, Instagram ou WhatsApp?",
"Oi, " + name + "! Tudo certo? 👋\n\nSou o Francielly e trabalho com marketing e publicidade na LinkFácil QR. Faço a configuração de plaquinhas virtuais com Pix, Avaliação no Google Maps, Wi-Fi, Instagram e WhatsApp, personalizadas para sua empresa.\n\nOs valores são R$ 30 por unidade ou, na promoção de hoje, R$ 100 pelo conjunto com 5, cujo preço original é R$ 150. Sem mensalidade.\n\nQuer conhecer? Posso enviar uma prévia por vídeo de 14 segundos ou um link personalizado. Se escolher o link, me diga qual modelo gostaria de ver.",
"Olá, " + name + "! Tudo bem por aí? 😊\n\nSou o Francielly e trabalho com marketing e publicidade na LinkFácil QR. Gostaria de apresentar plaquinhas virtuais personalizadas para sua empresa, que podem reunir acessos ao Pix, à Avaliação no Google Maps, ao Wi-Fi, Instagram e WhatsApp.\n\nEu configuro as informações antes de entregar, para que as plaquinhas fiquem preparadas para uso.\n\nO valor é de R$ 30 por unidade. Hoje, o conjunto com as cinco está por R$ 100, em vez de R$ 150, sem mensalidade.\n\nSe tiver interesse em conhecer, posso enviar uma prévia por vídeo de 14 segundos ou por link personalizado. Qual formato prefere? Se optar pelo link, qual modelo quer ver primeiro?"
]; const selected = messages[Math.floor(Math.random() * messages.length)] || ''; const namedMessage = selected.replace(/Fabr[ií]cio/gi, 'Francielly'); const messageWithSender = /[¡¿áéíóúñ]/i.test(namedMessage) ? (namedMessage.includes('Francielly') ? namedMessage : namedMessage.replace(/\n\n/, '\n\nSoy Francielly, de LinkFácil QR.\n\n')) : (namedMessage.includes('Francielly') ? namedMessage : namedMessage.replace(/\n\n/, '\n\nI\'m Francielly from LinkFácil QR.\n\n')); setPlaquinhaMessage(messageWithSender); } catch (error) { console.error("Falha ao gerar mensagem de plaquinha:", error); } }; const normalizedPlaquinhaMessage = plaquinhaMessage.replace(/Fabr[ií]cio/gi, 'Francielly'); const plaquinhaUrl = `https://wa.me/${phone}?text=${encodeURIComponent(normalizedPlaquinhaMessage)}`; const whatsappCheck = lead.whatsappCheck || 'Não verificado'; const checkStyle = whatsappCheck === 'Confirmado no WhatsApp' ? 'bg-emerald-50 text-[#347d79] ring-emerald-200' : whatsappCheck === 'Não encontrado no WhatsApp' ? 'bg-red-50 text-red-700 ring-red-200' : 'bg-amber-50 text-[#9a7b3f] ring-amber-200'; return <article className="w-full min-w-0 overflow-hidden rounded-xl border border-slate-200/80 bg-white p-2 shadow-sm sm:p-2.5"><div className="flex min-w-0 items-start justify-between gap-2 sm:gap-3"><div className="flex min-w-0 items-start gap-2 sm:gap-3"><div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#1357a6]"><Building2 className="size-5" /></div><div className="min-w-0"><h3 className="break-words font-bold leading-5 text-slate-900">{lead.name}</h3><p className="mt-0.5 text-sm text-slate-500">{lead.niche}</p></div></div><span className={`max-w-[45%] shrink-0 whitespace-normal rounded-full px-2 py-1 text-center text-[10px] font-bold leading-4 ring-1 sm:px-2.5 sm:text-[11px] ${statusStyles[lead.status]}`}>{lead.status}</span></div><div className="mt-2 flex min-w-0 items-center gap-2 text-xs text-slate-600"><MapPin className="mt-0.5 size-4 shrink-0 text-[#347d79]" /><span className="min-w-0 break-words [overflow-wrap:anywhere]">{lead.city}, {lead.state} · {lead.country}</span></div>{lead.notes && <div className="mt-2 flex gap-2 rounded-lg bg-slate-50 p-2 text-xs leading-4 text-slate-600"><StickyNote className="mt-0.5 size-4 shrink-0 text-slate-400" /><p className="line-clamp-2 min-w-0 break-words [overflow-wrap:anywhere]">{lead.notes}</p></div>}<div className="mt-2 flex items-center justify-between gap-2"><span className={`inline-flex max-w-full whitespace-normal break-words rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${checkStyle}`}>WhatsApp: {whatsappCheck}</span><div className="flex shrink-0 items-center gap-1.5"><button type="button" onClick={() => adjustApproachCount(-1)} disabled={dailyApproaches <= 0} aria-label="Diminuir contador de mensagens" className="flex size-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-lg font-black text-slate-700 disabled:opacity-40">−</button><button type="button" onClick={() => adjustApproachCount(1)} aria-label="Aumentar contador de mensagens" className="flex size-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-lg font-black text-slate-700">+</button></div></div><div className="mt-2 grid min-w-0 grid-cols-2 gap-2"><a href={`https://wa.me/?text=${encodeURIComponent(phone)}`} target="_blank" rel="noreferrer" className="flex min-h-10 min-w-0 items-center justify-center gap-1 rounded-lg bg-[#087653] px-2 text-center text-[11px] font-bold leading-tight text-white hover:bg-[#066344] sm:text-xs"><MessageCircle className="size-4" />Enviar número da empresa</a><a href={canSendWhatsapp ? whatsappTestUrl : undefined} target={canSendWhatsapp ? "_blank" : undefined} rel={canSendWhatsapp ? "noreferrer" : undefined} aria-disabled={!canSendWhatsapp} tabIndex={canSendWhatsapp ? 0 : -1} onClick={(event) => { if (!canSendWhatsapp) event.preventDefault() }} className={"flex min-h-10 min-w-0 items-center justify-center gap-1 rounded-lg border px-2 text-center text-[11px] font-semibold leading-tight " + (canSendWhatsapp ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-50" : "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-70")}><Search className="size-4" />{canSendWhatsapp ? "Conferir número no WhatsApp" : "Conferência bloqueada fora do horário"}</a><div className="col-span-2 grid gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/60 p-2"><div><p className="text-sm font-bold text-emerald-950">Venda de plaquinha virtual</p><p className="mt-1 text-xs leading-5 text-emerald-900">Gere uma mensagem personalizada e revise antes de enviar.</p></div><button type="button" onClick={generatePlaquinhaMessage} className="flex h-9 min-w-0 items-center justify-center gap-2 rounded-lg bg-[#087653] px-3 text-xs font-bold text-white hover:bg-[#066344]"><Sparkles className="size-4" />Gerar mensagem</button>{plaquinhaMessage && <><label className="grid gap-1.5 text-xs font-bold text-emerald-950">Mensagem gerada<textarea readOnly value={normalizedPlaquinhaMessage} rows={2} className="w-full rounded-lg border border-emerald-200 bg-white px-2 py-1.5 text-xs font-normal leading-4 text-slate-800" /></label><a id={'whatsapp-send-' + lead.id} href={canSendWhatsapp ? plaquinhaUrl : undefined} target={canSendWhatsapp ? "_blank" : undefined} rel={canSendWhatsapp ? "noreferrer" : undefined} aria-disabled={!canSendWhatsapp} tabIndex={canSendWhatsapp ? 0 : -1} onClick={(event) => { event.preventDefault(); if (!canSendWhatsapp) return; if (onWhatsappSend()) window.open(plaquinhaUrl, "_blank", "noopener,noreferrer") }} className={"flex h-9 min-w-0 items-center justify-center gap-2 rounded-lg px-2 text-xs font-bold text-white sm:px-3 " + (canSendWhatsapp ? "bg-[#075e54] hover:bg-[#064e46]" : "cursor-not-allowed bg-slate-400 opacity-60")}><MessageCircle className="size-4" />{canSendWhatsapp ? "Enviar pelo WhatsApp" : "Envio bloqueado fora do horário"}</a></>}</div></div><div className="mt-1 flex min-w-0 items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-2"><div className="inline-flex min-w-0 rounded-lg bg-[#263740] p-1" role="tablist" aria-label="Mercado das empresas"><button type="button" role="tab" aria-selected={leadMarket === 'Brasil'} onClick={() => setLeadMarket('Brasil')} className={`rounded-md px-3 py-2 text-xs font-bold transition-colors ${leadMarket === 'Brasil' ? 'bg-[#d4af37] text-[#17212b] shadow-sm' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}>Brasil</button><button type="button" role="tab" aria-selected={leadMarket === 'Internacional'} onClick={() => setLeadMarket('Internacional')} className={`rounded-md px-3 py-2 text-xs font-bold transition-colors ${leadMarket === 'Internacional' ? 'bg-[#d4af37] text-[#17212b] shadow-sm' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}>Internacional</button></div><span className="shrink-0 rounded-full bg-[#263740] px-3 py-2 text-xs font-bold text-white">{displayedCount} encontradas</span></div><button type="button" onClick={onDelete} aria-label={`Excluir ${lead.name}`} className="shrink-0 rounded-xl border border-red-100 p-2.5 text-red-500 hover:bg-red-50"><Trash2 className="size-4" /></button></div></article> }

function EditorialDemoPage({ lead, onBack }: { lead: Lead; onBack: () => void }) {
  const phone = normalizePhone(lead.whatsapp)
  const wa = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(`Olá! Vi o site de ${lead.name} e gostaria de saber mais.`)}` : '#contato'
  const isFood = /pizza|restaurante|lanch|caf[eé]|padaria|hamburg|confeit|açai|açaí|delivery|comida/i.test(lead.niche)
  const isBeauty = /sal[aã]o|beleza|barbe|est[eé]tica|unha|cabelo|spa/i.test(lead.niche)
  const isAuto = /oficina|mec[aâ]n|auto|carro|pneu|funilaria|mot[oó]/i.test(lead.niche)
  const images = isFood ? ["https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1800&q=90", "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=85", "https://images.unsplash.com/photo-1555992336-03a23c7b20ee?auto=format&fit=crop&w=1000&q=85"] : isBeauty ? ["https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1800&q=90", "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=1000&q=85", "https://images.unsplash.com/photo-1600948836101-f9ffda59d250?auto=format&fit=crop&w=1000&q=85"] : isAuto ? ["https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1800&q=90", "https://images.unsplash.com/photo-1632823471565-1ecdf5c6f4f7?auto=format&fit=crop&w=1000&q=85", "https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=1000&q=85"] : ["https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1800&q=90", "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1000&q=85", "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=85"]
  const copy = isFood ? { eyebrow: 'Da cozinha para a sua mesa', hero: 'Sabor que fica na memória', intro: 'Tudo preparado com cuidado, no ritmo da sua cidade.', accent: '#d46b35' } : isBeauty ? { eyebrow: 'Seu tempo, seu estilo', hero: 'Um cuidado feito para você', intro: 'Um espaço para desacelerar, escolher e sair se sentindo bem.', accent: '#c995a8' } : isAuto ? { eyebrow: 'Confiança em cada detalhe', hero: 'Seu carro em boas mãos', intro: 'Diagnóstico claro, serviço cuidadoso e agilidade para você seguir.', accent: '#6f9eb7' } : { eyebrow: 'Feito para a sua rotina', hero: 'Uma boa escolha começa aqui', intro: 'Atendimento próximo, experiência e atenção em cada detalhe.', accent: '#c3a36b' }
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const faq = ['Preciso agendar antes de ir?', 'Quais serviços estão disponíveis?', 'Quanto tempo leva o atendimento?', 'Como consultar valores?']
  const services = ['Atendimento personalizado', 'Qualidade em cada detalhe', 'Conversa direta pelo WhatsApp']
  return <main className="editorial-demo min-h-screen overflow-x-hidden bg-[#0d0a08] text-[#eee5d9]">
    <header className="sticky top-0 z-50 border-b border-[#d5c2aa]/15 bg-[#0d0a08]/95 backdrop-blur-xl"><div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-8"><button type="button" onClick={onBack} className="text-left text-xs font-bold uppercase tracking-[0.18em] text-[#c8baa9] transition hover:text-white">← Voltar para o painel</button><div className="hidden text-center sm:block"><p className="font-serif text-lg">{lead.name}</p><p className="text-[9px] uppercase tracking-[0.3em] text-[#aa9b89]">{lead.niche} · {lead.city}, {lead.state}</p></div><a href={wa} target="_blank" rel="noreferrer" className="rounded-sm bg-[#d6d3cf] px-4 py-2.5 text-[10px] font-black uppercase tracking-[0.16em] text-[#17120f]">Agendar</a></div></header>
    <section id="inicio" className="relative isolate min-h-[720px] overflow-hidden"><img src={images[0]} alt="Imagem de destaque de {lead.name}" className="absolute inset-0 h-full w-full object-cover opacity-45" /><div className="absolute inset-0 bg-gradient-to-b from-[#0d0a08]/75 via-[#0d0a08]/35 to-[#0d0a08]" /><div className="relative mx-auto flex min-h-[720px] max-w-6xl flex-col justify-end px-5 pb-16 pt-24 sm:px-10 sm:pb-24"><div className="max-w-3xl"><p className="mb-7 flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.32em] text-[#b4a28e]"><span className="h-px w-10 bg-[#b4a28e]" />{copy.eyebrow}</p><h1 className="font-serif text-5xl leading-[.95] tracking-[-.045em] sm:text-7xl lg:text-8xl">{copy.hero}<span className="mt-3 block text-[#d6c7b7]">{lead.name}</span></h1><p className="mt-8 max-w-xl text-base leading-7 text-[#c6b8a7] sm:text-lg">{copy.intro} {lead.city}, {lead.state}.</p><div className="mt-9 flex flex-col gap-3 sm:flex-row"><a href={wa} target="_blank" rel="noreferrer" className="bg-[#d6d3cf] px-7 py-4 text-center text-xs font-black uppercase tracking-[0.2em] text-[#17120f] shadow-[0_0_35px_rgba(214,211,207,.2)]">Chamar no WhatsApp →</a><a href="#servicos" className="border border-[#d7c8b8]/45 px-7 py-4 text-center text-xs font-black uppercase tracking-[0.2em] text-[#eee5d9]">Ver serviços</a></div></div></div></section>
    <section className="border-y border-[#d5c2aa]/15 bg-[#17110d]"><div className="mx-auto grid max-w-6xl sm:grid-cols-3">{[['+2.000','atendimentos realizados'],['4,8','nota média'],['+12','serviços oferecidos']].map(([value,label]) => <div key={label} className="border-b border-[#d5c2aa]/15 px-6 py-9 last:border-0 sm:border-b-0 sm:border-r sm:px-10"><p className="font-serif text-5xl text-[#d4c3b0]">{value}</p><p className="mt-4 text-[10px] font-black uppercase tracking-[0.25em] text-[#a8947f]">{label}</p></div>)}</div></section>
    <section id="servicos" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24 sm:px-10"><p className="flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.3em] text-[#a8947f]"><span className="h-px w-10 bg-[#a8947f]" />01 · por que aqui</p><h2 className="mt-7 max-w-3xl font-serif text-4xl leading-tight sm:text-6xl">Uma experiência pensada para {lead.city}</h2><p className="mt-6 max-w-2xl text-[#b9aa99]">Tudo começa com uma conversa simples. Conheça o jeito {lead.name} de atender.</p><div className="mt-14 grid gap-4 md:grid-cols-3">{services.map((service, index) => <article key={service} className="border border-[#d5c2aa]/20 bg-[#15100c] p-7"><span className="font-serif text-4xl text-[#665545]">0{index + 1}</span><h3 className="mt-10 text-lg font-bold">{service}</h3><p className="mt-3 text-sm leading-6 text-[#a99784]">Cuidado, clareza e uma equipe pronta para receber você.</p></article>)}</div></section>
    <section id="sobre" className="border-y border-[#d5c2aa]/15 bg-[#17110d] px-5 py-24 sm:px-10"><div className="mx-auto max-w-6xl"><p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#a8947f]">02 · o espaço</p><h2 className="mt-6 max-w-3xl font-serif text-4xl sm:text-6xl">Feito por quem gosta de fazer bem feito</h2><p className="mt-6 max-w-2xl leading-7 text-[#b9aa99]">Uma casa local, construída com atenção ao que realmente importa: bons resultados, conversa honesta e uma experiência que dá vontade de repetir.</p><div className="mt-12 grid grid-cols-2 gap-2"><img src={images[1]} alt="Ambiente de {lead.name}" className="h-64 w-full object-cover sm:h-96" /><img src={images[2]} alt="Detalhe do trabalho de {lead.name}" className="h-64 w-full object-cover sm:h-96" /></div></div></section>
    <section id="duvidas" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24 sm:px-10"><p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#a8947f]">03 · perguntas frequentes</p><h2 className="mt-6 font-serif text-4xl sm:text-6xl">Antes de vir, as respostas</h2><div className="mt-10 border-t border-[#d5c2aa]/20">{faq.map((question,index) => <div key={question} className="border-b border-[#d5c2aa]/20"><button type="button" onClick={() => setOpenFaq(openFaq === index ? null : index)} className="flex w-full items-center justify-between py-6 text-left font-semibold"><span>{question}</span><span className="text-2xl font-light text-[#a8947f]">{openFaq === index ? '−' : '+'}</span></button>{openFaq === index && <p className="pb-6 pr-8 text-sm leading-6 text-[#a99784]">Fale com a equipe de {lead.name} pelo WhatsApp para confirmar os detalhes e receber uma orientação personalizada.</p>}</div>)}</div></section>
    <section id="contato" className="bg-[#17110d] px-5 py-24 text-center sm:px-10"><p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#a8947f]">04 · na agenda</p><h2 className="mx-auto mt-6 max-w-2xl font-serif text-4xl sm:text-6xl">Está na hora de dar um trato?</h2><p className="mx-auto mt-6 max-w-xl text-[#b9aa99]">Mande uma mensagem com o que você precisa e combine o melhor momento.</p><a href={wa} target="_blank" rel="noreferrer" className="mt-10 inline-flex bg-[#d6d3cf] px-8 py-5 text-xs font-black uppercase tracking-[0.2em] text-[#17120f]">Chamar no WhatsApp</a></section>
    <footer className="border-t border-[#d5c2aa]/15 px-5 py-12 sm:px-10"><div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="font-serif text-2xl">{lead.name}</p><p className="mt-2 text-xs uppercase tracking-[0.2em] text-[#a8947f]">{lead.niche} · {lead.city}, {lead.state}</p></div><p className="text-xs text-[#8e7d6d]">© 2026 · Imagens ilustrativas</p></div></footer>
    {phone && <a href={wa} target="_blank" rel="noreferrer" aria-label="Chamar no WhatsApp" className="fixed bottom-6 right-5 z-50 flex size-14 items-center justify-center rounded-full bg-[#d6d3cf] text-xl text-[#17120f] shadow-2xl transition hover:scale-105">◉</a>}
  </main>
}

function DemoPage({ lead, onBack }: { lead: Lead; onBack: () => void }) {
  const phone = normalizePhone(lead.whatsapp)
  const isFood = /pizza|restaurante|lanch|caf[eé]|padaria|hamburg|confeit|açai|açaí|delivery|comida/i.test(lead.niche)
  const isAuto = /oficina|mec[aâ]n|auto|carro|pneu|funilaria|mot[oó]/i.test(lead.niche)
  const isBeauty = /sal[aã]o|beleza|barbe|est[eé]tica|unha|cabelo|spa/i.test(lead.niche)
  const isHealth = /dent|cl[ií]nic|m[eé]dic|sa[uú]de|fisio|terap|psic[oó]log/i.test(lead.niche)
  const waText = "Olá! Gostaria de saber mais sobre os serviços de " + lead.name + "."
  const wa = phone ? "https://wa.me/" + phone + "?text=" + encodeURIComponent(waText) : ""
  const images = isFood
    ? [
        { src: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1800&q=90", alt: "Pizza artesanal preparada na hora" },
        { src: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1100&q=85", alt: "Interior acolhedor de restaurante" },
        { src: "https://images.unsplash.com/photo-1555992336-03a23c7b20ee?auto=format&fit=crop&w=1100&q=85", alt: "Mesa preparada para uma refeição" },
      ]
    : isAuto
    ? [
        { src: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1800&q=90", alt: "Especialista trabalhando em um veículo" },
        { src: "https://images.unsplash.com/photo-1632823471565-1ecdf5c6f4f7?auto=format&fit=crop&w=1100&q=85", alt: "Detalhes de um automóvel" },
        { src: "https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=1100&q=85", alt: "Manutenção automotiva" },
      ]
    : isBeauty
    ? [
        { src: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1800&q=90", alt: "Interior elegante de salão de beleza" },
        { src: "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=1100&q=85", alt: "Espaço profissional de beleza" },
        { src: "https://images.unsplash.com/photo-1600948836101-f9ffda59d250?auto=format&fit=crop&w=1100&q=85", alt: "Ambiente de cuidados pessoais" },
      ]
    : isHealth
    ? [
        { src: "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1800&q=90", alt: "Recepção de clínica contemporânea" },
        { src: "https://images.unsplash.com/photo-1631815588090-d4bfec5b1ccb?auto=format&fit=crop&w=1100&q=85", alt: "Ambiente clínico organizado" },
        { src: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1100&q=85", alt: "Profissional de saúde em atendimento" },
      ]
    : [
        { src: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1800&q=90", alt: "Espaço profissional contemporâneo" },
        { src: "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1100&q=85", alt: "Ambiente de trabalho organizado" },
        { src: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1100&q=85", alt: "Espaço profissional acolhedor" },
      ]
  const theme = isFood
    ? { page: "bg-[#fbf7f0]", ink: "text-[#251914]", muted: "text-[#77665c]", accent: "text-[#a93f26]", solid: "bg-[#a93f26] hover:bg-[#87301d]", soft: "bg-[#f3e4d8]", border: "border-[#e8d7c8]", dark: "bg-[#211611]", darkText: "text-white", eyebrow: "Da nossa cozinha para a sua mesa", headline: "Feito com cuidado. Servido com carinho.", section: "Uma boa experiência começa aqui.", cta: "Vamos preparar seu próximo momento?" }
    : isAuto
    ? { page: "bg-[#f4f6f8]", ink: "text-[#122131]", muted: "text-[#607080]", accent: "text-[#167e9b]", solid: "bg-[#087e9e] hover:bg-[#06647d]", soft: "bg-[#e0f3f7]", border: "border-[#dce5eb]", dark: "bg-[#0c1a28]", darkText: "text-white", eyebrow: "Cuidado técnico em cada detalhe", headline: "Seu veículo merece atenção especializada.", section: "O cuidado certo para seguir em frente.", cta: "Vamos conversar sobre seu veículo?" }
    : isBeauty
    ? { page: "bg-[#fcf7f8]", ink: "text-[#34232e]", muted: "text-[#806b78]", accent: "text-[#a6537b]", solid: "bg-[#a6537b] hover:bg-[#874061]", soft: "bg-[#f5e5ed]", border: "border-[#ead6e0]", dark: "bg-[#2b1a26]", darkText: "text-white", eyebrow: "Seu momento de cuidado", headline: "Beleza com personalidade. Cuidado em cada detalhe.", section: "Um espaço pensado para você.", cta: "Seu próximo momento começa aqui." }
    : isHealth
    ? { page: "bg-[#f7fbfa]", ink: "text-[#163431]", muted: "text-[#627c78]", accent: "text-[#247f76]", solid: "bg-[#247f76] hover:bg-[#1b665f]", soft: "bg-[#e2f2ef]", border: "border-[#d8e9e5]", dark: "bg-[#123431]", darkText: "text-white", eyebrow: "Acolhimento e atenção", headline: "Cuidado profissional com você no centro.", section: "Informação clara para cuidar melhor.", cta: "Dê o primeiro passo com tranquilidade." }
    : { page: "bg-[#f7f8fa]", ink: "text-[#172334]", muted: "text-[#667487]", accent: "text-[#347a75]", solid: "bg-[#183d43] hover:bg-[#24545a]", soft: "bg-[#e4efee]", border: "border-[#e0e5e9]", dark: "bg-[#132632]", darkText: "text-white", eyebrow: "Atendimento próximo e profissional", headline: "Uma boa escolha começa com uma boa conversa.", section: "Conheça a empresa de perto.", cta: "Vamos conversar sobre o que você precisa?" }
  const services = isFood
    ? [{ title: "Cardápio e especialidades", desc: "Descubra as opções disponíveis e escolha o que combina com seu momento.", image: images[0] }, { title: "Pedidos e encomendas", desc: "Consulte opções, valores e formas de fazer seu pedido diretamente com a equipe.", image: images[1] }, { title: "Uma experiência especial", desc: "Tire suas dúvidas e combine os detalhes para aproveitar melhor sua visita.", image: images[2] }]
    : isAuto
    ? [{ title: "Avaliação do veículo", desc: "Conte o que está acontecendo e consulte as opções de avaliação disponíveis.", image: images[0] }, { title: "Serviços automotivos", desc: "Conheça os serviços oferecidos e confirme qual atende à necessidade do seu veículo.", image: images[1] }, { title: "Orçamento e orientação", desc: "Converse com a equipe, tire dúvidas e confirme os próximos passos antes de decidir.", image: images[2] }]
    : isBeauty
    ? [{ title: "Serviços de beleza", desc: "Conheça as opções de cuidado e encontre o atendimento que combina com seu estilo.", image: images[0] }, { title: "Agende seu momento", desc: "Consulte horários e combine sua visita com a equipe.", image: images[1] }, { title: "Cuidado personalizado", desc: "Conte o que procura para receber informações sobre as opções disponíveis.", image: images[2] }]
    : isHealth
    ? [{ title: "Conheça os atendimentos", desc: "Consulte as informações sobre os serviços e especialidades disponíveis.", image: images[0] }, { title: "Agendamento", desc: "Converse com a equipe para verificar horários e orientações para a primeira consulta.", image: images[1] }, { title: "Informação e acolhimento", desc: "Tire dúvidas sobre o atendimento e saiba como se preparar para o primeiro contato.", image: images[2] }]
    : [{ title: "Conheça os serviços", desc: "Veja as opções disponíveis e encontre a solução mais adequada à sua necessidade.", image: images[0] }, { title: "Atendimento próximo", desc: "Fale diretamente com a equipe para entender as possibilidades e esclarecer dúvidas.", image: images[1] }, { title: "Solicite informações", desc: "Consulte condições, disponibilidade e os próximos passos para contratar.", image: images[2] }]
  const faqs = [
    { q: "Quais serviços estão disponíveis?", a: "Fale com a equipe para conhecer os serviços oferecidos e confirmar qual opção atende à sua necessidade." },
    { q: "Como consultar valores e disponibilidade?", a: "Entre em contato para confirmar valores, horários e condições atualizadas antes de contratar." },
    { q: "Onde a empresa está localizada?", a: "A empresa atende em " + lead.city + ", " + lead.state + ". Entre em contato para confirmar o endereço completo e as orientações para chegar." },
    { q: "Como faço para agendar ou solicitar atendimento?", a: "Use o botão de contato nesta página para conversar diretamente com a empresa e combinar os próximos passos." },
  ]
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const navItems = [{ label: "Serviços", href: "#servicos" }, { label: "A empresa", href: "#sobre" }, { label: "Perguntas", href: "#duvidas" }]
  const heroCopy = <div className="relative z-10 max-w-2xl">
    <p className={"inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.22em] " + (isBeauty ? "text-white/80" : isFood || isAuto ? "text-white/75" : theme.accent)}><span className={"h-px w-8 " + (isBeauty || isFood || isAuto ? "bg-current" : "bg-current")} />{theme.eyebrow}</p>
    <h1 className={"mt-6 text-4xl font-semibold leading-[1.04] tracking-[-0.045em] sm:text-6xl lg:text-7xl " + ((isBeauty || isFood) ? "font-serif" : "font-sans font-black")}>{lead.name}<span className={"mt-4 block " + (isBeauty || isFood || isAuto ? "text-white/80" : "text-[#6b8581]")}>{theme.headline}</span></h1>
    <p className={"mt-6 max-w-xl text-base leading-7 sm:text-lg sm:leading-8 " + (isFood || isAuto || isBeauty ? "text-white/78" : theme.muted)}>Conheça nosso trabalho, consulte as opções disponíveis e fale diretamente com a equipe em {lead.city}, {lead.state}.</p>
    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      {wa && <a href={wa} target="_blank" rel="noreferrer" className={"inline-flex min-h-14 items-center justify-center gap-3 rounded-full px-6 py-4 text-sm font-extrabold text-white shadow-xl transition duration-300 hover:-translate-y-0.5 " + theme.solid}><MessageCircle className="size-5" />{isFood ? "Consultar cardápio e pedidos" : isBeauty ? "Agendar pelo WhatsApp" : isAuto ? "Solicitar orçamento" : isHealth ? "Consultar atendimento" : "Falar com a equipe"}<ArrowRight className="size-4" /></a>}
      <a href="#servicos" className={"inline-flex min-h-14 items-center justify-center gap-2 rounded-full border px-6 py-4 text-sm font-bold transition hover:bg-black/5 " + (isFood || isAuto || isBeauty ? "border-white/35 text-white hover:bg-white/10" : "border-slate-300 text-slate-700")}>Conhecer os serviços<ArrowRight className="size-4" /></a>
    </div>
    <div className={"mt-8 flex items-center gap-3 text-sm " + (isFood || isAuto || isBeauty ? "text-white/70" : theme.muted)}><MapPin className="size-4 shrink-0" /><span>{lead.city}, {lead.state}, Brasil</span><span className="mx-1 h-1 w-1 rounded-full bg-current opacity-50" /><span>Atendimento direto</span></div>
  </div>
  return <main className={theme.page + " min-h-screen overflow-hidden " + theme.ink}>
    <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-7 lg:px-10">
        <a href="#inicio" onClick={() => setMenuOpen(false)} className="flex min-w-0 items-center gap-3">
          <span className={"flex size-11 shrink-0 items-center justify-center rounded-xl text-white " + theme.dark}><Building2 className="size-5" /></span>
          <span className="min-w-0"><span className="block max-w-[58vw] truncate text-base font-extrabold tracking-tight sm:max-w-none sm:text-lg">{lead.name}</span><span className={"block truncate text-[10px] font-bold uppercase tracking-[0.13em] " + theme.muted}>{lead.niche} · {lead.city}</span></span>
        </a>
        <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex" aria-label="Navegação principal">{navItems.map((item) => <a key={item.href} href={item.href} className="transition hover:text-slate-950">{item.label}</a>)}</nav>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)} className="rounded-full border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 md:hidden">{menuOpen ? "Fechar" : "Menu"}</button>
          {wa ? <a href={wa} target="_blank" rel="noreferrer" className={"inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-extrabold text-white transition hover:brightness-110 " + theme.solid}><MessageCircle className="size-4" /><span className="hidden sm:inline">Entre em contato</span><span className="sm:hidden">Contato</span></a> : <a href="#contato" className={"rounded-full px-4 py-2.5 text-sm font-bold text-white " + theme.solid}>Contato</a>}
        </div>
      </div>
      {menuOpen && <nav className="grid grid-cols-2 gap-2 border-t border-slate-100 bg-white p-4 text-sm font-semibold text-slate-700 md:hidden">{[...navItems, { label: "Contato", href: "#contato" }].map((item) => <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)} className="rounded-xl bg-slate-50 px-4 py-3">{item.label}</a>)}</nav>}
    </header>
    {isFood ? <section id="inicio" className={"relative isolate overflow-hidden " + theme.dark + " text-white"}>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(169,63,38,.32),transparent_55%)]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_.95fr] lg:gap-14 lg:px-10 lg:py-24">
        {heroCopy}
        <div className="relative min-h-[360px] sm:min-h-[510px]"><div className="absolute inset-4 rotate-3 rounded-[2rem] border border-white/10" /><img src={images[0].src} alt={images[0].alt} className="absolute inset-0 h-full w-full rounded-[1.75rem] object-cover shadow-2xl" fetchPriority="high" /><div className="absolute inset-0 rounded-[1.75rem] bg-gradient-to-t from-[#1b100c]/75 via-transparent to-transparent" /><div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/15 bg-[#211611]/70 p-5 backdrop-blur-md sm:bottom-7 sm:left-7 sm:right-7"><p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-white/65">Uma experiência para saborear</p><p className="mt-2 text-xl font-semibold sm:text-2xl">{lead.name}</p><p className="mt-1 text-sm text-white/70">{lead.city}, {lead.state}</p></div></div>
      </div>
    </section> : isBeauty ? <section id="inicio" className="relative isolate min-h-[650px] overflow-hidden bg-[#281a25] text-white sm:min-h-[740px]">
      <img src={images[0].src} alt={images[0].alt} className="absolute inset-0 h-full w-full object-cover object-center" fetchPriority="high" /><div className="absolute inset-0 bg-gradient-to-r from-[#21151f]/95 via-[#21151f]/75 to-[#21151f]/15" /><div className="absolute inset-0 bg-gradient-to-t from-[#21151f]/60 via-transparent to-transparent" />
      <div className="relative mx-auto flex min-h-[650px] max-w-7xl items-center px-5 py-16 sm:min-h-[740px] sm:px-8 lg:px-10">{heroCopy}<div className="absolute bottom-7 right-7 hidden max-w-xs border-l border-white/50 pl-5 text-sm leading-6 text-white/75 lg:block">Seu tempo. Seu estilo. Um atendimento pensado para você.</div></div>
    </section> : isAuto ? <section id="inicio" className="relative isolate min-h-[650px] overflow-hidden bg-[#0c1a28] text-white sm:min-h-[720px]">
      <img src={images[0].src} alt={images[0].alt} className="absolute inset-0 h-full w-full object-cover" fetchPriority="high" /><div className="absolute inset-0 bg-gradient-to-r from-[#071521]/95 via-[#0c1a28]/80 to-[#0c1a28]/25" /><div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0c1a28] to-transparent" />
      <div className="relative mx-auto flex min-h-[650px] max-w-7xl items-center px-5 py-16 sm:min-h-[720px] sm:px-8 lg:px-10">{heroCopy}</div>
      <div className="relative mx-auto grid max-w-7xl gap-3 px-5 pb-8 sm:grid-cols-3 sm:px-8 lg:px-10">{["Avaliação e orientação", "Serviços sob consulta", "Orçamento direto"].map((item, i) => <div key={item} className="flex items-center gap-3 border-t border-white/20 py-4 text-sm font-semibold text-white/85"><span className="text-xs font-black text-cyan-300">{"0" + (i + 1)}</span>{item}</div>)}</div>
    </section> : <section id="inicio" className="relative overflow-hidden">
      <div className="absolute right-[-10%] top-[-15%] h-[34rem] w-[34rem] rounded-full bg-current opacity-[0.035] blur-3xl" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_.9fr] lg:gap-16 lg:px-10 lg:py-24">
        {heroCopy}
        <div className="relative min-h-[340px] overflow-hidden rounded-[1.75rem] sm:min-h-[500px]"><img src={images[0].src} alt={images[0].alt} className="absolute inset-0 h-full w-full object-cover" fetchPriority="high" /><div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" /><div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/20 bg-white/15 p-5 text-white backdrop-blur-md sm:bottom-7 sm:left-7 sm:right-7"><p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/70">Conheça a empresa</p><p className="mt-2 text-xl font-bold">{lead.name}</p><p className="mt-1 text-sm text-white/80">{lead.city}, {lead.state}</p></div></div>
      </div>
    </section>}
    <section className={"border-y " + theme.border + " bg-white"}>
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-0 px-5 sm:grid-cols-3 sm:px-8 lg:px-10">{[{ title: "Atendimento direto", desc: "Converse com a equipe", icon: MessageCircle }, { title: "Presença local", desc: lead.city + ", " + lead.state, icon: MapPin }, { title: "Informação clara", desc: "Tire suas dúvidas antes de decidir", icon: ShieldCheck }].map((item, i) => <div key={item.title} className={"flex items-center gap-4 py-5 sm:px-5 sm:py-7 " + (i ? "border-t border-slate-100 sm:border-l sm:border-t-0" : "")}><span className={"flex size-11 shrink-0 items-center justify-center rounded-xl " + theme.soft + " " + theme.accent}><item.icon className="size-5" /></span><div><p className="font-extrabold">{item.title}</p><p className="mt-1 text-sm text-slate-500">{item.desc}</p></div></div>)}</div>
    </section>
    <section id="servicos" className="scroll-mt-24 mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between"><div className="max-w-2xl"><p className={"text-[10px] font-black uppercase tracking-[0.24em] " + theme.accent}>Conheça nosso trabalho</p><h2 className={"mt-4 text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-5xl " + ((isBeauty || isFood) ? "font-serif" : "font-sans font-black")}>{theme.section}</h2><p className={"mt-4 max-w-xl leading-7 " + theme.muted}>Informações objetivas para você conhecer as opções e falar com a equipe sobre o que precisa.</p></div>{wa && <a href={wa} target="_blank" rel="noreferrer" className={"inline-flex w-fit items-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold text-white transition hover:-translate-y-0.5 " + theme.solid}>Consultar pelo WhatsApp<ArrowRight className="size-4" /></a>}</div>
      <div className="mt-10 grid gap-5 md:grid-cols-3">{services.map((service, i) => <article key={service.title} className={"group overflow-hidden rounded-[1.5rem] border bg-white transition duration-500 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-slate-950/[0.08] " + theme.border}><div className="relative h-56 overflow-hidden sm:h-64"><img src={service.image.src} alt={service.image.alt} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" loading="lazy" /><div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" /><span className="absolute bottom-4 left-4 text-xs font-black tracking-[0.18em] text-white">0{i + 1}</span></div><div className="p-6 sm:p-7"><h3 className="text-xl font-extrabold tracking-tight">{service.title}</h3><p className={"mt-3 min-h-[72px] text-sm leading-6 " + theme.muted}>{service.desc}</p><a href={wa || "#contato"} target={wa ? "_blank" : undefined} rel={wa ? "noreferrer" : undefined} className={"mt-5 inline-flex items-center gap-2 text-sm font-extrabold " + theme.accent}>Consultar detalhes<ArrowRight className="size-4 transition group-hover:translate-x-1" /></a></div></article>)}</div>
    </section>
    <section id="sobre" className="scroll-mt-24 bg-white">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[.95fr_1.05fr] lg:gap-16 lg:px-10">
        <div className={"relative min-h-[350px] overflow-hidden rounded-[1.5rem] sm:min-h-[510px] " + (isBeauty ? "order-2 lg:order-1" : "")}><img src={images[1].src} alt={images[1].alt} className="absolute inset-0 h-full w-full object-cover" loading="lazy" /><div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" /><div className="absolute bottom-5 left-5 right-5 text-white sm:bottom-7 sm:left-7"><p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/70">Nossa localização</p><p className="mt-2 text-2xl font-bold">{lead.city}, {lead.state}</p></div></div>
        <div className={isBeauty ? "order-1 lg:order-2" : ""}><p className={"text-[10px] font-black uppercase tracking-[0.24em] " + theme.accent}>Sobre {lead.name}</p><h2 className={"mt-4 text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-5xl " + ((isBeauty || isFood) ? "font-serif" : "font-sans font-black")}>Um atendimento pensado para as pessoas.</h2><p className={"mt-6 leading-8 " + theme.muted}>{lead.name} está em {lead.city}, {lead.state}. Esta página reúne informações para ajudar você a conhecer a empresa e iniciar uma conversa com a equipe.</p><p className={"mt-4 leading-8 " + theme.muted}>Entre em contato para confirmar os serviços, valores, horários e condições atualizadas. A equipe poderá orientar você de acordo com sua necessidade.</p><div className="mt-7 space-y-4">{["Converse diretamente com a equipe", "Consulte informações antes de decidir", "Combine os próximos passos com clareza"].map((item) => <div key={item} className="flex items-center gap-3"><span className={"flex size-8 shrink-0 items-center justify-center rounded-full " + theme.soft + " " + theme.accent}><Check className="size-4" /></span><span className="text-sm font-bold text-slate-700">{item}</span></div>)}</div>{wa && <a href={wa} target="_blank" rel="noreferrer" className={"mt-8 inline-flex min-h-12 items-center gap-2 rounded-full px-5 py-3.5 text-sm font-extrabold text-white transition hover:-translate-y-0.5 " + theme.solid}>Falar com a equipe<MessageCircle className="size-4" /></a>}</div>
      </div>
    </section>
    <section className={theme.dark + " " + theme.darkText}>
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[.8fr_1.2fr] lg:items-center lg:px-10"><div><p className="text-[10px] font-black uppercase tracking-[0.24em] text-white/55">Como começar</p><h2 className={"mt-4 text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-4xl " + ((isBeauty || isFood) ? "font-serif" : "font-sans font-black")}>Um primeiro contato, sem complicação.</h2><p className="mt-4 max-w-md text-sm leading-7 text-white/65">Conte o que você procura e receba as informações necessárias diretamente da empresa.</p></div><div className="grid gap-3 sm:grid-cols-3">{[{ n: "01", title: "Fale conosco", desc: "Conte sua necessidade ou dúvida." }, { n: "02", title: "Consulte opções", desc: "Conheça os serviços e condições." }, { n: "03", title: "Combine os detalhes", desc: "Confirme os próximos passos." }].map((item) => <div key={item.n} className="border-t border-white/20 pt-5"><p className={"text-xs font-black tracking-[0.2em] " + (isAuto ? "text-cyan-300" : "text-white/45")}>{item.n}</p><h3 className="mt-4 font-extrabold">{item.title}</h3><p className="mt-2 text-sm leading-6 text-white/60">{item.desc}</p></div>)}</div></div>
    </section>
    <section id="duvidas" className="scroll-mt-24 bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[.75fr_1.25fr] lg:px-10"><div><p className={"text-[10px] font-black uppercase tracking-[0.24em] " + theme.accent}>Perguntas frequentes</p><h2 className={"mt-4 text-3xl font-semibold tracking-[-0.04em] sm:text-5xl " + ((isBeauty || isFood) ? "font-serif" : "font-sans font-black")}>Informações importantes.</h2><p className={"mt-5 leading-7 " + theme.muted}>Se sua dúvida não estiver aqui, fale com a equipe para receber uma orientação direta.</p>{wa && <a href={wa} target="_blank" rel="noreferrer" className={"mt-6 inline-flex items-center gap-2 text-sm font-extrabold " + theme.accent}>Perguntar pelo WhatsApp<MessageCircle className="size-4" /></a>}</div><div className="space-y-3">{faqs.map((faq, i) => <div key={faq.q} className={"overflow-hidden rounded-2xl border bg-white " + theme.border}><button type="button" aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? null : i)} className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left font-bold transition hover:bg-slate-50"><span>{faq.q}</span><span className={"flex size-8 shrink-0 items-center justify-center rounded-full " + theme.soft + " " + theme.accent}><ChevronDown className={"size-4 transition " + (openFaq === i ? "rotate-180" : "")} /></span></button>{openFaq === i && <p className={"px-5 pb-5 text-sm leading-7 " + theme.muted}>{faq.a}</p>}</div>)}</div></div>
    </section>
    <section id="contato" className={"scroll-mt-24 " + theme.page}>
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24 lg:px-10"><div className={"relative overflow-hidden rounded-[1.75rem] px-6 py-10 sm:px-10 sm:py-14 lg:px-14 " + theme.dark + " text-white"}><div className="absolute -right-20 -top-24 size-72 rounded-full border border-white/10" /><div className="absolute -right-8 -top-12 size-48 rounded-full border border-white/10" /><div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center"><div className="max-w-2xl"><p className="text-[10px] font-black uppercase tracking-[0.24em] text-white/55">Entre em contato</p><h2 className={"mt-4 text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-5xl " + ((isBeauty || isFood) ? "font-serif" : "font-sans font-black")}>{theme.cta}</h2><p className="mt-4 leading-7 text-white/65">Fale com {lead.name} em {lead.city}, {lead.state}, e consulte as informações de que precisa.</p></div><div className="relative flex flex-col gap-3 sm:flex-row lg:flex-col">{wa && <a href={wa} target="_blank" rel="noreferrer" className={"inline-flex min-h-14 items-center justify-center gap-2 rounded-full px-6 py-4 text-sm font-extrabold text-white " + theme.solid}><MessageCircle className="size-5" />Conversar pelo WhatsApp<ArrowRight className="size-4" /></a>}<a href="#inicio" className="inline-flex min-h-14 items-center justify-center rounded-full border border-white/20 px-6 py-4 text-sm font-bold text-white/80 transition hover:bg-white/10">Voltar ao início</a></div></div></div></div>
    </section>
    <footer className="border-t border-black/[0.06] bg-white"><div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10"><div><p className="font-extrabold">{lead.name}</p><p className={"mt-1 text-sm " + theme.muted}>{lead.niche} · {lead.city}, {lead.state}</p><p className="mt-2 text-xs text-slate-400">© {new Date().getFullYear()} {lead.name}. Todos os direitos reservados.</p></div><div className="flex flex-wrap gap-x-5 gap-y-3 text-sm font-semibold text-slate-500"><a href="#inicio" className="hover:text-slate-900">Início</a><a href="#servicos" className="hover:text-slate-900">Serviços</a><a href="#sobre" className="hover:text-slate-900">A empresa</a><button type="button" onClick={onBack} className="inline-flex items-center gap-1 hover:text-slate-900"><ArrowLeft className="size-4" />Voltar ao ProspecMap</button></div></div><div className="border-t border-slate-100 px-5 py-3 text-center text-[10px] text-slate-400">Prévia demonstrativa. As imagens são ilustrativas; substitua por fotos reais e confirme as informações antes de publicar.</div></footer>
    {wa && <a href={wa} target="_blank" rel="noreferrer" aria-label="Conversar pelo WhatsApp" className={"fixed bottom-5 right-5 z-40 flex size-14 items-center justify-center rounded-full text-white shadow-xl transition duration-300 hover:scale-105 " + theme.solid}><MessageCircle className="size-7" /></a>}
  </main>
}
