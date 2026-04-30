// Demo-mode mock client.
// Mimics enough of the Supabase JS API surface that the rest of the app
// can keep its existing call sites. Everything is persisted in localStorage.

import type { Profile, WeeklyPlan, WorkoutLog, EnergyLog } from '@/types'
import { mockGeneratePlan, mockReshufflePlan, mockPostWorkoutFeedback } from './mockApi'

// ============================================================
// Storage layer
// ============================================================

const KEYS = {
  session: 'lfp.session',
  users: 'lfp.users',          // { [email]: { id, email, password, full_name } }
  profiles: 'lfp.profiles',    // { [userId]: Profile }
  plans: 'lfp.plans',          // { [id]: WeeklyPlan }
  logs: 'lfp.workout_logs',    // { [id]: WorkoutLog }
  energy: 'lfp.energy_logs',   // { [id]: EnergyLog }
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* quota — ignore */
  }
}

function uuid() {
  // RFC4122-ish for demo only
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

// ============================================================
// Auth
// ============================================================

interface MockUser {
  id: string
  email: string
  password: string
  user_metadata: { full_name?: string }
}

interface MockSession {
  user: { id: string; email: string; user_metadata: { full_name?: string } }
  access_token: string
}

type AuthCallback = (event: string, session: MockSession | null) => void
const authListeners = new Set<AuthCallback>()

function broadcast(event: string, session: MockSession | null) {
  for (const cb of authListeners) {
    try { cb(event, session) } catch { /* ignore */ }
  }
}

function getUsers(): Record<string, MockUser> {
  return read(KEYS.users, {})
}
function saveUsers(u: Record<string, MockUser>) { write(KEYS.users, u) }

function getSession(): MockSession | null {
  return read<MockSession | null>(KEYS.session, null)
}
function setSession(s: MockSession | null) {
  if (s) write(KEYS.session, s)
  else localStorage.removeItem(KEYS.session)
}

const auth = {
  async getSession() {
    return { data: { session: getSession() }, error: null }
  },

  onAuthStateChange(cb: AuthCallback) {
    authListeners.add(cb)
    return {
      data: {
        subscription: {
          unsubscribe: () => { authListeners.delete(cb) },
        },
      },
    }
  },

  async signUp({ email, password }: { email: string; password: string }) {
    if (!email || !password) return { data: null, error: { message: 'Email and password required' } }
    if (password.length < 6) return { data: null, error: { message: 'Password must be at least 6 characters' } }
    const users = getUsers()
    const key = email.toLowerCase().trim()
    if (users[key]) {
      return { data: null, error: { message: 'Account already exists — try signing in' } }
    }
    const id = uuid()
    const user: MockUser = { id, email: key, password, user_metadata: {} }
    users[key] = user
    saveUsers(users)
    const session: MockSession = {
      user: { id, email: key, user_metadata: {} },
      access_token: 'demo-' + id,
    }
    setSession(session)
    setTimeout(() => broadcast('SIGNED_IN', session), 0)
    return { data: { user, session }, error: null }
  },

  async signInWithPassword({ email, password }: { email: string; password: string }) {
    const users = getUsers()
    const key = email.toLowerCase().trim()
    const user = users[key]
    if (!user) return { data: null, error: { message: "No account with that email — try signing up" } }
    if (user.password !== password) return { data: null, error: { message: 'Wrong password' } }
    const session: MockSession = {
      user: { id: user.id, email: user.email, user_metadata: user.user_metadata },
      access_token: 'demo-' + user.id,
    }
    setSession(session)
    setTimeout(() => broadcast('SIGNED_IN', session), 0)
    return { data: { user, session }, error: null }
  },

  async signInWithOAuth(_opts: { provider: string; options?: { redirectTo?: string } }) {
    return {
      data: null,
      error: { message: 'OAuth disabled in demo. Use email + password (any values work).' },
    }
  },

  async signOut() {
    setSession(null)
    setTimeout(() => broadcast('SIGNED_OUT', null), 0)
    return { error: null }
  },
}

// ============================================================
// Query layer (chainable thenable)
// ============================================================

type Op = 'select' | 'insert' | 'update' | 'upsert' | 'delete'

interface QueryState {
  table: string
  op: Op
  payload?: any
  filters: Array<[string, any]>
  upsertOnConflict?: string
  singleMode: 'maybe' | 'single' | null
}

function tableStore(table: string): { key: string } {
  switch (table) {
    case 'profiles': return { key: KEYS.profiles }
    case 'weekly_plans': return { key: KEYS.plans }
    case 'workout_logs': return { key: KEYS.logs }
    case 'energy_logs': return { key: KEYS.energy }
    default: throw new Error(`mock: unknown table ${table}`)
  }
}

function loadTable<T>(table: string): Record<string, T> {
  return read(tableStore(table).key, {} as Record<string, T>)
}
function saveTable<T>(table: string, rows: Record<string, T>) {
  write(tableStore(table).key, rows)
}

function matchFilters(row: any, filters: Array<[string, any]>): boolean {
  return filters.every(([col, val]) => row?.[col] === val)
}

class Query<T = any> implements PromiseLike<{ data: T; error: any }> {
  private state: QueryState

  constructor(table: string, op: Op, payload?: any, opts?: { onConflict?: string }) {
    this.state = {
      table,
      op,
      payload,
      filters: [],
      upsertOnConflict: opts?.onConflict,
      singleMode: null,
    }
  }

  eq(col: string, val: any) {
    this.state.filters.push([col, val])
    return this
  }

  // Selection on insert/update result; we ignore which columns (always *)
  select(_cols?: string) {
    return this
  }

  maybeSingle() {
    this.state.singleMode = 'maybe'
    return this
  }

  single() {
    this.state.singleMode = 'single'
    return this
  }

  // Make awaitable
  then<R1 = { data: T; error: any }, R2 = never>(
    onFulfilled?: ((value: { data: T; error: any }) => R1 | PromiseLike<R1>) | null,
    onRejected?: ((reason: any) => R2 | PromiseLike<R2>) | null,
  ): PromiseLike<R1 | R2> {
    return this.exec().then(onFulfilled, onRejected)
  }

  private async exec(): Promise<{ data: T; error: any }> {
    // Tiny artificial latency keeps the UI feeling like real queries
    await new Promise(r => setTimeout(r, 30))

    try {
      const rows = loadTable<any>(this.state.table)
      switch (this.state.op) {
        case 'select': return this.execSelect(rows)
        case 'insert': return this.execInsert(rows)
        case 'update': return this.execUpdate(rows)
        case 'upsert': return this.execUpsert(rows)
        case 'delete': return this.execDelete(rows)
      }
    } catch (e) {
      return { data: null as any, error: { message: String(e) } }
    }
    return { data: null as any, error: { message: 'unknown op' } }
  }

  private execSelect(rows: Record<string, any>): { data: any; error: any } {
    const matches = Object.values(rows).filter(r => matchFilters(r, this.state.filters))
    if (this.state.singleMode === 'maybe') {
      return { data: matches[0] ?? null, error: null }
    }
    if (this.state.singleMode === 'single') {
      if (!matches[0]) return { data: null, error: { message: 'No row found' } }
      return { data: matches[0], error: null }
    }
    return { data: matches, error: null }
  }

  private execInsert(rows: Record<string, any>): { data: any; error: any } {
    const items: any[] = Array.isArray(this.state.payload) ? this.state.payload : [this.state.payload]
    const inserted: any[] = []
    for (const item of items) {
      const id = item.id ?? uuid()
      const stamped = {
        id,
        created_at: new Date().toISOString(),
        ...item,
      }
      rows[id] = stamped
      inserted.push(stamped)
    }
    saveTable(this.state.table, rows)
    if (this.state.singleMode === 'single') {
      return { data: inserted[0] ?? null, error: null }
    }
    if (this.state.singleMode === 'maybe') {
      return { data: inserted[0] ?? null, error: null }
    }
    return { data: inserted, error: null }
  }

  private execUpdate(rows: Record<string, any>): { data: any; error: any } {
    const matches = Object.entries(rows).filter(([, r]) => matchFilters(r, this.state.filters))
    const updated: any[] = []
    for (const [id, row] of matches) {
      const next = { ...row, ...this.state.payload, updated_at: new Date().toISOString() }
      rows[id] = next
      updated.push(next)
    }
    saveTable(this.state.table, rows)
    if (this.state.singleMode === 'single') {
      if (!updated[0]) return { data: null, error: { message: 'No row updated' } }
      return { data: updated[0], error: null }
    }
    if (this.state.singleMode === 'maybe') {
      return { data: updated[0] ?? null, error: null }
    }
    return { data: updated, error: null }
  }

  private execUpsert(rows: Record<string, any>): { data: any; error: any } {
    const items: any[] = Array.isArray(this.state.payload) ? this.state.payload : [this.state.payload]
    const conflict = this.state.upsertOnConflict?.split(',').map(s => s.trim()) ?? ['id']
    const upserted: any[] = []
    for (const item of items) {
      const existing = Object.entries(rows).find(([, r]) =>
        conflict.every(col => r?.[col] === item[col])
      )
      if (existing) {
        const [id, row] = existing
        const next = { ...row, ...item, id, updated_at: new Date().toISOString() }
        rows[id] = next
        upserted.push(next)
      } else {
        const id = item.id ?? uuid()
        const next = { id, created_at: new Date().toISOString(), ...item }
        rows[id] = next
        upserted.push(next)
      }
    }
    saveTable(this.state.table, rows)
    if (this.state.singleMode === 'single') {
      return { data: upserted[0] ?? null, error: null }
    }
    return { data: upserted, error: null }
  }

  private execDelete(rows: Record<string, any>): { data: any; error: any } {
    const matches = Object.entries(rows).filter(([, r]) => matchFilters(r, this.state.filters))
    for (const [id] of matches) delete rows[id]
    saveTable(this.state.table, rows)
    return { data: null, error: null }
  }
}

// ============================================================
// from(table) builder
// ============================================================

function from(table: string) {
  return {
    select(_cols?: string) { return new Query(table, 'select') },
    insert(payload: any) { return new Query(table, 'insert', payload) },
    update(payload: any) { return new Query(table, 'update', payload) },
    upsert(payload: any, opts?: { onConflict?: string }) {
      return new Query(table, 'upsert', payload, opts)
    },
    delete() { return new Query(table, 'delete') },
  }
}

// ============================================================
// functions.invoke (mocked AI calls)
// ============================================================

const mockFunctions: Record<string, (body: any) => Promise<any>> = {
  'generate-plan': async (body) => mockGeneratePlan(body),
  'reshuffle-plan': async (body) => mockReshufflePlan(body),
  'post-workout-feedback': async (body) => mockPostWorkoutFeedback(body),
}

const functions = {
  async invoke(name: string, { body }: { body: any }) {
    const fn = mockFunctions[name]
    if (!fn) return { data: null, error: { message: `Unknown function ${name}` } }
    try {
      const data = await fn(body ?? {})
      return { data, error: null }
    } catch (e) {
      return { data: null, error: { message: String(e) } }
    }
  },
}

// ============================================================
// Public client
// ============================================================

export const supabase = { auth, from, functions }

// Export typed helpers for places that need raw access
export type { Profile, WeeklyPlan, WorkoutLog, EnergyLog }
