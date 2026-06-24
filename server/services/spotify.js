const axios = require('axios');

const SPOTIFY_API = 'https://api.spotify.com/v1';
const SPOTIFY_ACCOUNTS = 'https://accounts.spotify.com/api/token';

let accessToken = null;
let tokenExpiry = null;

const getAccessToken = async () => {
  if (accessToken && tokenExpiry && Date.now() < tokenExpiry) {
    return accessToken;
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) return null;

  try {
    const res = await axios.post(SPOTIFY_ACCOUNTS,
      'grant_type=client_credentials',
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': 'Basic ' + Buffer.from(clientId + ':' + clientSecret).toString('base64'),
        },
      }
    );
    accessToken = res.data.access_token;
    tokenExpiry = Date.now() + (res.data.expires_in - 60) * 1000;
    return accessToken;
  } catch (err) {
    console.error('Spotify auth error:', err.message);
    return null;
  }
};

const spotifyGet = async (endpoint, params = {}) => {
  const token = await getAccessToken();
  if (!token) throw new Error('Spotify not configured');
  const res = await axios.get(`${SPOTIFY_API}${endpoint}`, {
    headers: { Authorization: `Bearer ${token}` },
    params,
  });
  return res.data;
};

const searchTracks = async (query, limit = 20) => {
  const data = await spotifyGet('/search', { q: query, type: 'track', limit });
  return data.tracks.items.map(t => ({
    id: t.id,
    title: t.name,
    artist: t.artists.map(a => a.name).join(', '),
    albumArt: t.album.images[0]?.url || '',
    duration: t.duration_ms,
    source: 'spotify',
    previewUrl: t.preview_url,
    externalUrl: t.external_urls?.spotify,
  }));
};

const getTrack = async (trackId) => {
  const t = await spotifyGet(`/tracks/${trackId}`);
  return {
    id: t.id,
    title: t.name,
    artist: t.artists.map(a => a.name).join(', '),
    albumArt: t.album.images[0]?.url || '',
    duration: t.duration_ms,
    source: 'spotify',
    previewUrl: t.preview_url,
    externalUrl: t.external_urls?.spotify,
  };
};

const getRecommendations = async (seedTracks = [], limit = 20) => {
  const data = await spotifyGet('/recommendations', {
    seed_tracks: seedTracks.slice(0, 5).join(','),
    limit,
  });
  return data.tracks.map(t => ({
    id: t.id,
    title: t.name,
    artist: t.artists.map(a => a.name).join(', '),
    albumArt: t.album.images[0]?.url || '',
    duration: t.duration_ms,
    source: 'spotify',
    previewUrl: t.preview_url,
    externalUrl: t.external_urls?.spotify,
  }));
};

module.exports = { searchTracks, getTrack, getRecommendations };
