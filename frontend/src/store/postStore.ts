import { create } from 'zustand';
import api from '../utils/api';
import { handleApiError } from '../utils/helpers';

export interface Post {
  id: string;
  userId: string;
  content: string;
  mediaUrl?: string;
  mediaType?: string;
  audioUrl?: string;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  createdAt: string;
  updatedAt: string;
  user: {
    username: string;
    displayName: string;
    avatarUrl?: string;
  };
  isLiked: boolean;
}

interface PostState {
  posts: Post[];
  isLoading: boolean;
  hasMore: boolean;
  error: string | null;
  fetchPosts: (offset?: number) => Promise<void>;
  createPost: (content: string, media?: File, audio?: File) => Promise<void>;
  deletePost: (postId: string) => Promise<void>;
  toggleLike: (postId: string) => Promise<void>;
  recordView: (postId: string) => Promise<void>;
  clearPosts: () => void;
}

export const usePostStore = create<PostState>((set, get) => ({
  posts: [],
  isLoading: false,
  hasMore: true,
  error: null,

  fetchPosts: async (offset = 0) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/posts', {
        params: { limit: 20, offset },
      });

      const newPosts = response.data;
      
      set((state) => ({
        posts: offset === 0 ? newPosts : [...state.posts, ...newPosts],
        hasMore: newPosts.length === 20,
        isLoading: false,
      }));
    } catch (error) {
      set({
        error: handleApiError(error),
        isLoading: false,
      });
    }
  },

  createPost: async (content: string, media?: File, audio?: File) => {
    set({ isLoading: true, error: null });
    try {
      const formData = new FormData();
      formData.append('content', content);
      if (media) formData.append('media', media);
      if (audio) formData.append('audio', audio);

      const response = await api.post('/posts', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      set((state) => ({
        posts: [response.data, ...state.posts],
        isLoading: false,
      }));
    } catch (error) {
      set({
        error: handleApiError(error),
        isLoading: false,
      });
      throw error;
    }
  },

  deletePost: async (postId: string) => {
    try {
      await api.delete(`/posts/${postId}`);
      set((state) => ({
        posts: state.posts.filter((post) => post.id !== postId),
      }));
    } catch (error) {
      set({ error: handleApiError(error) });
      throw error;
    }
  },

  toggleLike: async (postId: string) => {
    try {
      const response = await api.post(`/posts/${postId}/like`);
      const { liked } = response.data;

      set((state) => ({
        posts: state.posts.map((post) =>
          post.id === postId
            ? {
                ...post,
                isLiked: liked,
                likesCount: liked ? post.likesCount + 1 : post.likesCount - 1,
              }
            : post
        ),
      }));
    } catch (error) {
      console.error('Toggle like error:', error);
    }
  },

  recordView: async (postId: string) => {
    try {
      await api.post(`/posts/${postId}/view`);
      
      set((state) => ({
        posts: state.posts.map((post) =>
          post.id === postId
            ? { ...post, viewsCount: post.viewsCount + 1 }
            : post
        ),
      }));
    } catch (error) {
      console.error('Record view error:', error);
    }
  },

  clearPosts: () => set({ posts: [], hasMore: true }),
}));
