import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import {
  getSession,
  onAuthStateChange,
  signInWithPassword as apiSignInWithPassword,
  signUpWithPassword as apiSignUpWithPassword,
  signInWithOAuth as apiSignInWithOAuth,
  resetPasswordForEmail as apiResetPasswordForEmail,
  signOut as apiSignOut,
  deleteOwnAccount as apiDeleteOwnAccount,
} from './session'
import { clearAllLocalData } from '../cache/idbCache.js'

// oxlint-disable-next-line react/only-export-components
export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    // Initial session load
    getSession()
      .then((initialSession) => {
        if (isMounted) {
          setSession(initialSession)
          setUser(initialSession?.user ?? null)
          setIsLoading(false)
        }
      })
      .catch((error) => {
        console.error('[AuthContext] Error getting initial session:', error)
        if (isMounted) {
          setIsLoading(false)
        }
      })

    // Listen to auth state changes (login, logout, refresh, etc.)
    const unsubscribe = onAuthStateChange((newSession) => {
      if (isMounted) {
        setSession(newSession)
        setUser(newSession?.user ?? null)
        setIsLoading(false)
      }
    })

    return () => {
      isMounted = false
      if (typeof unsubscribe === 'function') {
        unsubscribe()
      }
    }
  }, [])

  const signInWithPassword = useCallback(async (credentials) => {
    return apiSignInWithPassword(credentials)
  }, [])

  const signUpWithPassword = useCallback(async (credentials) => {
    return apiSignUpWithPassword(credentials)
  }, [])

  const signInWithOAuth = useCallback(async (options) => {
    return apiSignInWithOAuth(options)
  }, [])

  const resetPasswordForEmail = useCallback(async (email) => {
    if (typeof apiResetPasswordForEmail === 'function') {
      return apiResetPasswordForEmail(email)
    }
    return { data: {}, error: null }
  }, [])

  const signOut = useCallback(async () => {
    try {
      await apiSignOut()
    } catch (error) {
      console.warn('[AuthContext] Error during remote signOut, clearing local session anyway:', error)
    } finally {
      await clearAllLocalData()
      setSession(null)
      setUser(null)
    }
  }, [])

  const deleteAccount = useCallback(async () => {
    try {
      const res = typeof apiDeleteOwnAccount === 'function' ? await apiDeleteOwnAccount() : { error: null }
      if (res?.error) {
        return res
      }

      await clearAllLocalData()
      try {
        await apiSignOut()
      } catch (signOutError) {
        console.warn('[AuthContext] Error during signOut after account deletion:', signOutError)
      }
      setSession(null)
      setUser(null)
      return res ?? { error: null }
    } catch (error) {
      return { error }
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      session,
      isLoading,
      signInWithPassword,
      signUpWithPassword,
      signInWithOAuth,
      resetPasswordForEmail,
      signOut,
      deleteAccount,
    }),
    [user, session, isLoading, signInWithPassword, signUpWithPassword, signInWithOAuth, resetPasswordForEmail, signOut, deleteAccount]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
