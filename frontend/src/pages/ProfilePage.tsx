import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { FiCalendar, FiEdit } from 'react-icons/fi';
import api from '../utils/api';
import { formatDate, getImageUrl, handleApiError } from '../utils/helpers';
import { useAuthStore } from '../store/authStore';
import PostCard from '../components/PostCard';
import { Post } from '../store/postStore';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { username } = useParams();
  const { user: currentUser } = useAuthStore();
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');

  useEffect(() => {
    loadProfile();
    loadPosts();
  }, [username]);

  const loadProfile = async () => {
    try {
      const response = await api.get(`/users/${username}`);
      setProfile(response.data);
      setDisplayName(response.data.displayName || '');
      setBio(response.data.bio || '');
    } catch (error) {
      toast.error('Failed to load profile');
    } finally {
      setIsLoading(false);
    }
  };

  const loadPosts = async () => {
    try {
      const response = await api.get(`/posts/user/${username}`);
      setPosts(response.data);
    } catch (error) {
      console.error('Failed to load posts');
    }
  };

  const handleUpdateProfile = async () => {
    try {
      const formData = new FormData();
      formData.append('displayName', displayName);
      formData.append('bio', bio);

      await api.put('/users/profile', formData);
      toast.success('Profile updated');
      setIsEditing(false);
      loadProfile();
    } catch (error) {
      toast.error(handleApiError(error));
    }
  };

  const handleLike = async (postId: string) => {
    try {
      await api.post(`/posts/${postId}/like`);
      loadPosts();
    } catch (error) {
      console.error('Like error');
    }
  };

  const handleDelete = async (postId: string) => {
    if (window.confirm('Delete this post?')) {
      try {
        await api.delete(`/posts/${postId}`);
        setPosts(posts.filter(p => p.id !== postId));
        toast.success('Post deleted');
      } catch (error) {
        toast.error('Failed to delete');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
      </div>
    );
  }

  if (!profile) {
    return <div className="p-4 text-center">User not found</div>;
  }

  const isOwnProfile = currentUser?.username === username;

  return (
    <div>
      <div className="sticky top-0 glass-dark backdrop-blur-xl border-b border-white/10 p-4 z-10">
        <h1 className="text-xl font-bold">Profile</h1>
      </div>

      <div className="glass-dark min-h-[200px] relative">
        {profile.coverUrl && (
          <img src={getImageUrl(profile.coverUrl)} alt="Cover" className="w-full h-full object-cover" />
        )}
      </div>

      <div className="p-4">
        <div className="flex justify-between items-start">
          <img
            src={getImageUrl(profile.avatarUrl) || '/default-avatar.png'}
            alt={profile.displayName}
            className="w-32 h-32 rounded-full border-4 border-black -mt-16 object-cover"
          />
          
          {isOwnProfile && (
            <button onClick={() => setIsEditing(!isEditing)} className="btn-secondary">
              <FiEdit className="inline mr-2" />
              Edit Profile
            </button>
          )}
        </div>

        {isEditing ? (
          <div className="mt-4 space-y-4">
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Display Name"
              className="input-field"
            />
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Bio"
              className="input-field"
              rows={3}
            />
            <div className="flex space-x-2">
              <button onClick={handleUpdateProfile} className="btn-primary">Save</button>
              <button onClick={() => setIsEditing(false)} className="btn-secondary">Cancel</button>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <h2 className="text-2xl font-bold">{profile.displayName}</h2>
            <p className="text-gray-400">@{profile.username}</p>
            {profile.bio && <p className="mt-3">{profile.bio}</p>}
            <div className="flex items-center mt-3 text-gray-400">
              <FiCalendar className="mr-2" />
              <span>Joined {formatDate(profile.createdAt)}</span>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-white/10 mt-4">
        <div className="p-4 font-semibold border-b border-white/10">Posts</div>
        {posts.map(post => (
          <PostCard
            key={post.id}
            post={post}
            onLike={handleLike}
            onDelete={handleDelete}
            onView={() => {}}
          />
        ))}
        {posts.length === 0 && (
          <div className="text-center p-8 text-gray-400">No posts yet</div>
        )}
      </div>
    </div>
  );
}
