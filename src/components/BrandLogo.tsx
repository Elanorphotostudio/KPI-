import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'w-9 h-9 rounded-[10px]',
  md: 'w-10 h-10 sm:w-11 sm:h-11 rounded-[12px]',
  lg: 'w-14 h-14 rounded-[16px]',
  xl: 'w-16 h-16 rounded-[18px]',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  className = '',
}) => {
  return (
    <div
      className={`${SIZE_CLASSES[size]} overflow-hidden shrink-0 shadow-[0_6px_16px_rgba(21,101,216,0.28)] ring-1 ring-[#1565D8]/20 bg-[#1565D8] ${className}`}
    >
      <img
        src="/src/assets/images/elanor_app_icon_1798816620804.jpg"
        alt="Logo Elanor Command & KPI"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover scale-[1.12] select-none"
      />
    </div>
  );
};
