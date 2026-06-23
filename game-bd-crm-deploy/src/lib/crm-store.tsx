'use client'

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { Developer, Game, Channel, FollowUp, Contract } from '@/types'
import { supabase } from '@/lib/supabase'

// ============ Supabase 数据存储层 =============

export interface CRMDataStore {
  developers: Developer[]
  games: Game[]
  channels: Channel[]
  followUps: FollowUp[]
  contracts: Contract[]
  loaded: boolean
  loading: boolean
  error: string | null

  // Developers CRUD
  addDeveloper: (dev: Omit<Developer, 'id' | 'created_at' | 'updated_at'>) => Promise<Developer>
  updateDeveloper: (id: string, dev: Partial<Developer>) => Promise<void>
  deleteDeveloper: (id: string) => Promise<void>

  // Games CRUD
  addGame: (game: Omit<Game, 'id' | 'created_at' | 'updated_at'>) => Promise<Game>
  updateGame: (id: string, game: Partial<Game>) => Promise<void>
  deleteGame: (id: string) => Promise<void>

  // Channels CRUD
  addChannel: (ch: Omit<Channel, 'id' | 'created_at' | 'updated_at'>) => Promise<Channel>
  updateChannel: (id: string, ch: Partial<Channel>) => Promise<void>
  deleteChannel: (id: string) => Promise<void>

  // FollowUps CRUD
  addFollowUp: (fu: Omit<FollowUp, 'id' | 'created_at' | 'updated_at'>) => Promise<FollowUp>
  deleteFollowUp: (id: string) => Promise<void>

  // Contracts CRUD
  addContract: (ct: Omit<Contract, 'id' | 'created_at' | 'updated_at'>) => Promise<Contract>
  updateContract: (id: string, ct: Partial<Contract>) => Promise<void>
  deleteContract: (id: string) => Promise<void>

  // Batch import
  batchImportDevelopers: (devs: Developer[]) => Promise<{ created: number; updated: number; skipped: number }>
  batchImportGames: (games: Game[]) => Promise<{ created: number; updated: number; skipped: number }>

  // Stats
  getStats: () => { totalDevs: number; totalGames: number; totalChannels: number; totalContracts: number }

  // Reset
  clearAll: () => Promise<void>

  // Refresh data
  refreshData: () => Promise<void>
}

const CRMContext = createContext<CRMDataStore | null>(null)

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8)
}

function now(): string {
  return new Date().toISOString()
}

export function CRMProvider({ children }: { children: React.ReactNode }) {
  const [developers, setDevelopers] = useState<Developer[]>([])
  const [games, setGames] = useState<Game[]>([])
  const [channels, setChannels] = useState<Channel[]>([])
  const [followUps, setFollowUps] = useState<FollowUp[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 用 ref 始终持有最新数据，避免闭包陷阱
  const devsRef = useRef<Developer[]>([])
  const gamesRef = useRef<Game[]>([])
  const channelsRef = useRef<Channel[]>([])
  const followUpsRef = useRef<FollowUp[]>([])
  const contractsRef = useRef<Contract[]>([])

  // ============ 数据加载 ============
  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [devsRes, gamesRes, channelsRes, followUpsRes, contractsRes] = await Promise.all([
        supabase.from('developers').select() as any,
        supabase.from('games').select() as any,
        supabase.from('channels').select() as any,
        supabase.from('follow_ups').select() as any,
        supabase.from('contracts').select() as any,
      ])
      
      // 手动排序（TypeScript 类型问题，暂时客户端排序）
      const devs = (devsRes.data || []).sort((a: any, b: any) => (b.updated_at || '').localeCompare(a.updated_at || ''))
      const games = (gamesRes.data || []).sort((a: any, b: any) => (b.updated_at || '').localeCompare(a.updated_at || ''))
      const channels = (channelsRes.data || []).sort((a: any, b: any) => (b.updated_at || '').localeCompare(a.updated_at || ''))
      const followUps = (followUpsRes.data || []).sort((a: any, b: any) => (b.date || '').localeCompare(a.date || ''))
      const contracts = (contractsRes.data || []).sort((a: any, b: any) => (b.updated_at || '').localeCompare(a.updated_at || ''))

      if (devsRes.error) throw devsRes.error
      if (gamesRes.error) throw gamesRes.error
      if (channelsRes.error) throw channelsRes.error
      if (followUpsRes.error) throw followUpsRes.error
      if (contractsRes.error) throw contractsRes.error

      setDevelopers(devs)
      setGames(games)
      setChannels(channels)
      setFollowUps(followUps)
      setContracts(contracts)

      devsRef.current = devs
      gamesRef.current = games
      channelsRef.current = channels
      followUpsRef.current = followUps
      contractsRef.current = contracts

      setLoaded(true)
    } catch (err: any) {
      console.error('加载数据失败:', err)
      setError(err.message || '加载数据失败')
    } finally {
      setLoading(false)
    }
  }, [])

  // 初始加载
  useEffect(() => {
    loadData()
  }, [loadData])

  // ============ Developers CRUD ============
  const addDeveloper = useCallback(async (dev: Omit<Developer, 'id' | 'created_at' | 'updated_at'>): Promise<Developer> => {
    const newDev = {
      ...dev,
      id: generateId(),
      created_at: now(),
      updated_at: now(),
    }
    const { data, error } = await supabase.from('developers').insert([newDev]).select().single()
    if (error) throw error
    
    setDevelopers(prev => {
      const next = [data, ...prev]
      devsRef.current = next
      return next
    })
    return data
  }, [])

  const updateDeveloper = useCallback(async (id: string, updates: Partial<Developer>) => {
    const { error } = await supabase.from('developers').update({ ...updates, updated_at: now() }).eq('id', id)
    if (error) throw error
    
    setDevelopers(prev => {
      const next = prev.map(d => d.id === id ? { ...d, ...updates, updated_at: now() } : d)
      devsRef.current = next
      return next
    })
  }, [])

  const deleteDeveloper = useCallback(async (id: string) => {
    const { error } = await supabase.from('developers').delete().eq('id', id)
    if (error) throw error
    
    setDevelopers(prev => {
      const next = prev.filter(d => d.id !== id)
      devsRef.current = next
      return next
    })
  }, [])

  // ============ Games CRUD ============
  const addGame = useCallback(async (game: Omit<Game, 'id' | 'created_at' | 'updated_at'>): Promise<Game> => {
    const newGame = {
      ...game,
      id: generateId(),
      created_at: now(),
      updated_at: now(),
    }
    const { data, error } = await supabase.from('games').insert([newGame]).select().single()
    if (error) throw error
    
    setGames(prev => {
      const next = [data, ...prev]
      gamesRef.current = next
      return next
    })
    return data
  }, [])

  const updateGame = useCallback(async (id: string, updates: Partial<Game>) => {
    const { error } = await supabase.from('games').update({ ...updates, updated_at: now() }).eq('id', id)
    if (error) throw error
    
    setGames(prev => {
      const next = prev.map(g => g.id === id ? { ...g, ...updates, updated_at: now() } : g)
      gamesRef.current = next
      return next
    })
  }, [])

  const deleteGame = useCallback(async (id: string) => {
    const { error } = await supabase.from('games').delete().eq('id', id)
    if (error) throw error
    
    setGames(prev => {
      const next = prev.filter(g => g.id !== id)
      gamesRef.current = next
      return next
    })
  }, [])

  // ============ Channels CRUD ============
  const addChannel = useCallback(async (ch: Omit<Channel, 'id' | 'created_at' | 'updated_at'>): Promise<Channel> => {
    const newCh = {
      ...ch,
      id: generateId(),
      created_at: now(),
      updated_at: now(),
    }
    const { data, error } = await supabase.from('channels').insert([newCh]).select().single()
    if (error) throw error
    
    setChannels(prev => {
      const next = [data, ...prev]
      channelsRef.current = next
      return next
    })
    return data
  }, [])

  const updateChannel = useCallback(async (id: string, updates: Partial<Channel>) => {
    const { error } = await supabase.from('channels').update({ ...updates, updated_at: now() }).eq('id', id)
    if (error) throw error
    
    setChannels(prev => {
      const next = prev.map(c => c.id === id ? { ...c, ...updates, updated_at: now() } : c)
      channelsRef.current = next
      return next
    })
  }, [])

  const deleteChannel = useCallback(async (id: string) => {
    const { error } = await supabase.from('channels').delete().eq('id', id)
    if (error) throw error
    
    setChannels(prev => {
      const next = prev.filter(c => c.id !== id)
      channelsRef.current = next
      return next
    })
  }, [])

  // ============ FollowUps CRUD ============
  const addFollowUp = useCallback(async (fu: Omit<FollowUp, 'id' | 'created_at' | 'updated_at'>): Promise<FollowUp> => {
    const newFu = {
      ...fu,
      id: generateId(),
      created_at: now(),
      updated_at: now(),
    }
    const { data, error } = await supabase.from('follow_ups').insert([newFu]).select().single()
    if (error) throw error
    
    setFollowUps(prev => {
      const next = [data, ...prev]
      followUpsRef.current = next
      return next
    })
    return data
  }, [])

  const deleteFollowUp = useCallback(async (id: string) => {
    const { error } = await supabase.from('follow_ups').delete().eq('id', id)
    if (error) throw error
    
    setFollowUps(prev => {
      const next = prev.filter(f => f.id !== id)
      followUpsRef.current = next
      return next
    })
  }, [])

  // ============ Contracts CRUD ============
  const addContract = useCallback(async (ct: Omit<Contract, 'id' | 'created_at' | 'updated_at'>): Promise<Contract> => {
    const newCt = {
      ...ct,
      id: generateId(),
      created_at: now(),
      updated_at: now(),
    }
    const { data, error } = await supabase.from('contracts').insert([newCt]).select().single()
    if (error) throw error
    
    setContracts(prev => {
      const next = [data, ...prev]
      contractsRef.current = next
      return next
    })
    return data
  }, [])

  const updateContract = useCallback(async (id: string, updates: Partial<Contract>) => {
    const { error } = await supabase.from('contracts').update({ ...updates, updated_at: now() }).eq('id', id)
    if (error) throw error
    
    setContracts(prev => {
      const next = prev.map(c => c.id === id ? { ...c, ...updates, updated_at: now() } : c)
      contractsRef.current = next
      return next
    })
  }, [])

  const deleteContract = useCallback(async (id: string) => {
    const { error } = await supabase.from('contracts').delete().eq('id', id)
    if (error) throw error
    
    setContracts(prev => {
      const next = prev.filter(c => c.id !== id)
      contractsRef.current = next
      return next
    })
  }, [])

  // ============ Batch Import ============
  const batchImportDevelopers = useCallback(async (newDevs: Developer[]): Promise<{ created: number; updated: number; skipped: number }> => {
    let created = 0
    let updated = 0
    let skipped = 0

    for (const nd of newDevs) {
      if (!nd.company_name) {
        skipped++
        continue
      }

      const existing = developers.find(d => d.company_name.toLowerCase() === nd.company_name.toLowerCase())
      
      if (existing) {
        // 更新现有记录
        await updateDeveloper(existing.id, nd)
        updated++
      } else {
        // 创建新记录
        await addDeveloper(nd)
        created++
      }
    }

    return { created, updated, skipped }
  }, [developers, addDeveloper, updateDeveloper])

  const batchImportGames = useCallback(async (newGames: Game[]): Promise<{ created: number; updated: number; skipped: number }> => {
    let created = 0
    let updated = 0
    let skipped = 0

    for (const ng of newGames) {
      if (!ng.game_name) {
        skipped++
        continue
      }

      const existing = games.find(g => g.game_name.toLowerCase() === ng.game_name.toLowerCase())
      
      if (existing) {
        await updateGame(existing.id, ng)
        updated++
      } else {
        await addGame(ng)
        created++
      }
    }

    return { created, updated, skipped }
  }, [games, addGame, updateGame])

  // ============ Stats ============
  const getStats = useCallback(() => {
    return {
      totalDevs: developers.length,
      totalGames: games.length,
      totalChannels: channels.length,
      totalContracts: contracts.length,
    }
  }, [developers, games, channels, contracts])

  // ============ Reset ============
  const clearAll = useCallback(async () => {
    await Promise.all([
      supabase.from('developers').delete().neq('id', ''),
      supabase.from('games').delete().neq('id', ''),
      supabase.from('channels').delete().neq('id', ''),
      supabase.from('follow_ups').delete().neq('id', ''),
      supabase.from('contracts').delete().neq('id', ''),
    ])
    await loadData()
  }, [loadData])

  // ============ Refresh ============
  const refreshData = useCallback(async () => {
    await loadData()
  }, [loadData])

  // ============ Context Value ============
  const contextValue: CRMDataStore = {
    developers,
    games,
    channels,
    followUps,
    contracts,
    loaded,
    loading,
    error,

    addDeveloper,
    updateDeveloper,
    deleteDeveloper,

    addGame,
    updateGame,
    deleteGame,

    addChannel,
    updateChannel,
    deleteChannel,

    addFollowUp,
    deleteFollowUp,

    addContract,
    updateContract,
    deleteContract,

    batchImportDevelopers,
    batchImportGames,

    getStats,
    clearAll,
    refreshData,
  }

  return (
    <CRMContext.Provider value={contextValue}>
      {children}
    </CRMContext.Provider>
  )
}

export function useCRM() {
  const context = useContext(CRMContext)
  if (!context) {
    throw new Error('useCRM must be used within a CRMProvider')
  }
  return context
}
