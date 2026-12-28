import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider, createTheme } from '@mui/material/styles';

import { AppRouter } from './router';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 60_000 },
  },
});

const fontSans =
  '"Plus Jakarta Sans", "Inter", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';

const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  shape: {
    borderRadius: 4,
  },
  colorSchemes: {
    light: {
      palette: {
        primary: {
          main: '#2563EB',
          light: '#60A5FA',
          dark: '#1D4ED8',
          contrastText: '#FFFFFF',
        },
        secondary: {
          main: '#6366F1',
        },
        background: {
          default: '#F7F7F5',
          paper: '#FFFFFF',
        },
        text: {
          primary: '#18181B',
          secondary: '#52525B',
          disabled: '#A1A1AA',
        },
        divider: 'rgba(24, 24, 27, 0.09)',
        action: {
          hover: 'rgba(24, 24, 27, 0.04)',
          selected: 'rgba(37, 99, 235, 0.08)',
        },
        AppBar: { defaultBg: '#FFFFFF' },
      },
    },
    dark: {
      palette: {
        primary: {
          main: '#60A5FA',
          light: '#93C5FD',
          dark: '#3B82F6',
          contrastText: '#09090B',
        },
        secondary: {
          main: '#818CF8',
        },
        background: {
          default: '#0B0C0F',
          paper: '#13151B',
        },
        text: {
          primary: '#F4F4F5',
          secondary: '#A1A1AA',
          disabled: '#71717A',
        },
        divider: 'rgba(255, 255, 255, 0.09)',
        action: {
          hover: 'rgba(255, 255, 255, 0.05)',
          selected: 'rgba(96, 165, 250, 0.14)',
        },
      },
    },
  },
  typography: {
    fontFamily: fontSans,
    h1: { fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1.15 },
    h2: { fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.2 },
    h3: { fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.25 },
    h4: { fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.25 },
    h5: { fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.3 },
    h6: { fontWeight: 600, letterSpacing: '-0.015em', lineHeight: 1.35 },
    body1: { lineHeight: 1.7 },
    body2: { lineHeight: 1.6 },
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: '-0.005em' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
          textRendering: 'optimizeLegibility',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: ({ theme: t }) => ({
          backgroundImage: 'none',
          borderRadius: 12,
          boxShadow: 'none',
          transition:
            'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), border-color 220ms ease, box-shadow 260ms cubic-bezier(0.22, 1, 0.36, 1), background-color 220ms ease',
          '@media (prefers-reduced-motion: reduce)': {
            transition: 'none',
          },
          ...t.applyStyles('light', {
            '&.MuiPaper-outlined': {
              backgroundColor: 'rgba(255, 255, 255, 0.86)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              boxShadow: '0 1px 2px rgba(24, 24, 27, 0.03)',
            },
          }),
          ...t.applyStyles('dark', {
            '&.MuiPaper-outlined': {
              backgroundColor: 'rgba(19, 21, 27, 0.8)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.04)',
            },
          }),
        }),
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          transition: 'background-color 180ms ease, color 180ms ease, transform 180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms ease',
          '&:active': {
            transform: 'scale(0.98)',
          },
          '@media (prefers-reduced-motion: reduce)': {
            transition: 'none',
            '&:active': { transform: 'none' },
          },
        },
        contained: {
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.12)',
          '&:hover': {
            boxShadow: '0 6px 18px -6px rgba(37, 99, 235, 0.45)',
          },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          transition: 'background-color 180ms ease, color 180ms ease, transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
          '&:active': {
            transform: 'scale(0.94)',
          },
          '@media (prefers-reduced-motion: reduce)': {
            transition: 'none',
            '&:active': { transform: 'none' },
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          fontWeight: 500,
          transition: 'background-color 180ms ease, border-color 180ms ease, color 180ms ease, transform 180ms ease',
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 10,
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: ({ theme: t }) => ({
          borderRadius: 12,
          border: '1px solid var(--mui-palette-divider)',
          marginTop: 6,
          backgroundImage: 'none',
          boxShadow: '0 12px 32px -8px rgba(24, 24, 27, 0.14)',
          ...t.applyStyles('dark', {
            boxShadow: '0 16px 40px -8px rgba(0, 0, 0, 0.6)',
          }),
        }),
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: ({ theme: t }) => ({
          borderRadius: 16,
          border: '1px solid var(--mui-palette-divider)',
          backgroundImage: 'none',
          boxShadow: '0 24px 64px -16px rgba(24, 24, 27, 0.22)',
          ...t.applyStyles('dark', {
            boxShadow: '0 24px 64px -16px rgba(0, 0, 0, 0.72)',
          }),
        }),
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: {
          height: 2.5,
          borderRadius: 999,
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 42,
          fontWeight: 600,
          borderRadius: 8,
        },
      },
    },
    MuiSkeleton: {
      styleOverrides: {
        rounded: {
          borderRadius: 10,
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          alignItems: 'center',
        },
      },
    },
    MuiPaginationItem: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontFamily: 'var(--font-mono)',
          fontWeight: 500,
        },
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: {
          gap: 2,
        },
        grouped: {
          borderRadius: '8px !important',
          border: '1px solid var(--mui-palette-divider) !important',
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          paddingInline: 12,
          transition: 'background-color 180ms ease, color 180ms ease, border-color 180ms ease',
        },
      },
    },
    MuiSnackbarContent: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          fontWeight: 500,
        },
      },
    },
  },
});

export function Providers() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        theme={theme}
        defaultMode="light"
        modeStorageKey="anton-theme"
        colorSchemeStorageKey="anton-color-scheme"
        disableTransitionOnChange
        noSsr
      >
        <CssBaseline />
        <AppRouter />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
