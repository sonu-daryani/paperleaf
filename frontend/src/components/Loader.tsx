import { useEffect, useState } from 'react';

export const Loader = () => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    // Hide loader after page loads (similar to jQuery fadeOut in HTML templates)
    // Use a simple timeout to hide the loader after a brief moment
    const timer = setTimeout(() => {
      setIsVisible(false);
    }, 800); // Show loader for 800ms then fade out

    return () => clearTimeout(timer);
  }, []);

  if (!isVisible) {
    return null;
  }

  return (
    <div 
      className="loader-wrapper" 
      style={{ 
        opacity: isVisible ? 1 : 0,
        transition: 'opacity 0.5s ease-out',
        pointerEvents: isVisible ? 'auto' : 'none',
        display: isVisible ? 'flex' : 'none'
      }}
    >
      <div className="app-loader">
        <span></span>
        <span></span>
        <span></span>
        <span></span>
        <span></span>
      </div>
    </div>
  );
};
