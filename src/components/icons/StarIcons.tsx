import React from 'react';

interface StarIconProps {
  className?: string;
}

/**
 * 1. HeroCategoryStar:
 * 4-point electric-blue sparkle centered inside a solid white circle next to the Hero category pill.
 */
export const HeroCategoryStar: React.FC<StarIconProps> = ({ className = 'h-7 w-7' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <circle cx="16" cy="16" r="15" fill="#FFFFFF" />
    <path
      d="M16 5.5C16.9 11.4 20.6 15.1 26.5 16C20.6 16.9 16.9 20.6 16 26.5C15.1 20.6 11.4 16.9 5.5 16C11.4 15.1 15.1 11.4 16 5.5Z"
      fill="#1D5BFF"
    />
  </svg>
);

/**
 * 2. FeaturedBurstStar:
 * Chunky 8-point rounded white burst/asterisk inside the Electric Blue left cap of the user-count pill.
 */
export const FeaturedBurstStar: React.FC<StarIconProps> = ({ className = 'h-3 w-3' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <path
      d="M12 1.2C13.3 1.2 14.3 2.2 14.3 3.5V5.8L16 4.1C16.9 3.2 18.4 3.2 19.3 4.1L19.9 4.7C20.8 5.6 20.8 7.1 19.9 8L18.2 9.7H20.5C21.8 9.7 22.8 10.7 22.8 12C22.8 13.3 21.8 14.3 20.5 14.3H18.2L19.9 16C20.8 16.9 20.8 18.4 19.9 19.3L19.3 19.9C18.4 20.8 16.9 20.8 16 19.9L14.3 18.2V20.5C14.3 21.8 13.3 22.8 12 22.8C10.7 22.8 9.7 21.8 9.7 20.5V18.2L8 19.9C7.1 20.8 5.6 20.8 4.7 19.9L4.1 19.3C3.2 18.4 3.2 16.9 4.1 16L5.8 14.3H3.5C2.2 14.3 1.2 13.3 1.2 12C1.2 10.7 2.2 9.7 3.5 9.7H5.8L4.1 8C3.2 7.1 3.2 5.6 4.1 4.7L4.7 4.1C5.6 3.2 7.1 3.2 8 4.1L9.7 5.8V3.5C9.7 2.2 10.7 1.2 12 1.2Z"
      fill="currentColor"
    />
  </svg>
);

/**
 * 3. FeaturedPinwheelStar:
 * Tilted 4-point curved pinwheel Electric Blue star inside the white left cap of the Featured highlight pill.
 */
export const FeaturedPinwheelStar: React.FC<StarIconProps> = ({ className = 'h-[13px] w-[13px]' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <g transform="rotate(-16 12 12)">
      <path
        d="M12 1.5C13.6 7.8 16.2 10.4 22.5 12C16.2 13.6 13.6 16.2 12 22.5C10.4 16.2 7.8 13.6 1.5 12C7.8 10.4 10.4 7.8 12 1.5Z"
        fill="currentColor"
      />
    </g>
  </svg>
);

/**
 * 4. ExploreHexStar:
 * 6-point white hex-star inside the white-bordered blue left compartment of the Explore pill.
 */
export const ExploreHexStar: React.FC<StarIconProps> = ({ className = 'h-3 w-3' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <path
      d="M12 1.8L15.1 6.5L20.8 6.8L18.2 11.8L20.9 16.8L15.2 17.3L12 22.2L8.8 17.3L3.1 16.8L5.8 11.8L3.2 6.8L8.9 6.5L12 1.8Z"
      fill="currentColor"
    />
  </svg>
);
