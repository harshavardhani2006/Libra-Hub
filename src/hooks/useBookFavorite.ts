import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

export interface UseBookFavoriteReturn {
  isFavorited: boolean;
  toggleFavorite: () => Promise<void>;
  favLoading: boolean;
}

export function useBookFavorite(bookId: string): UseBookFavoriteReturn {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isFavorited, setIsFavorited] = useState(false);
  const [favLoading, setFavLoading] = useState(false);

  useEffect(() => {
    if (!user || !bookId) return;

    supabase
      .from('favorites')
      .select('id')
      .eq('student_id', user.id)
      .eq('book_id', bookId)
      .maybeSingle()
      .then(({ data }) => {
        setIsFavorited(!!data);
      });
  }, [user?.id, bookId]);

  const toggleFavorite = async () => {
    if (!user) return;
    setFavLoading(true);

    const wasFavorited = isFavorited;
    // Optimistic update
    setIsFavorited(!wasFavorited);

    try {
      if (wasFavorited) {
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('student_id', user.id)
          .eq('book_id', bookId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('favorites')
          .insert({ student_id: user.id, book_id: bookId });
        if (error) throw error;
      }
      // Refresh dashboard favorites count
      queryClient.invalidateQueries({ queryKey: ['student-stats'] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
    } catch {
      // Revert on failure
      setIsFavorited(wasFavorited);
    } finally {
      setFavLoading(false);
    }
  };

  return { isFavorited, toggleFavorite, favLoading };
}
