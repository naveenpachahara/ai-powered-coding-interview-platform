
import { useState, useRef, useEffect } from 'react';
import { Pause, Play } from 'lucide-react';

const Editorial = ({ secureUrl, thumbnailUrl }) => {
  const videoRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [isHovering, setIsHovering] = useState(false);
  const [videoError, setVideoError] = useState('');

  // Format seconds safely
  const formatTime = (seconds) => {
    if (!Number.isFinite(seconds) || seconds < 0) {
      return '0:00';
    }

    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  // Play / Pause video
  const togglePlayPause = async () => {
    const video = videoRef.current;

    if (!video) return;

    try {
      if (video.paused) {
        await video.play();
      } else {
        video.pause();
      }
    } catch (error) {
      console.error('Video playback failed:', error);
      setVideoError('Unable to play video. Please check the video URL.');
    }
  };

  // Handle video metadata
  const handleLoadedMetadata = () => {
    const video = videoRef.current;

    if (!video) return;

    const duration = video.duration;

    setVideoDuration(
      Number.isFinite(duration) ? duration : 0
    );

    setVideoError('');

    console.log('Video duration:', duration);
  };

  // Update current time
  const handleTimeUpdate = () => {
    const video = videoRef.current;

    if (video) {
      setCurrentTime(
        Number.isFinite(video.currentTime)
          ? video.currentTime
          : 0
      );
    }
  };

  // Handle seeking
  const handleSeek = (e) => {
    const video = videoRef.current;
    const time = Number(e.target.value);

    if (video && Number.isFinite(time)) {
      video.currentTime = time;
      setCurrentTime(time);
    }
  };

  // Handle video error
  const handleVideoError = () => {
    const video = videoRef.current;

    console.error('Video error:', video?.error);

    setVideoError(
      'Video could not be loaded. Please check the video URL or format.'
    );

    setIsPlaying(false);
  };

  // Sync play/pause state
  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(video.duration || 0);
    };

    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('ended', handleEnded);

    return () => {
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('ended', handleEnded);
    };
  }, []);

  // Reset when video URL changes
  useEffect(() => {
    setCurrentTime(0);
    setVideoDuration(0);
    setIsPlaying(false);
    setVideoError('');
  }, [secureUrl]);

  return (
    <div
      className="relative w-full max-w-2xl mx-auto rounded-xl overflow-hidden shadow-lg bg-black"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Video */}
      <video
        ref={videoRef}
        src={secureUrl}
        poster={thumbnailUrl}
        preload="metadata"
        playsInline
        onClick={togglePlayPause}
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onError={handleVideoError}
        className="w-full aspect-video bg-black cursor-pointer"
      />

      {/* Error Message */}
      {videoError && (
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <p className="text-white text-center text-sm bg-black/70 p-3 rounded-lg">
            {videoError}
          </p>
        </div>
      )}

      {/* Video Controls */}
      {!videoError && (
        <div
          className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 transition-opacity duration-300 ${
            isHovering || !isPlaying
              ? 'opacity-100'
              : 'opacity-0'
          }`}
        >
          {/* Play / Pause Button */}
          <button
            type="button"
            onClick={togglePlayPause}
            className="btn btn-circle btn-primary mr-3"
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
          >
            {isPlaying ? <Pause /> : <Play />}
          </button>

          {/* Progress Bar */}
          <div className="flex items-center gap-2 w-full mt-2">
            <span className="text-white text-xs min-w-[35px]">
              {formatTime(currentTime)}
            </span>

            <input
              type="range"
              min="0"
              max={videoDuration}
              step="0.1"
              value={
                videoDuration > 0
                  ? Math.min(currentTime, videoDuration)
                  : 0
              }
              disabled={videoDuration <= 0}
              onChange={handleSeek}
              className="range range-primary range-xs flex-1"
            />

            <span className="text-white text-xs min-w-[35px] text-right">
              {formatTime(videoDuration)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default Editorial;
