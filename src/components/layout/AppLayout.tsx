/**
 * AppLayout — root layout shell containing the header and page outlet.
 * Used as the layout route wrapper by react-router-dom.
 */
import { Box } from '@mui/material';
import { Outlet, ScrollRestoration, useNavigation } from 'react-router-dom';
import { scrollKey } from '../../hooks/useCatalogueParams';
import AppHeader from './AppHeader';
import AppFooter from './AppFooter';
import LoadingLine from './LoadingLine';

export default function AppLayout() {
  const { state } = useNavigation();
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* The ground is part of the layout, so the printable list stays white. */}
      <Box
        aria-hidden
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: -1,
          // The drawing is a mask, so that its lines take the colour of the theme.
          bgcolor: ({ colours }) => colours.edge,
          mask: 'url("/images/map.svg") center / cover',
        }}
      />
      <AppHeader />
      {state === 'loading' && <LoadingLine />}
      <Box component="main" sx={{ flex: 1, p: { xs: 1.25, sm: 2 } }}>
        <Outlet />
      </Box>
      <AppFooter />
      <ScrollRestoration getKey={scrollKey} />
    </Box>
  );
}
