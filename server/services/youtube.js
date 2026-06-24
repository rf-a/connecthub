const axios = require('axios');

const YOUTUBE_API = 'https://www.googleapis.com/youtube/v3';

const youtubeGet = async (endpoint, params = {}) => {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) throw new Error('YouTube API key not configured');
  const res = await axios.get(`${YOUTUBE_API}${endpoint}`, {
    params: { key: apiKey, ...params },
    timeout: 5000,
  });
  return res.data;
};

const parseDuration = (iso) => {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || 0);
  const minutes = parseInt(match[2] || 0);
  const seconds = parseInt(match[3] || 0);
  return (hours * 3600 + minutes * 60 + seconds) * 1000;
};

const searchVideos = async (query, limit = 20) => {
  const data = await youtubeGet('/search', {
    part: 'snippet',
    q: query,
    type: 'video',
    videoCategoryId: '10',
    maxResults: limit,
  });

  const videoIds = data.items.map(i => i.id.videoId).join(',');
  let durations = {};
  if (videoIds) {
    const details = await youtubeGet('/videos', {
      part: 'contentDetails',
      id: videoIds,
    });
    details.items.forEach(i => {
      durations[i.id] = parseDuration(i.contentDetails.duration);
    });
  }

  return data.items.map(i => ({
    id: i.id.videoId,
    title: i.snippet.title,
    artist: i.snippet.channelTitle,
    albumArt: i.snippet.thumbnails?.high?.url || i.snippet.thumbnails?.default?.url || '',
    duration: durations[i.id.videoId] || 0,
    source: 'youtube',
    externalUrl: `https://www.youtube.com/watch?v=${i.id.videoId}`,
  }));
};

const getVideo = async (videoId) => {
  const data = await youtubeGet('/videos', {
    part: 'snippet,contentDetails',
    id: videoId,
  });
  if (!data.items.length) return null;
  const i = data.items[0];
  return {
    id: i.id,
    title: i.snippet.title,
    artist: i.snippet.channelTitle,
    albumArt: i.snippet.thumbnails?.high?.url || i.snippet.thumbnails?.default?.url || '',
    duration: parseDuration(i.contentDetails.duration),
    source: 'youtube',
    externalUrl: `https://www.youtube.com/watch?v=${i.id}`,
  };
};

module.exports = { searchVideos, getVideo };
