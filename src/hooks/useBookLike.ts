import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

export interface UseBookLikeReturn {
  isLiked: boolean;
  likeCount: number;
  toggleLike: () => Promise<void>;
  likeLoading: boolean;
}

export function useBookLike(bookId: string, initialCount = 0): UseBookLikeReturn {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(initialCount);
  const [likeLoading, setLikeLoading] = useState(false);

  useEffect(() => {
    if (!user || !bookId) return;

    Promise.all([
      supabase
        .from('book_likes')
        .select('id')
        .eq('student_id', user.id)
        .eq('book_id', bookId)
        .maybeSingle(),
      supabase
        .from('book_likes')
        .select('id', { count: 'exact', head: true })
        .eq('book_id', bookId),
    ]).then(([likedRes, countRes]) => {
      setIsLiked(!!likedRes.data);
      setLikeCount(countRes.count ?? 0);
    });
  }, [user?.id, bookId]);

  const toggleLike = async () => {
    if (!user) return;
    setLikeLoading(true);

    // Optimistic update
    const wasLiked = isLiked;
    setIsLiked(!wasLiked);
    setLikeCount(c => (wasLiked ? c - 1 : c + 1));

    try {
      if (wasLiked) {
        const { error } = await supabase
          .from('book_likes')
          .delete()
          .eq('student_id', user.id)
          .eq('book_id', bookId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('book_likes')
          .insert({ student_id: user.id, book_id: bookId });
        if (error) throw error;

        // Check if 10-likes badge should be awarded
        await supabase.rpc('check_and_award_badges', { p_student_id: user.id });
      }
      // Refresh dashboard favorites count (likes feed into the favorites stat card)
      queryClient.invalidateQueries({ queryKey: ['student-stats'] });
    } catch {
      // Revert optimistic update on failure
      setIsLiked(wasLiked);
      setLikeCount(c => (wasLiked ? c + 1 : c - 1));
    } finally {
      setLikeLoading(false);
    }
  };

  return { isLiked, likeCount, toggleLike, likeLoading };
}
