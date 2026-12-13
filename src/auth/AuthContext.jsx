import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [notes, setNotes] = useState({});
  const [favorites, setFavorites] = useState({});
  const [loading, setLoading] = useState(true);

  const loadNotes = useCallback(async () => {
    const data = await api.listNotes();
    setNotes(Object.fromEntries(data.notes.map((note) => [note.placeId, note])));
  }, []);

  const loadFavorites = useCallback(async () => {
    const data = await api.listFavorites();
    setFavorites(Object.fromEntries(data.favorites.map((favorite) => [favorite.placeId, favorite])));
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.me();
        if (!cancelled && data.user) {
          setUser(data.user);
          await Promise.all([loadNotes(), loadFavorites()]);
        }
      } catch {
        // сервер недоступен — работаем как анонимный пользователь
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadNotes, loadFavorites]);

  const login = useCallback(async (email, password) => {
    const data = await api.login(email, password);
    setUser(data.user);
    await Promise.all([loadNotes(), loadFavorites()]);
  }, [loadNotes, loadFavorites]);

  const register = useCallback(async (email, password) => {
    const data = await api.register(email, password);
    setUser(data.user);
    setNotes({});
    setFavorites({});
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
      setNotes({});
      setFavorites({});
    }
  }, []);

  const saveNote = useCallback(async (placeId, body) => {
    try {
      const data = await api.saveNote(placeId, body);
      setNotes((prev) => ({ ...prev, [placeId]: data.note }));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setUser(null);
        throw new Error('Сессия истекла, войдите снова');
      }
      throw error;
    }
  }, []);

  const deleteNote = useCallback(async (placeId) => {
    try {
      await api.deleteNote(placeId);
      setNotes((prev) => {
        const next = { ...prev };
        delete next[placeId];
        return next;
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setUser(null);
        throw new Error('Сессия истекла, войдите снова');
      }
      throw error;
    }
  }, []);

  const setFavorite = useCallback(async (placeId, value) => {
    try {
      if (value) {
        const data = await api.addFavorite(placeId);
        setFavorites((prev) => ({ ...prev, [placeId]: data.favorite }));
      } else {
        await api.removeFavorite(placeId);
        setFavorites((prev) => {
          const next = { ...prev };
          delete next[placeId];
          return next;
        });
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setUser(null);
        throw new Error('Сессия истекла, войдите снова');
      }
      throw error;
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      notes,
      favorites,
      loading,
      login,
      register,
      logout,
      saveNote,
      deleteNote,
      setFavorite,
    }),
    [user, notes, favorites, loading, login, register, logout, saveNote, deleteNote, setFavorite],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth должен вызываться внутри AuthProvider');
  return context;
}
