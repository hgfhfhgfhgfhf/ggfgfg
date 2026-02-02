import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FiSearch } from 'react-icons/fi';
import api from '../utils/api';
import { debounce, getImageUrl } from '../utils/helpers';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any>({ users: [], posts: [] });
  const [isSearching, setIsSearching] = useState(false);

  const performSearch = useCallback(
    debounce(async (searchQuery: string) => {
      if (!searchQuery.trim()) {
        setResults({ users: [], posts: [] });
        return;
      }

      setIsSearching(true);
      try {
        const response = await api.get('/search', {
          params: { q: searchQuery, type: 'all' },
        });
        setResults(response.data);
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setIsSearching(false);
      }
    }, 500),
    []
  );

  const handleSearch = (value: string) => {
    setQuery(value);
    performSearch(value);
  };

  return (
    <div>
      <div className="sticky top-0 glass-dark backdrop-blur-xl border-b border-white/10 p-4 z-10">
        <h1 className="text-xl font-bold mb-4">Search</h1>
        <div className="relative">
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search users and posts..."
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-full glass focus:outline-none focus:ring-2 focus:ring-white/30"
          />
        </div>
      </div>

      <div className="p-4">
        {isSearching && (
          <div className="flex justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-white"></div>
          </div>
        )}

        {!isSearching && query && (
          <>
            {results.users.length > 0 && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold mb-3">Users</h2>
                <div className="space-y-2">
                  {results.users.map((user: any) => (
                    <Link
                      key={user.id}
                      to={`/profile/${user.username}`}
                      className="flex items-center space-x-3 p-3 glass rounded-lg hover:bg-white/10 transition-all"
                    >
                      <img
                        src={getImageUrl(user.avatarUrl) || '/default-avatar.png'}
                        alt={user.displayName}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                      <div>
                        <div className="font-semibold">{user.displayName}</div>
                        <div className="text-sm text-gray-400">@{user.username}</div>
                        {user.bio && <div className="text-sm text-gray-300 mt-1">{user.bio}</div>}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {results.posts.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold mb-3">Posts</h2>
                <div className="space-y-2">
                  {results.posts.map((post: any) => (
                    <div key={post.id} className="glass rounded-lg p-4">
                      <Link to={`/profile/${post.user.username}`} className="flex items-center space-x-2 mb-2">
                        <img
                          src={getImageUrl(post.user.avatarUrl) || '/default-avatar.png'}
                          alt={post.user.displayName}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                        <span className="font-semibold">{post.user.displayName}</span>
                        <span className="text-gray-400 text-sm">@{post.user.username}</span>
                      </Link>
                      <p className="text-white">{post.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!isSearching && query && results.users.length === 0 && results.posts.length === 0 && (
              <div className="text-center text-gray-400 p-8">
                No results found for "{query}"
              </div>
            )}
          </>
        )}

        {!query && !isSearching && (
          <div className="text-center text-gray-400 p-8">
            Search for users and posts
          </div>
        )}
      </div>
    </div>
  );
}
