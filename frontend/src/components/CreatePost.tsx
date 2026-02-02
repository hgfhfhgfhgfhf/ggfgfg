import { useState, FormEvent } from 'react';
import { FiImage, FiMic } from 'react-icons/fi';
import { useAuthStore } from '../store/authStore';
import { getImageUrl } from '../utils/helpers';
import toast from 'react-hot-toast';

interface CreatePostProps {
  onPost: (content: string, media?: File, audio?: File) => Promise<void>;
}

export default function CreatePost({ onPost }: CreatePostProps) {
  const { user } = useAuthStore();
  const [content, setContent] = useState('');
  const [media, setMedia] = useState<File | null>(null);
  const [audio, setAudio] = useState<File | null>(null);
  const [isPosting, setIsPosting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !media && !audio) {
      toast.error('Please add some content');
      return;
    }

    setIsPosting(true);
    try {
      await onPost(content, media || undefined, audio || undefined);
      setContent('');
      setMedia(null);
      setAudio(null);
      toast.success('Post created!');
    } catch (error) {
      toast.error('Failed to create post');
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <div className="border-b border-white/10 p-4">
      <div className="flex space-x-3">
        <img
          src={getImageUrl(user?.avatarUrl) || '/default-avatar.png'}
          alt={user?.displayName}
          className="w-12 h-12 rounded-full object-cover"
        />

        <form onSubmit={handleSubmit} className="flex-1">
          <textarea
            placeholder="What's happening?"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full bg-transparent text-white placeholder-gray-400 resize-none outline-none text-lg"
            rows={3}
            maxLength={5000}
          />

          {media && (
            <div className="mt-2 relative">
              <img
                src={URL.createObjectURL(media)}
                alt="Preview"
                className="rounded-xl max-h-64 object-cover"
              />
              <button
                type="button"
                onClick={() => setMedia(null)}
                className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-2 hover:bg-black/70"
              >
                X
              </button>
            </div>
          )}

          {audio && (
            <div className="mt-2 glass p-3 rounded-lg flex items-center justify-between">
              <span className="text-sm">{audio.name}</span>
              <button
                type="button"
                onClick={() => setAudio(null)}
                className="text-red-400 hover:text-red-300"
              >
                Remove
              </button>
            </div>
          )}

          <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
            <div className="flex items-center space-x-2">
              <label className="cursor-pointer text-blue-400 hover:text-blue-300 transition-colors">
                <FiImage size={20} />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files && setMedia(e.target.files[0])}
                  className="hidden"
                />
              </label>

              <label className="cursor-pointer text-green-400 hover:text-green-300 transition-colors">
                <FiMic size={20} />
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => e.target.files && setAudio(e.target.files[0])}
                  className="hidden"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={isPosting || (!content.trim() && !media && !audio)}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPosting ? 'Posting...' : 'Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
