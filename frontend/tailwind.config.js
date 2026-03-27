/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    safelist: [
        // Dynamically interpolated in App.jsx sidebar tabs
        'text-cardio-400', 'border-cardio-400', 'bg-cardio-400/5',
        'text-violet-400', 'border-violet-400', 'bg-violet-400/5',
        'text-cyan-400', 'border-cyan-400', 'bg-cyan-400/5',
    ],
    theme: {
        extend: {
            colors: {
                'cardio': {
                    50: '#f0f5ff',
                    100: '#e0eaff',
                    200: '#c7d7fe',
                    300: '#a4bcfd',
                    400: '#8098f9',
                    500: '#6172f3',
                    600: '#444ce7',
                    700: '#3538cd',
                    800: '#2d31a6',
                    900: '#2d3282',
                    950: '#1a1d54',
                },
                'risk-low': '#10b981',
                'risk-moderate': '#f59e0b',
                'risk-high': '#ef4444',
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
            },
            animation: {
                'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'slide-up': 'slideUp 0.3s ease-out',
                'slide-in': 'slideIn 0.4s ease-out',
                'fade-in': 'fadeIn 0.3s ease-out',
                'scale-in': 'scaleIn 0.2s ease-out',
                'glow': 'glow 2s ease-in-out infinite alternate',
                'heartbeat-calm': 'heartbeat 2s ease-in-out infinite',
                'heartbeat-medium': 'heartbeat 1s ease-in-out infinite',
                'heartbeat-fast': 'heartbeat 0.6s ease-in-out infinite',
                'ecg-flow': 'ecgFlow 2s linear infinite',
                'float-slow': 'float 10s ease-in-out infinite',
            },
            keyframes: {
                slideUp: {
                    '0%': { transform: 'translateY(20px)', opacity: '0' },
                    '100%': { transform: 'translateY(0)', opacity: '1' },
                },
                slideIn: {
                    '0%': { transform: 'translateX(20px)', opacity: '0' },
                    '100%': { transform: 'translateX(0)', opacity: '1' },
                },
                fadeIn: {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' },
                },
                scaleIn: {
                    '0%': { transform: 'scale(0.9)', opacity: '0' },
                    '100%': { transform: 'scale(1)', opacity: '1' },
                },
                glow: {
                    '0%': { boxShadow: '0 0 5px rgba(239,68,68,0.3)' },
                    '100%': { boxShadow: '0 0 20px rgba(239,68,68,0.6)' },
                },
                heartbeat: {
                    '0%, 100%': { transform: 'scale(1)' },
                    '10%, 25%': { transform: 'scale(1.1)' },
                    '15%': { transform: 'scale(1.05)' },
                },
                ecgFlow: {
                    '0%': { strokeDashoffset: '240' },
                    '100%': { strokeDashoffset: '0' },
                },
                float: {
                    '0%, 100%': { transform: 'translateY(0) translateX(0)' },
                    '33%': { transform: 'translateY(-20px) translateX(10px)' },
                    '66%': { transform: 'translateY(10px) translateX(-10px)' },
                },
            },
        },
    },
    plugins: [],
}
