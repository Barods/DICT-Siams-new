'use client'

import { useEffect, useState } from 'react'
import type ExcelJS from 'exceljs'
import { apiRequest, clearTokens, createAccount, getAccessToken, signIn } from './api'
import {
  Bell,
  BarChart3,
  Boxes,
  CalendarDays,
  Check,
  ClipboardList,
  Download,
  FileDown,
  CheckCheck,
  LayoutDashboard,
  Menu,
  Minus,
  Package,
  Plus,
  QrCode,
  Search,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  Wrench,
  Moon,
  X,
  UserRound,
} from 'lucide-react'

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'Inventory', icon: Package },
  { label: 'Assets', icon: Boxes },
  { label: 'Requests', icon: ClipboardList },
  { label: 'Maintenance', icon: Wrench },
  { label: 'Reports', icon: BarChart3 },
  { label: 'Settings', icon: Settings },
] as const

const settingsTabs = [
  'Profile',
  'Security',
  'Notification',
  'User Management',
  'System Configuration',
  'Audit Log',
] as const

type AssetRemark = 'Under Repair' | 'Maintenance' | 'Working'
const assetRemarks: Array<'All' | AssetRemark> = ['All', 'Under Repair', 'Maintenance', 'Working']

type InventoryItem = {
  id: string
  pk: number
  name: string
  image: string
  url: string
  location: string
  quantity: number
  remark: AssetRemark
  hasSizeVariations: boolean
}

type AssetCondition = 'Excellent' | 'Good' | 'Fair' | 'Poor'
type AssetCategory = 'Desktop PC' | 'Networking' | 'Laptop' | 'Projector'
type Asset = {
  id: string
  pk: number
  name: string
  image: string
  category: AssetCategory
  condition: AssetCondition
  custodian: string
  cost: number
  status: 'Active' | 'Maintenance' | 'Disposed'
}

type RequestStatus = 'Pending' | 'Under Review' | 'Approved' | 'Completed' | 'Rejected'
type RequestType = 'Issuance' | 'Return' | 'Transfer'
type AssetRequest = {
  id: string
  pk: number
  item: number
  type: RequestType
  status: RequestStatus
  assetName: string
  assetId: string
  remark: AssetRemark
  description: string
  requester: string
  division: string
}

type MaintenanceStatus = 'Pending' | 'Scheduled' | 'In Progress' | 'Completed' | 'On Hold'
type MaintenancePriority = 'Low' | 'Medium' | 'High' | 'Urgent'
type MaintenanceOrder = {
  id: string
  pk: number
  item: number
  assetName: string
  assetId: string
  issue: string
  priority: MaintenancePriority
  status: MaintenanceStatus
  reportedBy: string
  assignedTo: string
  scheduledDate: string | null
}

type NotificationCategory = 'Requests' | 'Inventory' | 'Maintenance'
type AppNotification = {
  id: string
  category: NotificationCategory
  title: string
  message: string
  time: string
  read: boolean
}

type CurrentUser = {
  id: number
  first_name: string
  last_name: string
  email: string
  position: string
  office: number
  acc_lvl: number
  is_superuser: boolean
}

type ManagedUser = {
  id: number
  email: string
  first_name: string
  last_name: string
  position: string
  office: number
  acc_lvl: number
  is_active: boolean
  is_staff: boolean
  is_superuser: boolean
}

type UserDraft = {
  first_name: string
  last_name: string
  email: string
  position: string
  office: string
  acc_lvl: string
  is_active: boolean
  password: string
}

type OfficeOption = { officeID: number; name: string }

const accessLevels = [
  { value: '0', label: 'Administrator' },
  { value: '1', label: 'Access level 1' },
  { value: '2', label: 'Access level 2' },
  { value: '3', label: 'Standard user' },
] as const

function accessLevelName(level: number): string {
  return accessLevels.find((accessLevel) => Number(accessLevel.value) === level)?.label ?? `Access level ${level}`
}

const requestStatuses: Array<'All' | RequestStatus> = [
  'All',
  'Pending',
  'Under Review',
  'Approved',
  'Completed',
  'Rejected',
]

const maintenanceStatuses: Array<'All' | MaintenanceStatus> = [
  'All',
  'Pending',
  'Scheduled',
  'In Progress',
  'Completed',
  'On Hold',
]

const assetCategories: AssetCategory[] = ['Desktop PC', 'Networking', 'Laptop', 'Projector']
const assetConditions: AssetCondition[] = ['Excellent', 'Good', 'Fair', 'Poor']
const reportChartColors = ['#2865e8', '#36a774', '#efb251', '#8e61d5', '#e26e69', '#26a6a1']
const settingsNotificationOptions = [
  'A new request is filed',
  'Your request is approved',
  'Your request is rejected',
  'A maintenance ticket is assigned to you',
  'A maintenance ticket you filed is resolved',
  'Monthly inventory summary digest',
  'Assets approaching end-of-useful-life',
  'Annual physical audit reminder',
  'Critical system alerts and downtime',
] as const
const auditLogEntries = [
  { action: 'Juan dela Cruz Approved request REQ-2024-046 (Asset Return – Epson L5290)', details: 'Sep 23, 2026 – 10:41 AM · 192.168.1.45', category: 'Requests' },
  { action: 'Maria Santos Updated location of DICT-2024-001 to ICT Division – Room 204', details: 'Sep 22, 2026 – 3:15 PM · 192.168.1.52', category: 'Assets' },
  { action: 'Juan dela Cruz Generated Inventory Summary Report (Jan–Sep 2024)', details: 'Sep 22, 2026 – 2:00 PM · 192.168.1.45', category: 'Reports' },
  { action: 'Admin Created user account for Rosa Villanueva (HR Division)', details: 'Sep 21, 2026 – 9:30 AM · 192.168.1.1', category: 'Users' },
  { action: 'Carlos Bautista Filed request REQ-2024-047 (Issuance – HP LaserJet Pro)', details: 'Sep 20, 2026 – 4:45 PM · 192.168.1.89', category: 'Requests' },
  { action: 'Mark Ramos Updated maintenance ticket MNT-2024-022 – Parts ordered', details: 'Sep 20, 2024 – 11:00 AM · 192.168.1.61', category: 'Maintenance' },
  { action: 'Juan dela Cruz Rejected request REQ-2024-042 (Projector reservation conflict)', details: 'Sep 19, 2024 – 8:55 AM · 192.168.1.45', category: 'Requests' },
  { action: 'Ana Dela Cruz Logged in from office network', details: 'Sep 18, 2024 – 3:20 PM · 192.168.1.74', category: 'Auth' },
] as const

export default function App() {
  const [activeNav, setActiveNav] = useState('Settings')
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 768)
  const [accessToken, setAccessToken] = useState<string | null>(() => getAccessToken())
  const [dataLoading, setDataLoading] = useState(Boolean(getAccessToken()))
  const [apiError, setApiError] = useState('')
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [signupFirstName, setSignupFirstName] = useState('')
  const [signupLastName, setSignupLastName] = useState('')
  const [signupPosition, setSignupPosition] = useState('')
  const [signupOffice, setSignupOffice] = useState('')
  const [signupPassword, setSignupPassword] = useState('')
  const [signupPasswordConfirm, setSignupPasswordConfirm] = useState('')
  const [signupOffices, setSignupOffices] = useState<Array<{ officeID: number; name: string }>>([])
  const [signupOfficesLoading, setSignupOfficesLoading] = useState(false)
  const [signupError, setSignupError] = useState('')
  const [signupLoading, setSignupLoading] = useState(false)
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    localStorage.getItem('siams-theme') === 'dark' ? 'dark' : 'light',
  )
  const [reportExportError, setReportExportError] = useState('')
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [notificationPreferences, setNotificationPreferences] = useState<Record<NotificationCategory, boolean>>({
    Requests: true,
    Inventory: true,
    Maintenance: true,
  })
  const [settingsNotificationPreferences, setSettingsNotificationPreferences] = useState<
    Record<(typeof settingsNotificationOptions)[number], boolean>
  >(() => Object.fromEntries(settingsNotificationOptions.map((option) => [option, true])) as Record<
    (typeof settingsNotificationOptions)[number],
    boolean
  >)
  const [profile, setProfile] = useState({
    name: 'Juan dela Cruz',
    email: 'j.delacruz@dict.gov.ph',
    role: 'ICT Officer II',
    office: 'ICT Division',
    contactNumber: '0917-234-5678',
    employeeId: 'DICT-XI-2019-0047',
  })
  const [profileForm, setProfileForm] = useState(profile)
  const [activeSettingsTab, setActiveSettingsTab] = useState('Profile')
  const [settingsSaved, setSettingsSaved] = useState(false)
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>([])
  const [managementOffices, setManagementOffices] = useState<OfficeOption[]>([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [usersError, setUsersError] = useState('')
  const [usersNotice, setUsersNotice] = useState('')
  const [usersSearch, setUsersSearch] = useState('')
  const [usersStatusFilter, setUsersStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All')
  const [usersAccessFilter, setUsersAccessFilter] = useState('All')
  const [userFormOpen, setUserFormOpen] = useState(false)
  const [editingUserId, setEditingUserId] = useState<number | null>(null)
  const [userSaving, setUserSaving] = useState(false)
  const [userDraft, setUserDraft] = useState<UserDraft>({
    first_name: '',
    last_name: '',
    email: '',
    position: '',
    office: '',
    acc_lvl: '3',
    is_active: true,
    password: '',
  })
  const [items, setItems] = useState<InventoryItem[]>([])
  const [assets, setAssets] = useState<Asset[]>([])
  const [requests, setRequests] = useState<AssetRequest[]>([])
  const [maintenanceOrders, setMaintenanceOrders] = useState<MaintenanceOrder[]>([])
  const [assetCategory, setAssetCategory] = useState('All')
  const [requestStatus, setRequestStatus] = useState<'All' | RequestStatus>('All')
  const [requestRemark, setRequestRemark] = useState<'All' | AssetRemark>('All')
  const [maintenanceStatus, setMaintenanceStatus] = useState<'All' | MaintenanceStatus>('All')
  const [showAssetForm, setShowAssetForm] = useState(false)
  const [showRequestForm, setShowRequestForm] = useState(false)
  const [showMaintenanceForm, setShowMaintenanceForm] = useState(false)
  const [showItemForm, setShowItemForm] = useState(false)
  const [requestType, setRequestType] = useState<RequestType>('Issuance')
  const [requestItemPk, setRequestItemPk] = useState('')
  const [requesterName, setRequesterName] = useState('')
  const [requestDivision, setRequestDivision] = useState('')
  const [requestDescription, setRequestDescription] = useState('')
  const [requestFormError, setRequestFormError] = useState('')
  const [maintenanceAssetId, setMaintenanceAssetId] = useState('')
  const [maintenanceIssue, setMaintenanceIssue] = useState('')
  const [maintenancePriority, setMaintenancePriority] = useState<MaintenancePriority>('Medium')
  const [maintenanceReportedBy, setMaintenanceReportedBy] = useState('')
  const [maintenanceAssignedTo, setMaintenanceAssignedTo] = useState('')
  const [maintenanceScheduledDate, setMaintenanceScheduledDate] = useState('')
  const [maintenanceFormError, setMaintenanceFormError] = useState('')
  const [assetName, setAssetName] = useState('')
  const [assetImage, setAssetImage] = useState('')
  const [newAssetCategory, setNewAssetCategory] = useState<AssetCategory>('Desktop PC')
  const [assetCondition, setAssetCondition] = useState<AssetCondition>('Good')
  const [assetCustodian, setAssetCustodian] = useState('')
  const [assetCost, setAssetCost] = useState('')
  const [itemName, setItemName] = useState('')
  const [itemImage, setItemImage] = useState('')
  const [itemUrl, setItemUrl] = useState('')
  const [itemQuantity, setItemQuantity] = useState('0')
  const [itemLocation, setItemLocation] = useState('')
  const [itemRemark, setItemRemark] = useState<AssetRemark>('Working')
  const [hasSizeVariations, setHasSizeVariations] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingPk, setEditingPk] = useState<number | null>(null)
  const [imagePreview, setImagePreview] = useState<{ src: string; alt: string } | null>(null)

  useEffect(() => {
    if (accessToken || authMode !== 'signup') return

    let cancelled = false
    setSignupOfficesLoading(true)
    setSignupError('')
    apiRequest<Array<{ officeID: number; name: string }>>('/office/all/', { token: null })
      .then((offices) => {
        if (cancelled) return
        setSignupOffices(offices)
        if (offices.length) setSignupOffice(String(offices[0].officeID))
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setSignupError(error instanceof Error ? error.message : 'Unable to load SIAMS offices.')
        }
      })
      .finally(() => {
        if (!cancelled) setSignupOfficesLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, authMode])

  useEffect(() => {
    if (!accessToken) return

    let cancelled = false
    setDataLoading(true)
    setApiError('')

    Promise.all([
      apiRequest<InventoryItem[]>('/inventory/items/'),
      apiRequest<Asset[]>('/inventory/assets/'),
      apiRequest<AssetRequest[]>('/inventory/requests/'),
      apiRequest<MaintenanceOrder[]>('/inventory/maintenance/'),
      apiRequest<CurrentUser>('/auth/users/me/'),
      apiRequest<OfficeOption[]>('/office/all/'),
    ]).then(([loadedItems, loadedAssets, loadedRequests, loadedOrders, user, offices]) => {
      if (cancelled) return
      setItems(loadedItems)
      setAssets(loadedAssets)
      setRequests(loadedRequests)
      setMaintenanceOrders(loadedOrders)
      setCurrentUser(user)
      setManagementOffices(offices)
      const currentProfile = {
        name: `${user.first_name} ${user.last_name}`.trim(),
        email: user.email,
        role: user.position,
        office: offices.find((office) => office.officeID === user.office)?.name || '',
        contactNumber: '',
        employeeId: '',
      }
      setProfile(currentProfile)
      setProfileForm(currentProfile)
      setDataLoading(false)
    }).catch((error: unknown) => {
      if (cancelled) return
      const message = error instanceof Error ? error.message : 'Unable to load data from the server.'
      setApiError(message)
      setDataLoading(false)
      if (message.includes('session has expired')) {
        clearTokens()
        setAccessToken(null)
      }
    })

    return () => {
      cancelled = true
    }
  }, [accessToken])

  useEffect(() => {
    if (!accessToken || activeSettingsTab !== 'User Management' || !currentUser) return
    if (currentUser.acc_lvl !== 0 && !currentUser.is_superuser) {
      setUsersError('Only a SIAMS administrator can manage user accounts.')
      return
    }

    let cancelled = false
    setUsersLoading(true)
    setUsersError('')
    Promise.all([
      apiRequest<ManagedUser[]>('/users/all/'),
      apiRequest<OfficeOption[]>('/office/all/'),
    ]).then(([users, offices]) => {
      if (cancelled) return
      setManagedUsers(users)
      setManagementOffices(offices)
    }).catch((error: unknown) => {
      if (cancelled) return
      setUsersError(error instanceof Error ? error.message : 'Unable to load user accounts.')
    }).finally(() => {
      if (!cancelled) setUsersLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [accessToken, activeSettingsTab, currentUser])

  useEffect(() => {
    if (!items.some((item) => String(item.pk) === requestItemPk)) {
      setRequestItemPk(items[0] ? String(items[0].pk) : '')
    }
    if (!items.some((item) => String(item.pk) === maintenanceAssetId)) {
      setMaintenanceAssetId(items[0] ? String(items[0].pk) : '')
    }
  }, [items, requestItemPk, maintenanceAssetId])

  const visibleNotifications = notifications.filter((notification) => notificationPreferences[notification.category])
  const unreadNotificationCount = visibleNotifications.filter((notification) => !notification.read).length
  const filteredItems = items.filter((item) =>
    `${item.name} ${item.location} ${item.id} ${item.remark}`.toLowerCase().includes(searchTerm.toLowerCase()),
  )
  const filteredAssets = assets.filter((asset) => {
    const matchesCategory = assetCategory === 'All' || asset.category === assetCategory
    const matchesSearch = `${asset.name} ${asset.id} ${asset.category} ${asset.custodian}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
    return matchesCategory && matchesSearch
  })
  const filteredRequests = requests.filter((request) => {
    const matchesStatus = requestStatus === 'All' || request.status === requestStatus
    const matchesRemark = requestRemark === 'All' || request.remark === requestRemark
    const matchesSearch = `${request.id} ${request.type} ${request.status} ${request.assetName} ${request.assetId} ${request.remark} ${request.requester} ${request.division} ${request.description}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
    return matchesStatus && matchesRemark && matchesSearch
  })
  const filteredMaintenanceOrders = maintenanceOrders.filter((order) => {
    const matchesStatus = maintenanceStatus === 'All' || order.status === maintenanceStatus
    const matchesSearch = `${order.id} ${order.assetName} ${order.assetId} ${order.issue} ${order.priority} ${order.status} ${order.reportedBy} ${order.assignedTo}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
    return matchesStatus && matchesSearch
  })
  const canManageUsers = Boolean(currentUser && (currentUser.acc_lvl === 0 || currentUser.is_superuser))
  const filteredManagedUsers = managedUsers.filter((user) => {
    const search = usersSearch.trim().toLowerCase()
    const matchesSearch = !search || `${user.first_name} ${user.last_name} ${user.email} ${user.position}`
      .toLowerCase()
      .includes(search)
    const matchesStatus = usersStatusFilter === 'All'
      || (usersStatusFilter === 'Active' ? user.is_active : !user.is_active)
    const matchesAccess = usersAccessFilter === 'All' || String(user.acc_lvl) === usersAccessFilter
    return matchesSearch && matchesStatus && matchesAccess
  })
  const getInventoryImage = (assetName: string) =>
    items.find((item) => item.name === assetName)?.image
  const awaitingRequests = requests.filter((request) => request.status === 'Pending' || request.status === 'Under Review').length
  const totalInventoryQuantity = items.reduce((total, item) => total + item.quantity, 0)
  const lowStockCount = items.filter((item) => item.quantity <= 5).length
  const inventoryPieGradient = totalInventoryQuantity === 0
    ? 'conic-gradient(#e8edf5 0% 100%)'
    : `conic-gradient(${items.reduce<{ stops: string[]; offset: number }>((chart, item, index) => {
      if (item.quantity === 0) return chart
      const end = chart.offset + (item.quantity / totalInventoryQuantity) * 100
      chart.stops.push(`${reportChartColors[index % reportChartColors.length]} ${chart.offset}% ${end}%`)
      chart.offset = end
      return chart
    }, { stops: [], offset: 0 }).stops.join(', ')})`
  const assetConditionCounts = assetConditions.map((condition, index) => ({
    condition,
    count: assets.filter((asset) => asset.condition === condition).length,
    color: reportChartColors[index],
  }))
  const assetConditionTotal = assetConditionCounts.reduce((total, item) => total + item.count, 0)
  const assetConditionPieGradient = assetConditionTotal === 0
    ? 'conic-gradient(#e8edf5 0% 100%)'
    : `conic-gradient(${assetConditionCounts.reduce<{ stops: string[]; offset: number }>((chart, item) => {
      if (item.count === 0) return chart
      const end = chart.offset + (item.count / assetConditionTotal) * 100
      chart.stops.push(`${item.color} ${chart.offset}% ${end}%`)
      chart.offset = end
      return chart
    }, { stops: [], offset: 0 }).stops.join(', ')})`
  const maxItemQuantity = Math.max(0, ...items.map((item) => item.quantity))
  const itemChartStep = Math.max(1, Math.ceil(maxItemQuantity / 4))
  const itemChartMax = itemChartStep * 4
  const dashboardStats = [
    { label: 'TOTAL ASSETS', value: String(assets.length), delta: '', color: 'blue' },
    { label: 'ACTIVE ASSETS', value: String(assets.filter((asset) => asset.status === 'Active').length), delta: '', color: 'green' },
    { label: 'UNDER MAINTENANCE', value: String(maintenanceOrders.filter((order) => order.status !== 'Completed').length), delta: '', color: 'amber' },
    { label: 'DISPOSED', value: String(assets.filter((asset) => asset.status === 'Disposed').length), delta: '', color: 'red' },
  ]
  const recentAssets = assets.slice(0, 6)
  const categoryBreakdown = assetCategories.map((category, index) => {
    const count = assets.filter((asset) => asset.category === category).length
    const percentage = assets.length ? `${Math.round((count / assets.length) * 100)}%` : '0%'
    return [category, String(count), percentage, ['blue', 'green', 'orange', 'blue'][index]] as const
  })
  const recentActivity = [
    ...requests.slice(0, 3).map((request) => [
      request.requester.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase(),
      request.requester,
      `filed an ${request.type.toLowerCase()} request for ${request.assetName}`,
      request.status,
    ]),
    ...maintenanceOrders.slice(0, 3).map((order) => [
      order.reportedBy.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase(),
      order.reportedBy,
      `reported an issue with ${order.assetName}`,
      order.status,
    ]),
  ].slice(0, 6)

  async function submitLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoginLoading(true)
    setLoginError('')
    try {
      const token = await signIn(loginEmail.trim(), loginPassword)
      setAccessToken(token)
      setLoginPassword('')
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : 'Unable to sign in.')
    } finally {
      setLoginLoading(false)
    }
  }

  async function submitSignup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSignupError('')
    if (signupPassword !== signupPasswordConfirm) {
      setSignupError('The passwords do not match.')
      return
    }
    if (!signupOffice) {
      setSignupError('Select an office before creating your account.')
      return
    }

    setSignupLoading(true)
    const email = loginEmail.trim()
    try {
      await createAccount({
        email,
        first_name: signupFirstName.trim(),
        last_name: signupLastName.trim(),
        position: signupPosition.trim(),
        office: Number(signupOffice),
        password: signupPassword,
      })
    } catch (error) {
      setSignupError(error instanceof Error ? error.message : 'Unable to create your account.')
      setSignupLoading(false)
      return
    }

    try {
      const token = await signIn(email, signupPassword)
      setAccessToken(token)
      setSignupPassword('')
      setSignupPasswordConfirm('')
    } catch (error) {
      setAuthMode('signin')
      setLoginEmail(email)
      setLoginError(
        error instanceof Error
          ? `Account created, but automatic sign-in failed: ${error.message}`
          : 'Account created, but automatic sign-in failed. Sign in with your new account.',
      )
    } finally {
      setSignupLoading(false)
    }
  }

  function signOut() {
    clearTokens()
    setAccessToken(null)
    setItems([])
    setAssets([])
    setRequests([])
    setMaintenanceOrders([])
    setProfile({
      name: '',
      email: '',
      role: '',
      office: '',
      contactNumber: '',
      employeeId: '',
    })
    setCurrentUser(null)
    setManagedUsers([])
    setManagementOffices([])
  }

  function openUserForm(user?: ManagedUser) {
    setUsersError('')
    setUsersNotice('')
    setEditingUserId(user?.id ?? null)
    setUserDraft(user ? {
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      position: user.position,
      office: String(user.office),
      acc_lvl: String(user.acc_lvl),
      is_active: user.is_active,
      password: '',
    } : {
      first_name: '',
      last_name: '',
      email: '',
      position: '',
      office: managementOffices[0] ? String(managementOffices[0].officeID) : '',
      acc_lvl: '3',
      is_active: true,
      password: '',
    })
    setUserFormOpen(true)
  }

  async function submitUserForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setUsersError('')
    setUsersNotice('')
    if (!userDraft.office) {
      setUsersError('Create or select an office before saving this account.')
      return
    }
    if (editingUserId === null && !userDraft.password) {
      setUsersError('Set an initial password for the new account.')
      return
    }

    const payload: Record<string, unknown> = {
      first_name: userDraft.first_name.trim(),
      last_name: userDraft.last_name.trim(),
      email: userDraft.email.trim(),
      position: userDraft.position.trim(),
      office: Number(userDraft.office),
      acc_lvl: Number(userDraft.acc_lvl),
      is_active: userDraft.is_active,
    }
    if (userDraft.password) payload.password = userDraft.password

    setUserSaving(true)
    try {
      const savedUser = await apiRequest<ManagedUser>(
        editingUserId === null ? '/users/all/' : `/users/update/${editingUserId}/`,
        {
          method: editingUserId === null ? 'POST' : 'PUT',
          body: payload,
        },
      )
      setManagedUsers((users) => editingUserId === null
        ? [...users, savedUser].sort((a, b) => a.id - b.id)
        : users.map((user) => user.id === savedUser.id ? savedUser : user))
      setUsersNotice(editingUserId === null ? 'User account created.' : 'User account updated.')
      setUserFormOpen(false)
    } catch (error) {
      setUsersError(error instanceof Error ? error.message : 'Unable to save the user account.')
    } finally {
      setUserSaving(false)
    }
  }

  async function toggleUserStatus(user: ManagedUser) {
    if (user.id === currentUser?.id) {
      setUsersError('You cannot deactivate your own account.')
      return
    }
    setUsersError('')
    setUsersNotice('')
    try {
      const updatedUser = await apiRequest<ManagedUser>(`/users/update/${user.id}/`, {
        method: 'PUT',
        body: { is_active: !user.is_active },
      })
      setManagedUsers((users) => users.map((entry) => entry.id === updatedUser.id ? updatedUser : entry))
      setUsersNotice(`Account ${updatedUser.is_active ? 'activated' : 'deactivated'}.`)
    } catch (error) {
      setUsersError(error instanceof Error ? error.message : 'Unable to update account status.')
    }
  }

  async function deleteManagedUser(user: ManagedUser) {
    if (user.id === currentUser?.id) {
      setUsersError('You cannot delete your own account.')
      return
    }
    if (user.is_superuser) {
      setUsersError('Superuser accounts cannot be deleted from User Management.')
      return
    }
    const activeAdministrators = managedUsers.filter((entry) => entry.is_active && entry.acc_lvl === 0)
    if (user.acc_lvl === 0 && user.is_active && activeAdministrators.length <= 1) {
      setUsersError('Keep at least one active administrator account.')
      return
    }
    if (!window.confirm(`Permanently delete the account for ${user.first_name} ${user.last_name}?`)) return

    setUsersError('')
    setUsersNotice('')
    try {
      await apiRequest<void>(`/users/update/${user.id}/`, { method: 'DELETE' })
      setManagedUsers((users) => users.filter((entry) => entry.id !== user.id))
      setUsersNotice('User account deleted.')
    } catch (error) {
      setUsersError(error instanceof Error ? error.message : 'Unable to delete the user account.')
    }
  }

  async function submitRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const asset = items.find((item) => String(item.pk) === requestItemPk)
    if (!asset) {
      setRequestFormError('Select an asset from the inventory before submitting.')
      return
    }
    setRequestFormError('')
    try {
      const request = await apiRequest<AssetRequest>('/inventory/requests/', {
        body: {
          item: asset.pk,
          type: requestType,
          description: requestDescription.trim(),
          requester: requesterName.trim(),
          division: requestDivision.trim(),
        },
      })
      setRequests((currentRequests) => [request, ...currentRequests])
    } catch (error) {
      setRequestFormError(error instanceof Error ? error.message : 'Unable to submit the request.')
      return
    }
    setNotifications((currentNotifications) => [
      {
        id: `notice-${Date.now()}`,
        category: 'Requests',
        title: 'New request submitted',
        message: `${requesterName.trim()} submitted an ${requestType.toLowerCase()} request for ${asset.name}.`,
        time: 'Just now',
        read: false,
      },
      ...currentNotifications,
    ])
    setRequestType('Issuance')
    setRequestItemPk(items[0] ? String(items[0].pk) : '')
    setRequesterName('')
    setRequestDivision('')
    setRequestDescription('')
    setRequestFormError('')
    setRequestStatus('All')
    setRequestRemark('All')
    setShowRequestForm(false)
  }

  async function submitMaintenanceOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const item = items.find((currentItem) => String(currentItem.pk) === maintenanceAssetId)
    if (!item) {
      setMaintenanceFormError('Select an asset from the inventory before submitting.')
      return
    }

    setMaintenanceFormError('')
    try {
      const order = await apiRequest<MaintenanceOrder>('/inventory/maintenance/', {
        body: {
          item: item.pk,
          issue: maintenanceIssue.trim(),
          priority: maintenancePriority,
          reportedBy: maintenanceReportedBy.trim(),
          assignedTo: maintenanceAssignedTo.trim() || 'Unassigned',
          scheduledDate: maintenanceScheduledDate || null,
        },
      })
      setMaintenanceOrders((currentOrders) => [order, ...currentOrders])
    } catch (error) {
      setMaintenanceFormError(error instanceof Error ? error.message : 'Unable to submit the maintenance order.')
      return
    }
    setNotifications((currentNotifications) => [
      {
        id: `notice-${Date.now()}`,
        category: 'Maintenance',
        title: 'Maintenance request submitted',
        message: `${maintenanceReportedBy.trim()} reported an issue with ${item.name}.`,
        time: 'Just now',
        read: false,
      },
      ...currentNotifications,
    ])
    setMaintenanceAssetId(items[0]?.id ?? '')
    setMaintenanceIssue('')
    setMaintenancePriority('Medium')
    setMaintenanceReportedBy('')
    setMaintenanceAssignedTo('')
    setMaintenanceScheduledDate('')
    setMaintenanceFormError('')
    setMaintenanceStatus('All')
    setShowMaintenanceForm(false)
  }

  async function submitAsset(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setApiError('')
    try {
      const asset = await apiRequest<Asset>('/inventory/assets/', {
        body: {
        name: assetName.trim(),
        image: assetImage || items[0]?.image || '',
        category: newAssetCategory,
        condition: assetCondition,
        custodian: assetCustodian.trim() || 'Unassigned',
        cost: Number(assetCost),
        status: 'Active',
        },
      })
      setAssets((currentAssets) => [asset, ...currentAssets])
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Unable to register this asset.')
      return
    }
    setNotifications((currentNotifications) => [
      {
        id: `notice-${Date.now()}`,
        category: 'Inventory',
        title: 'Asset registered',
        message: `${assetName.trim()} was added to the asset registry.`,
        time: 'Just now',
        read: false,
      },
      ...currentNotifications,
    ])
    setAssetName('')
    setAssetImage('')
    setNewAssetCategory('Desktop PC')
    setAssetCondition('Good')
    setAssetCustodian('')
    setAssetCost('')
    setShowAssetForm(false)
  }

  function resetItemForm() {
    setItemName('')
    setItemImage('')
    setItemUrl('')
    setItemQuantity('0')
    setItemLocation('')
    setItemRemark('Working')
    setHasSizeVariations(false)
    setEditingId(null)
    setEditingPk(null)
  }

  function openNewItemForm() {
    resetItemForm()
    setShowItemForm(true)
  }

  function openEditItemForm(item: InventoryItem) {
    setEditingId(item.id)
    setEditingPk(item.pk)
    setItemName(item.name)
    setItemImage(item.image)
    setItemUrl(item.url)
    setItemQuantity(String(item.quantity))
    setItemLocation(item.location)
    setItemRemark(item.remark)
    setHasSizeVariations(item.hasSizeVariations)
    setShowItemForm(true)
  }

  async function submitItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const itemData = {
      name: itemName.trim(),
      image: itemImage.trim(),
      url: itemUrl.trim(),
      quantity: Math.max(0, Number(itemQuantity) || 0),
      location: itemLocation.trim(),
      remark: itemRemark,
      hasSizeVariations,
    }

    setApiError('')
    let nextItem: InventoryItem
    try {
      nextItem = await apiRequest<InventoryItem>(
        editingPk ? `/inventory/items/${editingPk}/` : '/inventory/items/',
        { method: editingPk ? 'PATCH' : 'POST', body: itemData },
      )
      setItems((currentItems) =>
        editingPk
          ? currentItems.map((item) => (item.pk === editingPk ? nextItem : item))
          : [nextItem, ...currentItems],
      )
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Unable to save this inventory item.')
      return
    }
    setNotifications((currentNotifications) => [
      {
        id: `notice-${Date.now()}`,
        category: 'Inventory',
        title: editingId ? 'Inventory item updated' : 'Inventory item added',
        message: `${nextItem.name} was ${editingId ? 'updated' : 'added'} in inventory.`,
        time: 'Just now',
        read: false,
      },
      ...currentNotifications,
    ])
    resetItemForm()
    setShowItemForm(false)
  }

  async function changeItemQuantity(item: InventoryItem, difference: number) {
    const quantity = Math.max(0, item.quantity + difference)
    try {
      const updatedItem = await apiRequest<InventoryItem>(`/inventory/items/${item.pk}/`, {
        method: 'PATCH',
        body: { quantity },
      })
      setItems((currentItems) => currentItems.map((currentItem) => currentItem.pk === item.pk ? updatedItem : currentItem))
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Unable to update item quantity.')
    }
  }

  async function deleteItem(item: InventoryItem) {
    try {
      await apiRequest<void>(`/inventory/items/${item.pk}/`, { method: 'DELETE' })
      setItems((currentItems) => currentItems.filter((currentItem) => currentItem.pk !== item.pk))
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Unable to delete this item.')
    }
  }

  async function updateMaintenanceStatus(order: MaintenanceOrder, status: MaintenanceStatus) {
    try {
      const updatedOrder = await apiRequest<MaintenanceOrder>(`/inventory/maintenance/${order.pk}/`, {
        method: 'PATCH',
        body: { status },
      })
      setMaintenanceOrders((currentOrders) => currentOrders.map((currentOrder) => currentOrder.pk === order.pk ? updatedOrder : currentOrder))
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Unable to update the maintenance order.')
    }
  }

  async function updateRequestStatus(request: AssetRequest, status: RequestStatus) {
    try {
      const updatedRequest = await apiRequest<AssetRequest>(`/inventory/requests/${request.pk}/`, {
        method: 'PATCH',
        body: { status },
      })
      setRequests((currentRequests) => currentRequests.map((currentRequest) => currentRequest.pk === request.pk ? updatedRequest : currentRequest))
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Unable to update the request.')
    }
  }

  async function exportReports() {
    const { default: ExcelJSRuntime } = await import('exceljs')
    const workbook = new ExcelJSRuntime.Workbook()
    const generatedAt = new Date()
    const chartColors = ['2865E8', '36A774', 'EFB251', '8E61D5', 'E26E69', '26A6A1']
    const palette = {
      navy: '17365D',
      blue: '2865E8',
      ink: '26374C',
      muted: '64748B',
      paleBlue: 'EAF3FF',
      paleGray: 'F3F6FA',
      white: 'FFFFFF',
      border: 'DCE4EF',
      green: '21865F',
      paleGreen: 'EFFCF6',
      amber: 'A8791B',
      paleAmber: 'FFF9EA',
      red: 'D85252',
      paleRed: 'FFF1F1',
    }

    function styleTitle(sheet: ExcelJS.Worksheet, range: string, title: string, subtitleRange: string, subtitle: string) {
      sheet.mergeCells(range)
      const titleCell = sheet.getCell(range.split(':')[0])
      titleCell.value = title
      titleCell.font = { name: 'Aptos Display', size: 22, bold: true, color: { argb: palette.white } }
      titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: palette.navy } }
      titleCell.alignment = { vertical: 'middle' }
      sheet.getRow(Number(range.split(':')[0].replace(/[A-Z]/g, ''))).height = 42

      sheet.mergeCells(subtitleRange)
      const subtitleCell = sheet.getCell(subtitleRange.split(':')[0])
      subtitleCell.value = subtitle
      subtitleCell.font = { name: 'Aptos', size: 10, color: { argb: palette.muted }, italic: true }
      subtitleCell.alignment = { vertical: 'middle' }
      sheet.getRow(Number(subtitleRange.split(':')[0].replace(/[A-Z]/g, ''))).height = 23
    }

    function styleTableHeader(sheet: ExcelJS.Worksheet, rowNumber: number) {
      const row = sheet.getRow(rowNumber)
      row.height = 25
      row.eachCell((cell) => {
        cell.font = { name: 'Aptos', size: 10, bold: true, color: { argb: palette.white } }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: palette.blue } }
        cell.alignment = { vertical: 'middle', wrapText: true }
        cell.border = { bottom: { style: 'medium', color: { argb: palette.navy } } }
      })
    }

    function styleTableBody(sheet: ExcelJS.Worksheet, firstRow: number, lastRow: number) {
      for (let rowNumber = firstRow; rowNumber <= lastRow; rowNumber += 1) {
        const row = sheet.getRow(rowNumber)
        row.height = 22
        row.eachCell((cell) => {
          cell.font = { name: 'Aptos', size: 10, color: { argb: palette.ink } }
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: rowNumber % 2 === 0 ? palette.paleGray : palette.white },
          }
          cell.border = { bottom: { style: 'hair', color: { argb: palette.border } } }
          cell.alignment = { vertical: 'middle' }
        })
      }
    }

    function createDonutChart(title: string, labels: string[], values: number[], colors: string[]) {
      const canvas = document.createElement('canvas')
      canvas.width = 440
      canvas.height = 270
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Unable to render a chart for the Excel report.')
      const total = values.reduce((sum, value) => sum + value, 0)
      const visibleLabels = labels.length > 5 ? [...labels.slice(0, 4), 'Other items'] : labels
      const visibleValues = values.length > 5
        ? [...values.slice(0, 4), values.slice(4).reduce((sum, value) => sum + value, 0)]
        : values

      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.fillStyle = '#26374c'
      context.font = '600 17px Arial'
      context.fillText(title, 22, 32)

      let startAngle = -Math.PI / 2
      visibleValues.forEach((value, index) => {
        if (value <= 0 || total === 0) return
        const endAngle = startAngle + (value / total) * Math.PI * 2
        context.beginPath()
        context.arc(132, 155, 78, startAngle, endAngle)
        context.arc(132, 155, 48, endAngle, startAngle, true)
        context.closePath()
        context.fillStyle = `#${colors[index % colors.length]}`
        context.fill()
        startAngle = endAngle
      })

      if (total === 0) {
        context.beginPath()
        context.arc(132, 155, 78, 0, Math.PI * 2)
        context.arc(132, 155, 48, Math.PI * 2, 0, true)
        context.closePath()
        context.fillStyle = '#e8edf5'
        context.fill()
      }

      context.fillStyle = '#26374c'
      context.font = 'bold 22px Arial'
      context.textAlign = 'center'
      context.fillText(String(total), 132, 160)
      context.font = '11px Arial'
      context.fillStyle = '#89909d'
      context.fillText('total', 132, 179)
      context.textAlign = 'left'

      visibleLabels.forEach((label, index) => {
        const y = 88 + index * 34
        context.fillStyle = `#${colors[index % colors.length]}`
        context.beginPath()
        context.arc(248, y - 4, 5, 0, Math.PI * 2)
        context.fill()
        context.fillStyle = '#536174'
        context.font = '12px Arial'
        const displayLabel = label.length > 21 ? `${label.slice(0, 19)}...` : label
        context.fillText(displayLabel, 263, y)
        context.textAlign = 'right'
        context.fillStyle = '#26374c'
        context.font = 'bold 12px Arial'
        context.fillText(String(visibleValues[index]), 420, y)
        context.textAlign = 'left'
      })
      return canvas.toDataURL('image/png')
    }

    function createQuantityChart() {
      const canvas = document.createElement('canvas')
      canvas.width = 1040
      canvas.height = 320
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Unable to render a chart for the Excel report.')

      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.fillStyle = '#26374c'
      context.font = '600 17px Arial'
      context.fillText('Top 10 items by quantity', 24, 31)
      const left = 66
      const top = 62
      const chartWidth = 940
      const chartHeight = 190
      const maxValue = Math.max(1, ...items.map((item) => item.quantity))
      const axisMax = Math.ceil(maxValue / 4) * 4

      for (let tick = 0; tick <= 4; tick += 1) {
        const y = top + chartHeight - (tick / 4) * chartHeight
        context.strokeStyle = '#e7edf5'
        context.beginPath()
        context.moveTo(left, y)
        context.lineTo(left + chartWidth, y)
        context.stroke()
        context.fillStyle = '#768092'
        context.font = '10px Arial'
        context.textAlign = 'right'
        context.fillText(String(Math.round((tick / 4) * axisMax)), left - 10, y + 3)
      }

      const sortedItems = [...items]
        .sort((first, second) => second.quantity - first.quantity)
        .slice(0, 10)
      const slotWidth = chartWidth / Math.max(1, sortedItems.length)
      sortedItems.forEach((item, index) => {
        const barWidth = Math.min(64, slotWidth * 0.42)
        const barHeight = (item.quantity / axisMax) * chartHeight
        const x = left + index * slotWidth + (slotWidth - barWidth) / 2
        const y = top + chartHeight - barHeight
        context.fillStyle = `#${chartColors[index % chartColors.length]}`
        context.fillRect(x, y, barWidth, barHeight)
        context.fillStyle = '#536174'
        context.font = 'bold 11px Arial'
        context.textAlign = 'center'
        context.fillText(String(item.quantity), x + barWidth / 2, y - 7)
        context.font = '10px Arial'
        const label = item.name.length > 24 ? `${item.name.slice(0, 22)}...` : item.name
        context.fillText(label, x + barWidth / 2, top + chartHeight + 20)
      })
      context.textAlign = 'left'
      context.fillStyle = '#2865e8'
      context.fillRect(475, 292, 12, 12)
      context.fillStyle = '#667185'
      context.font = '11px Arial'
      context.fillText('Quantity', 493, 302)
      return canvas.toDataURL('image/png')
    }

    workbook.creator = 'SIAMS'
    workbook.created = generatedAt
    workbook.modified = generatedAt
    workbook.title = 'SIAMS Inventory Report'
    workbook.subject = 'Inventory, stock distribution, and asset condition report'

    const dashboard = workbook.addWorksheet('Report Dashboard', {
      views: [{ state: 'frozen', ySplit: 3, showGridLines: false }],
      pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 2 },
    })
    dashboard.columns = [
      { width: 16 }, { width: 13 }, { width: 3 },
      { width: 16 }, { width: 13 }, { width: 3 },
      { width: 16 }, { width: 13 }, { width: 3 },
      { width: 16 }, { width: 13 },
    ]
    styleTitle(
      dashboard,
      'A1:K1',
      'SIAMS  |  INVENTORY REPORT',
      'A2:K2',
      `Smart Inventory & Asset Management System  •  Generated ${generatedAt.toLocaleString()}`,
    )

    const summaryCards = [
      { columns: 'A:B', label: 'INVENTORY ITEMS', value: items.length, color: palette.blue },
      { columns: 'D:E', label: 'TOTAL UNITS', value: totalInventoryQuantity, color: palette.green },
      { columns: 'G:H', label: 'LOW STOCK', value: lowStockCount, color: palette.amber },
      { columns: 'J:K', label: 'REGISTERED ASSETS', value: assets.length, color: palette.navy },
    ]
    summaryCards.forEach(({ columns, label, value, color }) => {
      const [firstColumn, lastColumn] = columns.split(':')
      dashboard.mergeCells(`${firstColumn}4:${lastColumn}4`)
      dashboard.mergeCells(`${firstColumn}5:${lastColumn}6`)
      const labelCell = dashboard.getCell(`${firstColumn}4`)
      labelCell.value = label
      labelCell.font = { name: 'Aptos', size: 9, bold: true, color: { argb: palette.white } }
      labelCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } }
      labelCell.alignment = { horizontal: 'center', vertical: 'middle' }
      const valueCell = dashboard.getCell(`${firstColumn}5`)
      valueCell.value = value
      valueCell.font = { name: 'Aptos Display', size: 25, bold: true, color: { argb: color } }
      valueCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: palette.paleBlue } }
      valueCell.alignment = { horizontal: 'center', vertical: 'middle' }
    })
    dashboard.getRow(4).height = 24
    dashboard.getRow(5).height = 25
    dashboard.getRow(6).height = 25
    dashboard.getRow(8).height = 10

    const stockChart = createDonutChart(
      'Stock distribution',
      items.map((item) => item.name),
      items.map((item) => item.quantity),
      chartColors,
    )
    const conditionChart = createDonutChart(
      'Asset condition',
      assetConditionCounts.map(({ condition }) => condition),
      assetConditionCounts.map(({ count }) => count),
      chartColors,
    )
    const quantityChart = createQuantityChart()
    const stockImageId = workbook.addImage({ base64: stockChart, extension: 'png' })
    const conditionImageId = workbook.addImage({ base64: conditionChart, extension: 'png' })
    const quantityImageId = workbook.addImage({ base64: quantityChart, extension: 'png' })
    dashboard.addImage(stockImageId, { tl: { col: 0, row: 8 }, ext: { width: 440, height: 270 } })
    dashboard.addImage(conditionImageId, { tl: { col: 6, row: 8 }, ext: { width: 440, height: 270 } })
    dashboard.addImage(quantityImageId, { tl: { col: 0, row: 23 }, ext: { width: 890, height: 320 } })
    dashboard.getColumn(1).hidden = false
    dashboard.getColumn(11).hidden = false
    dashboard.getRow(40).height = 12

    const stockSheet = workbook.addWorksheet('Stock Distribution', {
      views: [{ state: 'frozen', ySplit: 4 }],
    })
    stockSheet.columns = [{ width: 38 }, { width: 16 }, { width: 24 }]
    styleTitle(stockSheet, 'A1:C1', 'STOCK DISTRIBUTION', 'A2:C2', 'Inventory share by item and available unit count')
    stockSheet.addRow([])
    stockSheet.addRow(['Item Name', 'Quantity', 'Share of Total Units'])
    styleTableHeader(stockSheet, 4)
    items.forEach((item, index) => {
      stockSheet.addRow([
        item.name,
        item.quantity,
        totalInventoryQuantity ? item.quantity / totalInventoryQuantity : 0,
      ])
      stockSheet.getCell(`C${index + 5}`).numFmt = '0.0%'
    })
    styleTableBody(stockSheet, 5, Math.max(5, items.length + 4))
    stockSheet.autoFilter = { from: 'A4', to: `C${Math.max(4, items.length + 4)}` }
    stockSheet.getColumn(2).alignment = { horizontal: 'right', vertical: 'middle' }
    stockSheet.getColumn(3).alignment = { horizontal: 'right', vertical: 'middle' }

    const conditionSheet = workbook.addWorksheet('Asset Condition')
    conditionSheet.columns = [{ width: 24 }, { width: 18 }, { width: 34 }]
    styleTitle(conditionSheet, 'A1:C1', 'ASSET CONDITION', 'A2:C2', 'Registered assets grouped by condition')
    conditionSheet.addRow([])
    conditionSheet.addRow(['Condition', 'Asset Count', 'Share of Registered Assets'])
    styleTableHeader(conditionSheet, 4)
    assetConditionCounts.forEach(({ condition, count }, index) => {
      conditionSheet.addRow([condition, count, assets.length ? count / assets.length : 0])
      conditionSheet.getCell(`C${index + 5}`).numFmt = '0.0%'
    })
    styleTableBody(conditionSheet, 5, Math.max(5, assetConditionCounts.length + 4))
    conditionSheet.autoFilter = { from: 'A4', to: `C${Math.max(4, assetConditionCounts.length + 4)}` }
    conditionSheet.getColumn(2).alignment = { horizontal: 'right', vertical: 'middle' }
    conditionSheet.getColumn(3).alignment = { horizontal: 'right', vertical: 'middle' }

    const quantitySheet = workbook.addWorksheet('Quantity by Item', {
      views: [{ state: 'frozen', ySplit: 4 }],
    })
    quantitySheet.columns = [{ width: 38 }, { width: 18 }, { width: 24 }]
    styleTitle(quantitySheet, 'A1:C1', 'QUANTITY BY ITEM', 'A2:C2', 'Inventory items ranked by current available quantity')
    quantitySheet.addRow([])
    quantitySheet.addRow(['Item Name', 'Quantity', 'Share of Total Units'])
    styleTableHeader(quantitySheet, 4)
    const rankedItems = [...items].sort((first, second) => second.quantity - first.quantity)
    rankedItems.forEach((item, index) => {
      quantitySheet.addRow([
        item.name,
        item.quantity,
        totalInventoryQuantity ? item.quantity / totalInventoryQuantity : 0,
      ])
      quantitySheet.getCell(`C${index + 5}`).numFmt = '0.0%'
    })
    styleTableBody(quantitySheet, 5, Math.max(5, rankedItems.length + 4))
    quantitySheet.autoFilter = { from: 'A4', to: `C${Math.max(4, rankedItems.length + 4)}` }
    quantitySheet.getColumn(2).alignment = { horizontal: 'right', vertical: 'middle' }
    quantitySheet.getColumn(3).alignment = { horizontal: 'right', vertical: 'middle' }

    const inventorySheet = workbook.addWorksheet('Inventory Details', {
      views: [{ state: 'frozen', ySplit: 4 }],
    })
    inventorySheet.columns = [
      { width: 22 },
      { width: 34 },
      { width: 32 },
      { width: 14 },
      { width: 18 },
      { width: 20 },
      { width: 48 },
    ]
    styleTitle(
      inventorySheet,
      'A1:G1',
      'INVENTORY DETAILS',
      'A2:G2',
      'Complete item register with current stock level and status',
    )
    inventorySheet.addRow([])
    inventorySheet.addRow(['Item ID', 'Item Name', 'Location', 'Quantity', 'Stock Status', 'Remarks', 'URL'])
    styleTableHeader(inventorySheet, 4)
    items.forEach((item) => {
      const stockStatus = item.quantity === 0 ? 'Out of stock' : item.quantity <= 5 ? 'Low stock' : 'In stock'
      inventorySheet.addRow([item.id, item.name, item.location, item.quantity, stockStatus, item.remark, item.url])
    })
    styleTableBody(inventorySheet, 5, Math.max(5, items.length + 4))
    inventorySheet.autoFilter = { from: 'A4', to: `G${Math.max(4, items.length + 4)}` }
    inventorySheet.getColumn(4).alignment = { horizontal: 'center', vertical: 'middle' }
    inventorySheet.getColumn(7).font = { name: 'Aptos', size: 9, color: { argb: palette.blue } }
    items.forEach((item, index) => {
      const row = index + 5
      const statusCell = inventorySheet.getCell(`E${row}`)
      const stockStatus = item.quantity === 0 ? 'Out of stock' : item.quantity <= 5 ? 'Low stock' : 'In stock'
      statusCell.value = stockStatus
      statusCell.font = {
        name: 'Aptos',
        size: 9,
        bold: true,
        color: { argb: item.quantity === 0 ? palette.red : item.quantity <= 5 ? palette.amber : palette.green },
      }
      statusCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: item.quantity === 0 ? palette.paleRed : item.quantity <= 5 ? palette.paleAmber : palette.paleGreen },
      }
    })

    const workbookData = await workbook.xlsx.writeBuffer()
    const downloadUrl = URL.createObjectURL(new Blob([workbookData], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }))
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = `SIAMS_Inventory_Report_${generatedAt.toISOString().slice(0, 10)}.xlsx`
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)
  }

  function setAppTheme(nextTheme: 'light' | 'dark') {
    localStorage.setItem('siams-theme', nextTheme)
    setTheme(nextTheme)
  }

  if (!accessToken) {
    const isSignIn = authMode === 'signin'

    return (
      <main className="signin-shell">
        <section className="signin-card">
          <div className="signin-panel signin-panel-intro">
            <div className="signin-brand-row">
              <div className="signin-brand-mark">
                <Sparkles size={16} />
              </div>
              <div className="signin-brand-copy">
                <div className="signin-brand-name">SIAMS</div>
                <div className="signin-brand-subtitle">DICT - Misamis Oriental Office</div>
              </div>
            </div>

            <h1>Smart Inventory &amp; Asset Management</h1>

            <p className="signin-intro-copy">
              A centralized platform for tracking, managing, and monitoring all ICT assets across DICT Misamis Oriental Office.
            </p>

            <ul className="signin-feature-list">
              <li>
                <span className="signin-feature-icon"><Check size={12} /></span>
                <span>Role-based access control for all staff levels</span>
              </li>
              <li>
                <span className="signin-feature-icon"><BarChart3 size={12} /></span>
                <span>Real-time asset tracking and status monitoring</span>
              </li>
              <li>
                <span className="signin-feature-icon"><ClipboardList size={12} /></span>
                <span>Automated reports and audit trail</span>
              </li>
            </ul>

            <div className="signin-footer">
              <div className="signin-footer-title">Department of Information and Communications Technology</div>
              <div>Misamis Oriental Office</div>
            </div>
          </div>

          <div className="signin-panel signin-panel-form">
            {isSignIn ? (
              <>
                <h2>Sign in</h2>
                <form className="signin-form" onSubmit={submitLogin}>
                  <label>
                    <input
                      type="email"
                      autoComplete="username"
                      placeholder="user@gmail.com"
                      required
                      value={loginEmail}
                      onChange={(event) => setLoginEmail(event.target.value)}
                    />
                  </label>
                  <label>
                    <input
                      type="password"
                      autoComplete="current-password"
                      placeholder="Password"
                      required
                      value={loginPassword}
                      onChange={(event) => setLoginPassword(event.target.value)}
                    />
                  </label>
                  <button type="button" className="signin-link-button" onClick={() => setAuthMode('signin')}>
                    Forgot password?
                  </button>
                  {loginError && <p className="signin-error" role="alert">{loginError}</p>}
                  <button type="submit" className="signin-submit" disabled={loginLoading}>
                    {loginLoading ? 'Signing in…' : 'Sign in'}
                  </button>
                </form>
                <p className="signin-switch">
                  Don’t have an account?{' '}
                  <button type="button" onClick={() => {
                    setLoginError('')
                    setAuthMode('signup')
                  }}>Create account</button>
                </p>
              </>
            ) : (
              <>
                <h2>Sign up</h2>
                <form className="signin-form signup-form" onSubmit={submitSignup}>
                  <div className="signup-name-fields">
                    <label>
                      <input
                        autoComplete="given-name"
                        placeholder="First name"
                        required
                        value={signupFirstName}
                        onChange={(event) => setSignupFirstName(event.target.value)}
                      />
                    </label>
                    <label>
                      <input
                        autoComplete="family-name"
                        placeholder="Last name"
                        required
                        value={signupLastName}
                        onChange={(event) => setSignupLastName(event.target.value)}
                      />
                    </label>
                  </div>
                  <label>
                    <input
                      type="email"
                      autoComplete="email"
                      placeholder="user@gmail.com"
                      required
                      value={loginEmail}
                      onChange={(event) => setLoginEmail(event.target.value)}
                    />
                  </label>
                  <label>
                    <input
                      autoComplete="organization-title"
                      placeholder="Position"
                      required
                      value={signupPosition}
                      onChange={(event) => setSignupPosition(event.target.value)}
                    />
                  </label>
                  <label>
                    <select
                      required
                      value={signupOffice}
                      onChange={(event) => setSignupOffice(event.target.value)}
                      disabled={signupOfficesLoading || signupOffices.length === 0}
                    >
                      <option value="">
                        {signupOfficesLoading ? 'Loading offices…' : 'Select a SIAMS office'}
                      </option>
                      {signupOffices.map((office) => (
                        <option key={office.officeID} value={office.officeID}>{office.name}</option>
                      ))}
                    </select>
                  </label>
                  {!signupOfficesLoading && signupOffices.length === 0 && !signupError && (
                    <p className="signin-error" role="status">No SIAMS offices are set up yet. Ask a SIAMS administrator to add an office.</p>
                  )}
                  <label>
                    <input
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      placeholder="Password"
                      required
                      value={signupPassword}
                      onChange={(event) => setSignupPassword(event.target.value)}
                    />
                  </label>
                  <label>
                    <input
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      placeholder="Confirm password"
                      required
                      value={signupPasswordConfirm}
                      onChange={(event) => setSignupPasswordConfirm(event.target.value)}
                    />
                  </label>
                  {signupError && <p className="signin-error" role="alert">{signupError}</p>}
                  <button type="submit" className="signin-submit" disabled={signupLoading || signupOfficesLoading || signupOffices.length === 0}>
                    {signupLoading ? 'Creating account…' : 'Create account'}
                  </button>
                </form>
                <p className="signin-switch">
                  Already have an account?{' '}
                  <button type="button" onClick={() => {
                    setSignupError('')
                    setAuthMode('signin')
                  }}>Sign in</button>
                </p>
              </>
            )}
          </div>
        </section>
      </main>
    )
  }

  return (
    <div className={theme === 'dark' ? 'inventory-app dark-theme' : 'inventory-app'}>
      <aside className={sidebarOpen ? 'sidebar open' : 'sidebar collapsed'}>
        <div className="brand-row">
          <div className="brand-mark">
            <Sparkles size={16} />
          </div>
          <div className="brand-copy">
            <div className="brand-name">SIAMS</div>
            <div className="brand-subtitle">{profile.office || 'Inventory & Asset Management'}</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {navItems.slice(0, 6).map(({ label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                setActiveNav(label)
                setSearchTerm('')
              }}
              className={label === activeNav ? 'nav-item active' : 'nav-item'}
            >
              <Icon size={17} />
              <span>{label}</span>
              {label === 'Requests' && <em aria-label={`${requests.length} requests`}>{requests.length}</em>}
            </button>
          ))}
        </nav>

        <div className="sidebar-divider" />

        <div className="support-label">Manage</div>
        <nav className="sidebar-nav support-nav" aria-label="Management navigation">
          {navItems.slice(6).map(({ label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                setActiveNav(label)
                setSearchTerm('')
              }}
              className={label === activeNav ? 'nav-item secondary-item active' : 'nav-item secondary-item'}
              aria-current={label === activeNav ? 'page' : undefined}
            >
              <Icon size={17} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className={theme === 'light' ? 'tool-button active' : 'tool-button'}
            aria-label="Light theme"
            aria-pressed={theme === 'light'}
            onClick={() => setAppTheme('light')}
          >
            <Sun size={15} />
          </button>
          <button
            type="button"
            className={theme === 'dark' ? 'tool-button active' : 'tool-button'}
            aria-label="Dark theme"
            aria-pressed={theme === 'dark'}
            onClick={() => setAppTheme('dark')}
          >
            <Moon size={15} />
          </button>
        </div>

      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu"
              aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setSidebarOpen((isOpen) => !isOpen)}
            >
              <Menu size={18} />
            </button>
          </div>

          <div className="search-box">
            <Search size={16} />
            <input type="text" placeholder="Search..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="icon-button notification-button"
              aria-label={`Notifications${unreadNotificationCount ? `, ${unreadNotificationCount} unread` : ''}`}
              onClick={() => {
                setActiveNav('Notifications')
                setSearchTerm('')
              }}
            >
              <Bell size={17} />
              {unreadNotificationCount > 0 && <span className="notification-dot" aria-hidden="true" />}
            </button>
            <button type="button" className="user-badge" aria-label={`Sign out ${profile.name}`} title="Sign out" onClick={signOut}>
              {profile.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}
            </button>
          </div>
        </header>

        {dataLoading && <div className="api-status" role="status">Loading SIAMS records…</div>}
        {apiError && (
          <div className="api-error" role="alert">
            <span>{apiError}</span>
            <button type="button" aria-label="Dismiss error" onClick={() => setApiError('')}><X size={15} /></button>
          </div>
        )}

        {activeNav === 'Settings' ? (
          <div className="content-panel settings-content">
            <div className="settings-page-header">
              <div>
                <h1>Settings</h1>
                <p>Manage your account, system preferences, users, and security configuration</p>
              </div>
            </div>

            <div className="settings-layout-screenshot">
              <aside className="settings-sidebar-panel" aria-label="Settings categories">
                {settingsTabs.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    className={tab === activeSettingsTab ? 'settings-tab active' : 'settings-tab'}
                    onClick={() => setActiveSettingsTab(tab)}
                  >
                    {tab}
                  </button>
                ))}
              </aside>

              {activeSettingsTab === 'User Management' ? (
                <section className="settings-main-panel settings-users-panel">
                  {!currentUser ? (
                    <p className="settings-users-state" role="status">Loading your account permissions…</p>
                  ) : !canManageUsers ? (
                    <div className="settings-users-state" role="alert">
                      <h2>Administrator access required</h2>
                      <p>User account management is available to SIAMS administrators only.</p>
                    </div>
                  ) : (
                    <>
                      <div className="settings-users-heading">
                        <div>
                          <h2>User Management</h2>
                          <p>Create accounts, update access levels, and manage account status.</p>
                        </div>
                        <button type="button" className="primary-button" onClick={() => openUserForm()}>
                          <Plus size={16} />
                          Add user
                        </button>
                      </div>

                      <div className="settings-user-stats">
                        <article><span>Total accounts</span><strong>{managedUsers.length}</strong></article>
                        <article><span>Active</span><strong>{managedUsers.filter((user) => user.is_active).length}</strong></article>
                        <article><span>Inactive</span><strong>{managedUsers.filter((user) => !user.is_active).length}</strong></article>
                        <article><span>Administrators</span><strong>{managedUsers.filter((user) => user.acc_lvl === 0 || user.is_superuser).length}</strong></article>
                      </div>

                      {usersError && <p className="settings-users-message error" role="alert">{usersError}</p>}
                      {usersNotice && <p className="settings-users-message success" role="status">{usersNotice}</p>}

                      <div className="settings-users-toolbar">
                        <label className="settings-users-search">
                          <Search size={16} />
                          <input
                            type="search"
                            aria-label="Search users"
                            placeholder="Search name, email, or position"
                            value={usersSearch}
                            onChange={(event) => setUsersSearch(event.target.value)}
                          />
                        </label>
                        <label className="settings-users-filter">
                          <span>Status</span>
                          <select value={usersStatusFilter} onChange={(event) => setUsersStatusFilter(event.target.value as typeof usersStatusFilter)}>
                            <option>All</option>
                            <option>Active</option>
                            <option>Inactive</option>
                          </select>
                        </label>
                        <label className="settings-users-filter">
                          <span>Access</span>
                          <select value={usersAccessFilter} onChange={(event) => setUsersAccessFilter(event.target.value)}>
                            <option value="All">All levels</option>
                            {accessLevels.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}
                          </select>
                        </label>
                      </div>

                      {usersLoading ? (
                        <p className="settings-users-state" role="status">Loading user accounts…</p>
                      ) : (
                        <div className="settings-users-table-wrap">
                          <table className="settings-users-table">
                            <thead>
                              <tr>
                                <th scope="col">User</th>
                                <th scope="col">Position</th>
                                <th scope="col">Office</th>
                                <th scope="col">Access level</th>
                                <th scope="col">Status</th>
                                <th scope="col"><span className="sr-only">Actions</span></th>
                              </tr>
                            </thead>
                            <tbody>
                              {filteredManagedUsers.map((user) => (
                                <tr key={user.id}>
                                  <td>
                                    <div className="settings-user-identity">
                                      <span className="settings-user-avatar">
                                        {`${user.first_name[0] ?? ''}${user.last_name[0] ?? ''}`.toUpperCase()}
                                      </span>
                                      <span>
                                        <strong>{user.first_name} {user.last_name}</strong>
                                        <small>{user.email}</small>
                                      </span>
                                    </div>
                                  </td>
                                  <td>{user.position || '—'}</td>
                                  <td>{managementOffices.find((office) => office.officeID === user.office)?.name || '—'}</td>
                                  <td>
                                    <span className={user.acc_lvl === 0 || user.is_superuser ? 'settings-user-access admin' : 'settings-user-access'}>
                                      {user.is_superuser ? 'Superuser' : accessLevelName(user.acc_lvl)}
                                    </span>
                                  </td>
                                  <td>
                                    <span className={user.is_active ? 'settings-user-status active' : 'settings-user-status inactive'}>
                                      {user.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                  </td>
                                  <td>
                                    <div className="settings-user-actions">
                                      <button type="button" className="settings-user-action" onClick={() => openUserForm(user)} aria-label={`Edit ${user.email}`}>Edit</button>
                                      <button
                                        type="button"
                                        className="settings-user-action"
                                        disabled={user.id === currentUser.id}
                                        onClick={() => void toggleUserStatus(user)}
                                      >
                                        {user.is_active ? 'Deactivate' : 'Activate'}
                                      </button>
                                      <button
                                        type="button"
                                        className="settings-user-action danger"
                                        disabled={user.id === currentUser.id || user.is_superuser}
                                        onClick={() => void deleteManagedUser(user)}
                                      >
                                        Delete
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                              {!filteredManagedUsers.length && (
                                <tr><td className="settings-users-empty" colSpan={6}>No accounts match your search and filters.</td></tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      )}

                      <p className="settings-users-footnote">
                        Access levels 0–2 are privileged by the backend. Level 0 has administrator access. Superuser accounts cannot be deleted here.
                      </p>
                    </>
                  )}

                  {userFormOpen && (
                    <div className="settings-user-modal-backdrop" role="presentation">
                      <section className="settings-user-modal" role="dialog" aria-modal="true" aria-labelledby="settings-user-form-title">
                        <div className="settings-user-modal-heading">
                          <div>
                            <h2 id="settings-user-form-title">{editingUserId === null ? 'Add user account' : 'Edit user account'}</h2>
                            <p>Enter the account details and choose its access level.</p>
                          </div>
                          <button type="button" className="asset-modal-close" aria-label="Close form" onClick={() => setUserFormOpen(false)}><X size={18} /></button>
                        </div>
                        <form className="settings-user-form" onSubmit={(event) => void submitUserForm(event)}>
                          <label className="settings-field">
                            <span>Email address</span>
                            <input required type="email" autoComplete="email" value={userDraft.email} onChange={(event) => setUserDraft({ ...userDraft, email: event.target.value })} />
                          </label>
                          <div className="settings-user-form-grid">
                            <label className="settings-field">
                              <span>First name</span>
                              <input required autoComplete="given-name" value={userDraft.first_name} onChange={(event) => setUserDraft({ ...userDraft, first_name: event.target.value })} />
                            </label>
                            <label className="settings-field">
                              <span>Last name</span>
                              <input required autoComplete="family-name" value={userDraft.last_name} onChange={(event) => setUserDraft({ ...userDraft, last_name: event.target.value })} />
                            </label>
                          </div>
                          <label className="settings-field">
                            <span>Position / designation</span>
                            <input required value={userDraft.position} onChange={(event) => setUserDraft({ ...userDraft, position: event.target.value })} />
                          </label>
                          <div className="settings-user-form-grid">
                            <label className="settings-field">
                              <span>Office</span>
                              <select required value={userDraft.office} onChange={(event) => setUserDraft({ ...userDraft, office: event.target.value })}>
                                <option value="">Select an office</option>
                                {managementOffices.map((office) => <option key={office.officeID} value={office.officeID}>{office.name}</option>)}
                              </select>
                            </label>
                            <label className="settings-field">
                              <span>Access level</span>
                              <select value={userDraft.acc_lvl} onChange={(event) => setUserDraft({ ...userDraft, acc_lvl: event.target.value })}>
                                {accessLevels.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}
                              </select>
                            </label>
                          </div>
                          <label className="settings-field">
                            <span>{editingUserId === null ? 'Temporary password' : 'New password (optional)'}</span>
                            <input
                              required={editingUserId === null}
                              type="password"
                              autoComplete="new-password"
                              minLength={8}
                              value={userDraft.password}
                              onChange={(event) => setUserDraft({ ...userDraft, password: event.target.value })}
                            />
                            <small>{editingUserId === null ? 'Give the user this password securely and ask them to change it.' : 'Leave blank to keep the current password.'}</small>
                          </label>
                          <label className="settings-user-active-toggle">
                            <input type="checkbox" checked={userDraft.is_active} onChange={(event) => setUserDraft({ ...userDraft, is_active: event.target.checked })} />
                            <span>Account is active and can sign in</span>
                          </label>
                          <div className="settings-user-form-actions">
                            <button type="button" className="secondary-button" disabled={userSaving} onClick={() => setUserFormOpen(false)}>Cancel</button>
                            <button type="submit" className="primary-button" disabled={userSaving || managementOffices.length === 0}>
                              {userSaving ? 'Saving…' : editingUserId === null ? 'Create account' : 'Save changes'}
                            </button>
                          </div>
                        </form>
                      </section>
                    </div>
                  )}
                </section>
              ) : activeSettingsTab === 'Audit Log' ? (
                <section className="settings-main-panel settings-audit-panel">
                  <div className="settings-audit-heading">
                    <h2>System Audit Log</h2>
                    <p>All user actions are recorded for accountability and COA compliance</p>
                  </div>
                  <div className="settings-audit-list">
                    {auditLogEntries.map((entry) => (
                      <article className="settings-audit-entry" key={entry.action}>
                        <div className="settings-audit-copy">
                          <h3>{entry.action}</h3>
                          <p>{entry.details}</p>
                        </div>
                        <span className="settings-audit-category">
                          <i />
                          {entry.category}
                        </span>
                      </article>
                    ))}
                  </div>
                </section>
              ) : activeSettingsTab === 'System Configuration' ? (
                <div className="settings-system-content">
                  <section className="settings-main-panel settings-system-info-panel">
                    <h2>System Information</h2>
                    <dl className="settings-system-info-list">
                      <div><dt>System Name</dt><dd>SIAMS – Smart Inventory and Asset Management System</dd></div>
                      <div><dt>Region / Office</dt><dd>DICT Regional Office XI – Davao Region</dd></div>
                      <div><dt>Version</dt><dd>v1.0.0-beta</dd></div>
                      <div><dt>Database</dt><dd>Connected · PostgreSQL 15.4</dd></div>
                      <div><dt>Last Backup</dt><dd>Sep 23, 2026 – 12:00 AM (Automated)</dd></div>
                      <div><dt>Session Timeout</dt><dd>8 hours of inactivity</dd></div>
                    </dl>
                  </section>

                  <section className="settings-main-panel settings-asset-config-panel">
                    <h2>Asset Configuration</h2>
                    <div className="settings-asset-config-grid">
                      <label className="settings-field">
                        <span>Default Useful Life – Desktop PC</span>
                        <input readOnly value="5 years" />
                      </label>
                      <label className="settings-field">
                        <span>Default Useful Life – Laptop</span>
                        <input readOnly value="5 years" />
                      </label>
                      <label className="settings-field">
                        <span>Default Useful Life – Printer</span>
                        <input readOnly value="5 years" />
                      </label>
                      <label className="settings-field">
                        <span>Default Useful Life – Networking</span>
                        <input readOnly value="7 years" />
                      </label>
                      <label className="settings-field">
                        <span>Depreciation Method</span>
                        <input readOnly value="Straight-Line" />
                      </label>
                      <label className="settings-field">
                        <span>Asset ID Prefix</span>
                        <input readOnly value="DICT-{YEAR}-{SEQ}" />
                      </label>
                    </div>
                    <div className="settings-form-footer">
                      <button type="button" className="primary-button">Save Changes</button>
                    </div>
                  </section>
                </div>
              ) : activeSettingsTab === 'Notification' ? (
                <section className="settings-main-panel settings-notification-panel">
                  <div className="settings-notification-heading">
                    <h2>Notification Preferences</h2>
                    <p>Control which events trigger email and in-system notifications for your account.</p>
                  </div>
                  <div className="settings-notification-list">
                    {settingsNotificationOptions.map((option) => (
                      <label className="settings-notification-row" key={option}>
                        <span>
                          <strong>{option}</strong>
                          <small>In-system + email</small>
                        </span>
                        <input
                          type="checkbox"
                          role="switch"
                          aria-label={option}
                          checked={settingsNotificationPreferences[option]}
                          onChange={(event) => setSettingsNotificationPreferences((preferences) => ({
                            ...preferences,
                            [option]: event.target.checked,
                          }))}
                        />
                      </label>
                    ))}
                  </div>
                </section>
              ) : activeSettingsTab === 'Security' ? (
                <div className="settings-security-content">
                  <section className="settings-main-panel settings-security-panel">
                    <div className="settings-main-header settings-security-heading">
                      <h2>Change Password</h2>
                      <p>Use a strong password with at least 10 characters including uppercase, numbers, and symbols.</p>
                    </div>

                    <form className="settings-security-form" onSubmit={(event) => event.preventDefault()}>
                      <label className="settings-field">
                        <span>Current Password</span>
                        <input type="password" placeholder="••••••••••" autoComplete="current-password" />
                      </label>
                      <label className="settings-field">
                        <span>New Password</span>
                        <input type="password" placeholder="••••••••••" autoComplete="new-password" />
                      </label>
                      <label className="settings-field">
                        <span>Confirm New Password</span>
                        <input type="password" placeholder="••••••••••" autoComplete="new-password" />
                      </label>
                      <button type="button" className="primary-button">Save Changes</button>
                    </form>
                  </section>

                  <section className="settings-main-panel settings-session-panel">
                    <h2>Session &amp; Access</h2>
                    <div className="settings-session-entry">
                      <span className="settings-session-title">
                        <i className="settings-session-dot current" />
                        Current session
                      </span>
                      <p>DICT Office Network · Chrome 128 · Windows 11</p>
                    </div>
                    <div className="settings-session-entry settings-session-entry-secondary">
                      <div>
                        <span className="settings-session-title">
                          <i className="settings-session-dot" />
                          Mobile (last seen)
                        </span>
                        <p>Sep 20, 2026 · 192.168.1.89 · Safari iOS</p>
                      </div>
                      <button type="button" className="settings-revoke-button">Revoke</button>
                    </div>
                  </section>
                </div>
              ) : (
                <section className="settings-main-panel">
                  <div className="settings-main-header">
                    <h2>Profile &amp; Account</h2>
                  </div>

                  <div className="settings-profile-card">
                    <div className="settings-profile-summary">
                      <div className="settings-avatar">JD</div>
                      <div>
                        <h3>{profileForm.name}</h3>
                        <p>{profileForm.role} • {profileForm.office}</p>
                      </div>
                    </div>

                    <form
                      className="settings-form"
                      onSubmit={(event) => {
                        event.preventDefault()
                        setProfile(profileForm)
                        setSettingsSaved(true)
                      }}
                      onChange={() => setSettingsSaved(false)}
                    >
                      <div className="settings-field-grid">
                        <label className="settings-field">
                          <span>Full Name</span>
                          <input required value={profileForm.name} onChange={(event) => setProfileForm({ ...profileForm, name: event.target.value })} />
                        </label>

                        <label className="settings-field">
                          <span>Email Address</span>
                          <input required type="email" value={profileForm.email} onChange={(event) => setProfileForm({ ...profileForm, email: event.target.value })} />
                        </label>

                        <label className="settings-field">
                          <span>Position / Designation</span>
                          <input required value={profileForm.role} onChange={(event) => setProfileForm({ ...profileForm, role: event.target.value })} />
                        </label>

                        <label className="settings-field">
                          <span>Division / Office</span>
                          <input required value={profileForm.office} onChange={(event) => setProfileForm({ ...profileForm, office: event.target.value })} />
                        </label>

                        <label className="settings-field">
                          <span>Contact Number</span>
                          <input required value={profileForm.contactNumber || ''} onChange={(event) => setProfileForm({ ...profileForm, contactNumber: event.target.value })} />
                        </label>

                        <label className="settings-field">
                          <span>Employee ID</span>
                          <input required value={profileForm.employeeId || ''} onChange={(event) => setProfileForm({ ...profileForm, employeeId: event.target.value })} />
                        </label>
                      </div>

                      <div className="settings-form-footer">
                        {settingsSaved && <span className="settings-saved" role="status">Changes saved.</span>}
                        <button type="submit" className="primary-button">Save Changes</button>
                      </div>
                    </form>
                  </div>
                </section>
              )}
            </div>
          </div>
        ) : activeNav === 'Notifications' ? (
          <div className="content-panel notifications-content">
            <div className="notifications-page-header">
              <div>
                <h1>Notifications</h1>
                <p>Stay up to date with requests, inventory, and maintenance.</p>
              </div>
              <div className="notification-actions">
                {unreadNotificationCount > 0 && (
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setNotifications((current) => current.map((notification) => ({ ...notification, read: true })))}
                  >
                    <CheckCheck size={15} />
                    Mark all as read
                  </button>
                )}
                {notifications.some((notification) => notification.read) && (
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setNotifications((current) => current.filter((notification) => !notification.read))}
                  >
                    Clear read
                  </button>
                )}
              </div>
            </div>

            <section className="notification-list" aria-label="Notification list">
              {visibleNotifications.map((notification) => (
                <article className={notification.read ? 'notification-card read' : 'notification-card unread'} key={notification.id}>
                  <span className={`notification-category-icon ${notification.category.toLowerCase()}`}>
                    {notification.category === 'Requests' ? <ClipboardList size={17} /> : notification.category === 'Inventory' ? <Package size={17} /> : <Wrench size={17} />}
                  </span>
                  <div className="notification-copy">
                    <div className="notification-title-row">
                      <h2>{notification.title}</h2>
                      {!notification.read && <span className="unread-label">New</span>}
                    </div>
                    <p>{notification.message}</p>
                    <small>{notification.category} · {notification.time}</small>
                  </div>
                  {!notification.read && (
                    <button
                      type="button"
                      className="mark-read-button"
                      aria-label={`Mark ${notification.title} as read`}
                      onClick={() => setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, read: true } : item))}
                    >
                      <Check size={16} />
                    </button>
                  )}
                </article>
              ))}
              {visibleNotifications.length === 0 && (
                <div className="notification-empty">
                  <Bell size={24} />
                  <h2>You're all caught up</h2>
                  <p>No notifications to show right now.</p>
                </div>
              )}
            </section>
          </div>
        ) : activeNav === 'Assets' ? (
          <div className="content-panel asset-registry-content">
            <div className="asset-registry-header">
              <div>
                <h1>Asset Registry</h1>
                <p>Detailed records, condition ratings, custodian assignments, and audit trail</p>
              </div>
              <button type="button" className="primary-button register-asset-button" onClick={() => setShowAssetForm(true)}>
                <Plus size={15} />
                Register New Asset
              </button>
            </div>

            <section className="condition-summary" aria-label="Assets by condition">
              {assetConditions.map((condition) => (
                <article className={`condition-stat condition-${condition.toLowerCase()}`} key={condition}>
                  <span>{condition.toUpperCase()}</span>
                  <strong>{assets.filter((asset) => asset.condition === condition).length}</strong>
                </article>
              ))}
            </section>

            <nav className="asset-category-filters" aria-label="Filter assets by category">
              {['All', ...assetCategories].map((category) => (
                <button
                  type="button"
                  key={category}
                  className={assetCategory === category ? 'asset-category-filter active' : 'asset-category-filter'}
                  aria-pressed={assetCategory === category}
                  onClick={() => setAssetCategory(category)}
                >
                  {category}
                </button>
              ))}
            </nav>

            <section className="asset-card-grid" aria-label="Registered assets">
              {filteredAssets.map((asset, index) => (
                <article className="asset-registry-card" key={`${asset.id}-${index}`}>
                  <div className="asset-card-image">
                    {asset.image ? <img src={asset.image} alt={asset.name} /> : <Package size={28} />}
                  </div>
                  <div className="asset-card-title-row">
                    <div className="asset-card-identity">
                      <h2>{asset.name}</h2>
                      <span>{asset.id}</span>
                    </div>
                    <span className="asset-active-badge"><i />{asset.status}</span>
                  </div>
                  <div className="asset-condition-row">
                    <span>Condition</span>
                    <strong>{asset.condition}</strong>
                  </div>
                  <div
                    className={`asset-condition-track condition-${asset.condition.toLowerCase()}`}
                    role="progressbar"
                    aria-label={`${asset.condition} condition`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={{ Excellent: 100, Good: 82, Fair: 58, Poor: 28 }[asset.condition]}
                  >
                    <i />
                  </div>
                  <div className="asset-card-footer">
                    <div className="asset-custodian">
                      <span className="custodian-avatar">{asset.custodian.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>
                      <span>{asset.custodian}</span>
                    </div>
                    <strong className="asset-cost">{new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 2 }).format(asset.cost)}</strong>
                  </div>
                </article>
              ))}
              {filteredAssets.length === 0 && (
                <p className="empty-assets">No assets found. Try another category or search term.</p>
              )}
            </section>

            {showAssetForm && (
              <div className="asset-modal-backdrop" onClick={(event) => {
                if (event.target === event.currentTarget) setShowAssetForm(false)
              }}>
                <section className="asset-modal" role="dialog" aria-modal="true" aria-labelledby="asset-modal-title">
                  <div className="asset-modal-heading">
                    <div>
                      <h2 id="asset-modal-title">Register New Asset</h2>
                      <p>Add an asset record to the registry.</p>
                    </div>
                    <button type="button" className="asset-modal-close" aria-label="Close registration form" onClick={() => setShowAssetForm(false)}>
                      <X size={18} />
                    </button>
                  </div>
                  <form onSubmit={submitAsset}>
                    <label className="asset-form-field">
                      <span>Asset name <b>*</b></span>
                      <input required autoFocus value={assetName} onChange={(event) => setAssetName(event.target.value)} placeholder="e.g., Dell OptiPlex 7090" />
                    </label>
                    <label className="asset-form-field">
                      <span>Asset picture</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(event) => {
                          const file = event.target.files?.[0]
                          if (file) setAssetImage(URL.createObjectURL(file))
                        }}
                      />
                    </label>
                    {assetImage && <img className="asset-form-image-preview" src={assetImage} alt="Preview of the asset" />}
                    <div className="asset-form-two-columns">
                      <label className="asset-form-field">
                        <span>Category</span>
                        <select value={newAssetCategory} onChange={(event) => setNewAssetCategory(event.target.value as AssetCategory)}>
                          {assetCategories.map((category) => <option key={category}>{category}</option>)}
                        </select>
                      </label>
                      <label className="asset-form-field">
                        <span>Condition</span>
                        <select value={assetCondition} onChange={(event) => setAssetCondition(event.target.value as AssetCondition)}>
                          {assetConditions.map((condition) => <option key={condition}>{condition}</option>)}
                        </select>
                      </label>
                    </div>
                    <div className="asset-form-two-columns">
                      <label className="asset-form-field">
                        <span>Custodian</span>
                        <input value={assetCustodian} onChange={(event) => setAssetCustodian(event.target.value)} placeholder="Unassigned" />
                      </label>
                      <label className="asset-form-field">
                        <span>Acquisition cost (PHP) <b>*</b></span>
                        <input required type="number" min="0" step="0.01" value={assetCost} onChange={(event) => setAssetCost(event.target.value)} placeholder="0.00" />
                      </label>
                    </div>
                    <div className="asset-modal-actions">
                      <button type="button" className="secondary-button" onClick={() => setShowAssetForm(false)}>Cancel</button>
                      <button type="submit" className="primary-button"><Check size={15} />Register Asset</button>
                    </div>
                  </form>
                </section>
              </div>
            )}
          </div>
        ) : activeNav === 'Inventory' ? (
          <div className="content-panel inventory-content">
            <div className="inventory-header inventory-page-header">
              <div>
                <h1>Inventory Management</h1>
                <p>All registered ICT assets</p>
              </div>

              <div className="header-actions">
                <button type="button" className="primary-button" onClick={openNewItemForm}>
                  <Plus size={15} />
                  New Item
                </button>
              </div>
            </div>

            {showItemForm && (
              <div className="asset-modal-backdrop" onClick={(event) => {
                if (event.target === event.currentTarget) {
                  resetItemForm()
                  setShowItemForm(false)
                }
              }}>
                <section className="asset-modal item-modal" role="dialog" aria-modal="true" aria-labelledby="item-modal-title">
                  <div className="asset-modal-heading">
                    <div>
                      <h2 id="item-modal-title">{editingId ? 'Edit Item' : 'Add New Item'}</h2>
                      <p>{editingId ? 'Update the inventory item details.' : 'Add a new item to your inventory.'}</p>
                    </div>
                    <button type="button" className="asset-modal-close" aria-label="Close item form" onClick={() => {
                      resetItemForm()
                      setShowItemForm(false)
                    }}>
                      <X size={18} />
                    </button>
                  </div>
                  <form onSubmit={submitItem}>
                    <label className="variation-option">
                      <input
                        type="checkbox"
                        checked={hasSizeVariations}
                        onChange={(event) => setHasSizeVariations(event.target.checked)}
                      />
                      <span>This item has size variations</span>
                    </label>

                    <div className="item-form-grid">
                      <label className="form-field">
                        <span>Item Name <b>*</b></span>
                        <input required autoFocus value={itemName} onChange={(event) => setItemName(event.target.value)} placeholder="e.g., Sack Bag" />
                      </label>
                      <label className="form-field">
                        <span>Image URL</span>
                        <input
                          type="url"
                          value={itemImage}
                          onChange={(event) => setItemImage(event.target.value)}
                          placeholder="http://localhost:8000/media/inventory/egovph-shirt.png"
                        />
                      </label>
                      <label className="form-field">
                        <span>URL</span>
                        <input type="url" value={itemUrl} onChange={(event) => setItemUrl(event.target.value)} placeholder="https://example.com" />
                      </label>
                      <label className="form-field">
                        <span>Quantity</span>
                        <input type="number" min="0" value={itemQuantity} onChange={(event) => setItemQuantity(event.target.value)} />
                      </label>
                    </div>

                    {itemImage && (
                      <div className="item-image-preview">
                        <span>Image preview</span>
                        <img src={itemImage} alt="Preview of the selected inventory item" />
                      </div>
                    )}

                    <label className="form-field location-field">
                      <span>Location</span>
                      <input value={itemLocation} onChange={(event) => setItemLocation(event.target.value)} placeholder="e.g., Warehouse A, Shelf 3" />
                    </label>
                    <label className="form-field location-field">
                      <span>Remarks</span>
                      <select value={itemRemark} onChange={(event) => setItemRemark(event.target.value as AssetRemark)}>
                        {assetRemarks.filter((remark) => remark !== 'All').map((remark) => <option key={remark}>{remark}</option>)}
                      </select>
                    </label>

                    <div className="asset-modal-actions">
                      <button type="button" className="secondary-button" onClick={() => {
                        resetItemForm()
                        setShowItemForm(false)
                      }}>Cancel</button>
                      <button type="submit" className="primary-button add-item-button">
                        <Plus size={15} />
                        {editingId ? 'Save Changes' : 'Add Item'}
                      </button>
                    </div>
                  </form>
                </section>
              </div>
            )}

            <section className="inventory-table-panel">
              <div className="inventory-table-heading">
                <div>
                  <h2>Inventory Items ({items.length})</h2>
                  <div className="table-search inventory-search">
                    <Search size={14} />
                    <input aria-label="Search inventory" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search inventory..." />
                  </div>
                </div>
                <button type="button" className="primary-button download-qr-button" onClick={() => window.print()}>
                  <FileDown size={15} />
                  Download All QR Codes (PDF)
                </button>
              </div>

              <div className="inventory-table-wrap">
                <table className="inventory-table">
                  <thead>
                    <tr>
                      <th>Item Name</th><th>Image</th><th>URL</th><th>Location</th><th>Remarks</th><th>Quantity</th><th>QR Code</th><th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.map((item) => (
                      <tr key={item.id}>
                        <td className="inventory-item-name">{item.name}</td>
                        <td>
                          {item.image ? (
                            <button
                              type="button"
                              className="inventory-thumbnail"
                              aria-label={`Enlarge image of ${item.name}`}
                              onClick={() => setImagePreview({ src: item.image, alt: item.name })}
                            >
                              <img src={item.image} alt="" />
                            </button>
                          ) : (
                            <div className="inventory-thumbnail"><Package size={22} /></div>
                          )}
                        </td>
                        <td className="inventory-url">{item.url ? <a href={item.url} target="_blank" rel="noreferrer">Open link</a> : '−'}</td>
                        <td>{item.location || '−'}</td>
                        <td><span className={`remark-badge remark-${item.remark.toLowerCase().replace(' ', '-')}`}>{item.remark}</span></td>
                        <td>
                          <div className="quantity-control">
                                <button type="button" aria-label={`Decrease ${item.name} quantity`} onClick={() => changeItemQuantity(item, -1)}><Minus size={13} /></button>
                            <span>{item.quantity}</span>
                                <button type="button" aria-label={`Increase ${item.name} quantity`} onClick={() => changeItemQuantity(item, 1)}><Plus size={13} /></button>
                          </div>
                        </td>
                        <td><button type="button" className="show-qr-button" title={`QR code for ${item.name}`}><QrCode size={14} /> Show QR</button></td>
                        <td>
                          <div className="row-actions">
                            <button type="button" className="edit-row-button" onClick={() => openEditItemForm(item)}>Edit</button>
                            <button type="button" className="delete-row-button" aria-label={`Delete ${item.name}`} onClick={() => deleteItem(item)}><Trash2 size={13} /><span>Delete</span></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredItems.length === 0 && <tr><td className="empty-inventory" colSpan={8}>No inventory items match your search.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>

          </div>
        ) : activeNav === 'Requests' ? (
          <div className="content-panel requests-content">
            <div className="requests-page-header">
              <div>
                <h1>Asset Requests</h1>
                <p>Detailed records, condition ratings, custodian assignments, and audit trail</p>
              </div>
              <button type="button" className="primary-button file-request-button" onClick={() => {
                setRequestFormError('')
                setShowRequestForm(true)
              }}>
                <Plus size={14} />
                File a request
              </button>
            </div>

            <section className="request-summary" aria-label="Request status summary">
              <article>
                <span>AWAITING ACTION</span>
                <strong>{awaitingRequests}</strong>
                <small>Pending + Under Review</small>
              </article>
              <article>
                <span>APPROVED</span>
                <strong>{requests.filter((request) => request.status === 'Approved').length}</strong>
                <small>Awaiting asset release</small>
              </article>
              <article>
                <span>COMPLETED</span>
                <strong>{requests.filter((request) => request.status === 'Completed').length}</strong>
                <small>This month</small>
              </article>
              <article>
                <span>REJECTED</span>
                <strong>{requests.filter((request) => request.status === 'Rejected').length}</strong>
                <small>Needs follow-up</small>
              </article>
            </section>

            <nav className="request-filters" aria-label="Filter requests by status">
              {requestStatuses.map((status) => (
                <button
                  type="button"
                  key={status}
                  className={requestStatus === status ? 'request-filter active' : 'request-filter'}
                  aria-pressed={requestStatus === status}
                  onClick={() => setRequestStatus(status)}
                >
                  {status}
                </button>
              ))}
            </nav>

            <div className="request-remark-filter">
              <span>Filter by asset remarks</span>
              <nav className="request-filters" aria-label="Filter requests by asset remarks">
                {assetRemarks.map((remark) => (
                  <button
                    type="button"
                    key={remark}
                    className={requestRemark === remark ? 'request-filter active' : 'request-filter'}
                    aria-pressed={requestRemark === remark}
                    onClick={() => setRequestRemark(remark)}
                  >
                    {remark}
                  </button>
                ))}
              </nav>
            </div>

            <section className="request-card-grid" aria-label="Asset requests">
              {filteredRequests.map((request, index) => {
                const image = getInventoryImage(request.assetName)
                return (
                  <article className="request-card" key={`${request.id}-${index}`}>
                  <div className="request-card-content">
                    <div className="request-card-image">
                      {image ? (
                        <button
                          type="button"
                          aria-label={`Enlarge image of ${request.assetName}`}
                          onClick={() => setImagePreview({ src: image, alt: request.assetName })}
                        >
                          <img src={image} alt={request.assetName} />
                        </button>
                      ) : (
                        <Package size={28} aria-hidden="true" />
                      )}
                    </div>
                    <div className="request-card-details">
                      <div className="request-card-topline">
                        <div className="request-reference">
                          <span>{request.id}</span>
                          <span className={`request-type type-${request.type.toLowerCase()}`}>{request.type}</span>
                        </div>
                        <span className={`request-status status-${request.status.toLowerCase().replace(' ', '-')}`}>{request.status}</span>
                      </div>
                      <h2>{request.assetName}</h2>
                      <span className="request-asset-id">{request.assetId}</span>
                      <span className={`remark-badge request-remark-badge remark-${request.remark.toLowerCase().replace(' ', '-')}`}>{request.remark}</span>
                      <p className="request-description">{request.description}</p>
                      <div className="requester-line">
                        <span className="requester-avatar">{request.requester.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>
                        <span>{request.requester} · {request.division}</span>
                      </div>
                      <label className="request-status-field">
                        <span>Request status</span>
                        <select
                          aria-label={`Update status for ${request.id}`}
                          value={request.status}
                          onChange={(event) => updateRequestStatus(request, event.target.value as RequestStatus)}
                        >
                          {requestStatuses.filter((status) => status !== 'All').map((status) => (
                            <option key={status} value={status}>{status}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>
                </article>
                )
              })}
              {filteredRequests.length === 0 && (
                <p className="empty-requests">No requests match this filter or search.</p>
              )}
            </section>

            {showRequestForm && (
              <div className="asset-modal-backdrop" onClick={(event) => {
                if (event.target === event.currentTarget) setShowRequestForm(false)
              }}>
                <section className="asset-modal" role="dialog" aria-modal="true" aria-labelledby="request-modal-title">
                  <div className="asset-modal-heading">
                    <div>
                      <h2 id="request-modal-title">File an Asset Request</h2>
                      <p>Submit an issuance, return, or transfer request.</p>
                    </div>
                    <button type="button" className="asset-modal-close" aria-label="Close request form" onClick={() => setShowRequestForm(false)}>
                      <X size={18} />
                    </button>
                  </div>
                  <form onSubmit={submitRequest}>
                    <label className="asset-form-field">
                      <span>Request type</span>
                      <select value={requestType} onChange={(event) => setRequestType(event.target.value as RequestType)}>
                        <option>Issuance</option>
                        <option>Return</option>
                        <option>Transfer</option>
                      </select>
                    </label>
                    <label className="asset-form-field">
                      <span>Asset</span>
                      <select required value={requestItemPk} onChange={(event) => setRequestItemPk(event.target.value)} disabled={items.length === 0}>
                        {items.length === 0 && <option value="">No inventory assets available</option>}
                        {items.map((item) => <option key={item.pk} value={item.pk}>{item.name} ({item.id})</option>)}
                      </select>
                    </label>
                    <div className="asset-form-two-columns">
                      <label className="asset-form-field">
                        <span>Requester name <b>*</b></span>
                        <input required value={requesterName} onChange={(event) => setRequesterName(event.target.value)} placeholder="Full name" />
                      </label>
                      <label className="asset-form-field">
                        <span>Division <b>*</b></span>
                        <input required value={requestDivision} onChange={(event) => setRequestDivision(event.target.value)} placeholder="e.g., HR Division" />
                      </label>
                    </div>
                    <label className="asset-form-field">
                      <span>Reason / details <b>*</b></span>
                      <textarea required value={requestDescription} onChange={(event) => setRequestDescription(event.target.value)} placeholder="Describe why this request is needed." />
                    </label>
                    {requestFormError && <p className="request-form-error" role="alert">{requestFormError}</p>}
                    <div className="asset-modal-actions">
                      <button type="button" className="secondary-button" onClick={() => setShowRequestForm(false)}>Cancel</button>
                      <button type="submit" className="primary-button"><Plus size={14} />Submit Request</button>
                    </div>
                  </form>
                </section>
              </div>
            )}
          </div>
        ) : activeNav === 'Maintenance' ? (
          <div className="content-panel maintenance-content">
            <div className="requests-page-header">
              <div>
                <h1>Maintenance</h1>
                <p>Track service requests, scheduled work, and equipment repairs</p>
              </div>
              <button type="button" className="primary-button file-request-button" onClick={() => {
                setMaintenanceFormError('')
                setShowMaintenanceForm(true)
              }}>
                <Plus size={14} />
                New maintenance
              </button>
            </div>

            <section className="request-summary" aria-label="Maintenance work order summary">
              <article>
                <span>OPEN WORK ORDERS</span>
                <strong>{maintenanceOrders.filter((order) => order.status !== 'Completed').length}</strong>
                <small>Needs attention</small>
              </article>
              <article>
                <span>PENDING</span>
                <strong>{maintenanceOrders.filter((order) => order.status === 'Pending').length}</strong>
                <small>Awaiting scheduling</small>
              </article>
              <article>
                <span>IN PROGRESS</span>
                <strong>{maintenanceOrders.filter((order) => order.status === 'In Progress').length}</strong>
                <small>Currently being serviced</small>
              </article>
              <article>
                <span>COMPLETED</span>
                <strong>{maintenanceOrders.filter((order) => order.status === 'Completed').length}</strong>
                <small>Service finished</small>
              </article>
            </section>

            <nav className="request-filters" aria-label="Filter maintenance by status">
              {maintenanceStatuses.map((status) => (
                <button
                  type="button"
                  key={status}
                  className={maintenanceStatus === status ? 'request-filter active' : 'request-filter'}
                  aria-pressed={maintenanceStatus === status}
                  onClick={() => setMaintenanceStatus(status)}
                >
                  {status}
                </button>
              ))}
            </nav>

            <section className="maintenance-list" aria-label="Maintenance work orders">
              {filteredMaintenanceOrders.map((order) => {
                const image = getInventoryImage(order.assetName)
                return (
                  <article className="maintenance-card" key={order.id}>
                  <div className="maintenance-card-content">
                    <div className="maintenance-card-image">
                      {image ? (
                        <button
                          type="button"
                          aria-label={`Enlarge image of ${order.assetName}`}
                          onClick={() => setImagePreview({ src: image, alt: order.assetName })}
                        >
                          <img src={image} alt={order.assetName} />
                        </button>
                      ) : (
                        <Package size={28} aria-hidden="true" />
                      )}
                    </div>
                    <div className="maintenance-card-main">
                    <div className="maintenance-card-heading">
                      <div>
                        <span className="maintenance-reference">{order.id}</span>
                        <h2>{order.assetName}</h2>
                        <span className="request-asset-id">{order.assetId}</span>
                      </div>
                      <span className={`maintenance-priority priority-${order.priority.toLowerCase()}`}>{order.priority} priority</span>
                    </div>
                    <p className="maintenance-issue">{order.issue}</p>
                    <div className="maintenance-meta">
                      <span><b>Reported by</b> {order.reportedBy}</span>
                      <span><b>Assigned to</b> {order.assignedTo}</span>
                      <span><CalendarDays size={13} /><b>Scheduled</b> {order.scheduledDate ? new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium' }).format(new Date(`${order.scheduledDate}T00:00:00`)) : 'Not scheduled'}</span>
                    </div>
                  </div>
                  </div>
                  <label className="maintenance-status-field">
                    <span>Status</span>
                    <select
                      aria-label={`Update status for ${order.id}`}
                      className={`maintenance-status status-${order.status.toLowerCase().replace(' ', '-')}`}
                      value={order.status}
                      onChange={(event) => {
                        const status = event.target.value as MaintenanceStatus
                        void updateMaintenanceStatus(order, status)
                      }}
                    >
                      {maintenanceStatuses.filter((status) => status !== 'All').map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                </article>
                )
              })}
              {filteredMaintenanceOrders.length === 0 && (
                <p className="empty-requests">No maintenance work orders match this filter or search.</p>
              )}
            </section>

            {showMaintenanceForm && (
              <div className="asset-modal-backdrop" onClick={(event) => {
                if (event.target === event.currentTarget) setShowMaintenanceForm(false)
              }}>
                <section className="asset-modal" role="dialog" aria-modal="true" aria-labelledby="maintenance-modal-title">
                  <div className="asset-modal-heading">
                    <div>
                      <h2 id="maintenance-modal-title">New Maintenance Work Order</h2>
                      <p>Report an issue and plan the service for an asset.</p>
                    </div>
                    <button type="button" className="asset-modal-close" aria-label="Close maintenance form" onClick={() => setShowMaintenanceForm(false)}>
                      <X size={18} />
                    </button>
                  </div>
                  <form onSubmit={submitMaintenanceOrder}>
                    <label className="asset-form-field">
                      <span>Asset <b>*</b></span>
                      <select required value={maintenanceAssetId} onChange={(event) => setMaintenanceAssetId(event.target.value)} disabled={items.length === 0}>
                        {items.length === 0 && <option value="">No inventory assets available</option>}
                        {items.map((item) => <option key={item.pk} value={item.pk}>{item.name} ({item.id})</option>)}
                      </select>
                    </label>
                    <label className="asset-form-field">
                      <span>Issue / service needed <b>*</b></span>
                      <textarea required value={maintenanceIssue} onChange={(event) => setMaintenanceIssue(event.target.value)} placeholder="Describe the issue or maintenance required." />
                    </label>
                    <div className="asset-form-two-columns">
                      <label className="asset-form-field">
                        <span>Priority</span>
                        <select value={maintenancePriority} onChange={(event) => setMaintenancePriority(event.target.value as MaintenancePriority)}>
                          <option>Low</option>
                          <option>Medium</option>
                          <option>High</option>
                          <option>Urgent</option>
                        </select>
                      </label>
                      <label className="asset-form-field">
                        <span>Scheduled date <b>*</b></span>
                        <input required type="date" value={maintenanceScheduledDate} onChange={(event) => setMaintenanceScheduledDate(event.target.value)} />
                      </label>
                    </div>
                    <div className="asset-form-two-columns">
                      <label className="asset-form-field">
                        <span>Reported by <b>*</b></span>
                        <input required value={maintenanceReportedBy} onChange={(event) => setMaintenanceReportedBy(event.target.value)} placeholder="Full name" />
                      </label>
                      <label className="asset-form-field">
                        <span>Assigned technician</span>
                        <input value={maintenanceAssignedTo} onChange={(event) => setMaintenanceAssignedTo(event.target.value)} placeholder="Unassigned" />
                      </label>
                    </div>
                    {maintenanceFormError && <p className="request-form-error" role="alert">{maintenanceFormError}</p>}
                    <div className="asset-modal-actions">
                      <button type="button" className="secondary-button" onClick={() => setShowMaintenanceForm(false)}>Cancel</button>
                      <button type="submit" className="primary-button" disabled={items.length === 0}><Wrench size={14} />Create work order</button>
                    </div>
                  </form>
                </section>
              </div>
            )}
          </div>
        ) : activeNav === 'Reports' ? (
          <div className="content-panel reports-content">
            <div className="requests-page-header">
              <div>
                <h1>Inventory Reports</h1>
                <p>Current stock levels, asset condition, and a complete inventory list</p>
              </div>
              <button
                type="button"
                className="primary-button file-request-button"
                onClick={() => {
                  setReportExportError('')
                  void exportReports().catch((error: unknown) => {
                    console.error('Failed to export the SIAMS inventory workbook.', error)
                    setReportExportError(error instanceof Error ? error.message : 'An unexpected error occurred.')
                  })
                }}
              >
                <Download size={14} />
                Export XLSX
              </button>
            </div>
            {reportExportError && <p className="report-export-error" role="alert">Could not export the report: {reportExportError}</p>}

            <section className="report-summary" aria-label="Inventory report summary">
              <article>
                <span>INVENTORY ITEMS</span>
                <strong>{items.length}</strong>
                <small>Distinct item records</small>
              </article>
              <article>
                <span>TOTAL UNITS</span>
                <strong>{totalInventoryQuantity.toLocaleString()}</strong>
                <small>Across all inventory items</small>
              </article>
              <article>
                <span>LOW STOCK</span>
                <strong>{lowStockCount}</strong>
                <small>Items with 5 units or fewer</small>
              </article>
              <article>
                <span>REGISTERED ASSETS</span>
                <strong>{assets.length}</strong>
                <small>Asset registry records</small>
              </article>
            </section>

            <div className="report-chart-grid">
              <section className="report-panel">
                <div className="report-panel-heading">
                  <div>
                    <h2>Stock distribution</h2>
                    <p>Share of total units by inventory item</p>
                  </div>
                  <span className="report-chart-total">{totalInventoryQuantity.toLocaleString()} units</span>
                </div>
                <div className="report-pie-layout">
                  <div className="report-pie-chart inventory-pie" role="img" aria-label="Pie chart showing stock quantity distribution by inventory item" style={{ background: inventoryPieGradient }}>
                    <div><strong>{totalInventoryQuantity.toLocaleString()}</strong><span>units</span></div>
                  </div>
                  <ul className="report-legend">
                    {items.map((item, index) => (
                      <li key={item.id}>
                        <i style={{ backgroundColor: reportChartColors[index % reportChartColors.length] }} />
                        <span title={item.name}>{item.name}</span>
                        <b>{item.quantity}</b>
                      </li>
                    ))}
                    {items.length === 0 && <li className="report-empty-legend">No inventory items to display.</li>}
                  </ul>
                </div>
              </section>

              <section className="report-panel">
                <div className="report-panel-heading">
                  <div>
                    <h2>Asset condition</h2>
                    <p>Condition breakdown from the asset registry</p>
                  </div>
                  <span className="report-chart-total">{assets.length} assets</span>
                </div>
                <div className="report-pie-layout">
                  <div className="report-pie-chart condition-pie" role="img" aria-label="Pie chart showing registered asset condition breakdown" style={{ background: assetConditionPieGradient }}>
                    <div><strong>{assets.length}</strong><span>assets</span></div>
                  </div>
                  <ul className="report-legend">
                    {assetConditionCounts.map(({ condition, count, color }) => (
                      <li key={condition}>
                        <i style={{ backgroundColor: color }} />
                        <span>{condition}</span>
                        <b>{count}</b>
                      </li>
                    ))}
                    {assetConditionTotal === 0 && <li className="report-empty-legend">No registered assets to display.</li>}
                  </ul>
                </div>
              </section>
            </div>

            <section className="report-panel report-quantity-panel">
              <div className="report-panel-heading">
                <div>
                  <h2>Quantity by item</h2>
                  <p>Compare available units across the inventory</p>
                </div>
              </div>
              {items.length > 0 ? (
                <div className="report-column-chart" role="img" aria-label="Column chart of current inventory quantities by item">
                  <div className="report-column-y-axis" aria-hidden="true">
                    {[4, 3, 2, 1, 0].map((step) => <span key={step}>{step * itemChartStep}</span>)}
                  </div>
                  <div className="report-column-chart-scroll">
                    <div className="report-column-chart-area">
                      {[...items].sort((first, second) => second.quantity - first.quantity).map((item, index) => (
                        <div className="report-column" key={item.id} title={`${item.name}: ${item.quantity} units`}>
                          <b className="report-column-value">{item.quantity}</b>
                          <div className="report-column-bar-area">
                            <i style={{
                              height: `${(item.quantity / itemChartMax) * 100}%`,
                              backgroundColor: reportChartColors[index % reportChartColors.length],
                            }} />
                          </div>
                          <span className="report-column-label">{item.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="report-column-legend"><i />Quantity</div>
                </div>
              ) : (
                <p className="report-empty-state">Add inventory items to see quantity comparisons.</p>
              )}
            </section>

            <section className="inventory-table-panel report-inventory-panel">
              <div className="inventory-table-heading">
                <div>
                  <h2>All inventory items ({filteredItems.length}{searchTerm ? ` of ${items.length}` : ''})</h2>
                  <label className="table-search inventory-search">
                    <Search size={14} />
                    <input aria-label="Search report inventory" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search items..." />
                  </label>
                </div>
              </div>
              <div className="inventory-table-wrap">
                <table className="inventory-table report-inventory-table">
                  <thead>
                    <tr><th>Item name</th><th>Item ID</th><th>Location</th><th>Quantity</th><th>Stock status</th><th>Remarks</th></tr>
                  </thead>
                  <tbody>
                    {filteredItems.map((item) => (
                      <tr key={item.id}>
                        <td className="inventory-item-name">{item.name}</td>
                        <td>{item.id}</td>
                        <td>{item.location || '—'}</td>
                        <td>{item.quantity}</td>
                        <td><span className={`report-stock-status ${item.quantity === 0 ? 'out-of-stock' : item.quantity <= 5 ? 'low-stock' : 'in-stock'}`}>
                          {item.quantity === 0 ? 'Out of stock' : item.quantity <= 5 ? 'Low stock' : 'In stock'}
                        </span></td>
                        <td><span className={`remark-badge remark-${item.remark.toLowerCase().replace(' ', '-')}`}>{item.remark}</span></td>
                      </tr>
                    ))}
                    {filteredItems.length === 0 && (
                      <tr><td className="empty-inventory" colSpan={6}>{items.length === 0 ? 'No inventory items have been added.' : 'No items match your search.'}</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : activeNav === 'Dashboard' ? (
          <div className="content-panel dashboard-content">
            <div className="dashboard-stats">
              {dashboardStats.map((stat) => (
                <article key={stat.label} className={`dashboard-stat ${stat.color}`}>
                  <span>{stat.label}</span>
                  <strong>{stat.value}</strong>
                  <div className="dashboard-trend">
                    {stat.delta && <><b>{stat.delta}</b><small>vs last month</small></>}
                  </div>
                  <div className="dashboard-progress"><i /></div>
                </article>
              ))}
            </div>

            <div className="dashboard-columns">
              <section className="dashboard-panel recent-assets-panel">
                <div className="dashboard-panel-heading">
                  <div>
                    <h2>Recent Assets</h2>
                    <p>Latest additions and updates</p>
                  </div>
                  <button type="button" className="view-all-button">View All</button>
                </div>
                <div className="asset-table-wrap">
                  <table className="dashboard-table">
                    <thead>
                      <tr><th>Asset ID</th><th>Name</th><th>Category</th><th>Assigned to</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {recentAssets.map((asset) => (
                        <tr key={asset.pk}>
                          <td>{asset.id}</td><td>{asset.name}</td><td>{asset.category}</td><td>{asset.custodian}</td>
                          <td><span className={`table-status ${asset.status === 'Active' ? 'active' : 'maintenance'}`}>{asset.status}</span></td>
                        </tr>
                      ))}
                      {recentAssets.length === 0 && <tr><td colSpan={5}>No assets have been registered.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="dashboard-panel activity-panel">
                <div className="dashboard-panel-heading">
                  <div><h2>Recent Activity</h2><p>Latest staff actions</p></div>
                </div>
                <div className="activity-list">
                  {recentActivity.map(([initials, name, action, time], index) => (
                    <div className="activity-row" key={`${name}-${index}`}>
                      <span className={`activity-avatar avatar-${index % 3}`}>{initials || 'SI'}</span>
                      <div><p><b>{name}</b> {action}</p><small>Status: {time}</small></div>
                    </div>
                  ))}
                  {recentActivity.length === 0 && <p className="activity-empty">No recent requests or maintenance orders.</p>}
                </div>
              </section>
            </div>

            <section className="dashboard-panel breakdown-panel">
              <div className="dashboard-panel-heading">
                <div><h2>Asset Category Breakdown</h2><p>Distribution across ICT equipment types</p></div>
              </div>
              <div className="breakdown-grid">
                {categoryBreakdown.map(([name, count, percentage, color]) => (
                  <div className="breakdown-item" key={name}>
                    <div><span>{name}</span><b>{count}</b></div>
                    <div className="breakdown-track"><i className={color} style={{ width: percentage }} /></div>
                    <small>{percentage}</small>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : (
          <div className="content-panel dashboard-content">
            <div className="inventory-header">
              <div>
                <h1>{activeNav}</h1>
                <p>This module is ready for setup.</p>
              </div>
            </div>
          </div>
        )}
        {imagePreview && (
          <div className="image-lightbox-backdrop" onClick={(event) => {
            if (event.target === event.currentTarget) setImagePreview(null)
          }}>
            <section className="image-lightbox" role="dialog" aria-modal="true" aria-label={`Image of ${imagePreview.alt}`}>
              <button type="button" className="asset-modal-close image-lightbox-close" aria-label="Close image preview" onClick={() => setImagePreview(null)}>
                <X size={20} />
              </button>
              <img src={imagePreview.src} alt={imagePreview.alt} />
              <p>{imagePreview.alt}</p>
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
