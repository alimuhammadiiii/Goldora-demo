/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './admin.html', './js/**/*.js'],
  theme: {
    extend: {
      colors: {
        ink: { 50: '#F7F7F6', 100: '#ECECEA', 200: '#D9D9D6', 300: '#B8B8B4', 400: '#8E8E89', 500: '#6B6B66', 600: '#525250', 700: '#3D3D3B', 800: '#2B2B29', 900: '#1C1C1B', 950: '#141413' },
        ivory: { 50: '#FCFAF6', 100: '#F8F4EC', 200: '#F1EADC', 300: '#E6D9C3', 400: '#D6C3A3' },
        gold: { 50: '#FBF7EC', 100: '#F5ECD3', 200: '#EBD9A8', 300: '#DEC27A', 400: '#D0AC58', 500: '#BF9742', 600: '#A27C33', 700: '#83612A', 800: '#6A4E26', 900: '#584122' },
        success: { 50: '#EEF7F2', 100: '#D7EDE1', 500: '#2F7D5B', 600: '#256A4C', 700: '#1E553D' },
        warning: { 50: '#FBF4E6', 100: '#F3E3BF', 500: '#B7791F', 600: '#9A6517', 700: '#7E5212' },
        danger: { 50: '#FBEDED', 100: '#F4D6D6', 500: '#B23A3A', 600: '#983030', 700: '#7D2727' },
        info: { 50: '#EEF3F9', 100: '#D7E2F0', 500: '#3B6EA5', 600: '#325C8B', 700: '#2A4B72' },
      },
      fontFamily: { sans: ['Vazirmatn', 'Tahoma', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      fontSize: { '2xs': ['0.6875rem', { lineHeight: '1rem' }] },
      boxShadow: {
        card: '0 1px 2px rgba(28,28,27,0.04), 0 4px 16px -4px rgba(28,28,27,0.06)',
        lift: '0 8px 30px -8px rgba(28,28,27,0.18)',
        pop: '0 20px 50px -12px rgba(28,28,27,0.35)',
      },
      maxWidth: { shell: '1280px', wide: '1600px' },
      keyframes: {
        fade: { '0%': { opacity: '0', transform: 'translateY(6px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        pulseSoft: { '0%,100%': { opacity: '1' }, '50%': { opacity: '0.55' } },
        slideUp: { '0%': { transform: 'translateY(100%)' }, '100%': { transform: 'translateY(0)' } },
        slideEnd: { '0%': { transform: 'translateX(100%)' }, '100%': { transform: 'translateX(0)' } },
        scaleIn: { '0%': { opacity: '0', transform: 'scale(0.96)' }, '100%': { opacity: '1', transform: 'scale(1)' } },
        shimmer: { '0%': { backgroundPosition: '200% 0' }, '100%': { backgroundPosition: '-200% 0' } },
      },
      animation: {
        fade: 'fade .35s ease-out both',
        'pulse-soft': 'pulseSoft 1.6s ease-in-out infinite',
        'slide-up': 'slideUp .32s cubic-bezier(.2,.8,.2,1) both',
        'slide-end': 'slideEnd .28s cubic-bezier(.2,.8,.2,1) both',
        'scale-in': 'scaleIn .18s ease-out both',
      },
    },
  },
  plugins: [],
};
