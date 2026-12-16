import {
  Alert,
  Avatar,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import PersonIcon from '@mui/icons-material/Person';
import SettingsIcon from '@mui/icons-material/Settings';
import { useNavigate } from 'react-router-dom';
import GameStatusChip from '../../common/GameStatusChip';
import GameMemberChips from './GameMemberChips';

const GameRuntimeUserSheet = ({ open, currentGame, user, socket, onClose, onLogout, t }) => {
  const navigate = useNavigate();
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down('sm'));
  const member = currentGame
    ? {
        role: currentGame.memberRole,
        status: currentGame.memberStatus,
      }
    : null;
  const accountName = user?.name || user?.email || '-';
  const accountDetail = user?.email && user.email !== accountName ? user.email : null;

  const openTrackingSettings = () => {
    onClose();
    navigate('/settings/tracking');
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        fullWidth
        maxWidth="xs"
        slotProps={{
          paper: {
            sx: mobile
              ? {
                  m: 0,
                  width: '100%',
                  maxWidth: '100%',
                  position: 'fixed',
                  bottom: 0,
                  borderRadius: '24px 24px 0 0',
                }
              : { borderRadius: 4 },
          },
        }}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Stack direction="row" spacing={1.5} alignItems="flex-start">
            <Stack
              direction="row"
              spacing={1.5}
              alignItems="center"
              sx={{ minWidth: 0, flexGrow: 1 }}
            >
              <Avatar
                sx={{
                  width: 48,
                  height: 48,
                  bgcolor: alpha(theme.palette.primary.main, 0.1),
                  color: theme.palette.primary.main,
                }}
              >
                <PersonIcon />
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.3 }} noWrap>
                  {accountName}
                </Typography>
                {accountDetail && (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: 'block', mt: 0.25, lineHeight: 1.2 }}
                    noWrap
                  >
                    {accountDetail}
                  </Typography>
                )}
              </Box>
            </Stack>
            <IconButton
              title={t('settingsTitle')}
              aria-label={t('settingsTitle')}
              onClick={openTrackingSettings}
            >
              <SettingsIcon />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {currentGame && (
              <Box
                sx={(theme) => ({
                  p: 1.5,
                  borderRadius: 3,
                  bgcolor: theme.palette.background.default,
                })}
              >
                <Typography variant="caption" color="text.secondary">
                  {t('gameProfileGame')}
                </Typography>
                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  justifyContent="space-between"
                >
                  <Typography variant="subtitle1" sx={{ minWidth: 0, fontWeight: 800 }} noWrap>
                    {currentGame.name}
                  </Typography>
                  <GameStatusChip status={currentGame.status} />
                </Stack>
                {member && <GameMemberChips member={member} t={t} sx={{ mt: 1 }} />}
              </Box>
            )}

            {socket === false && <Alert severity="warning">{t('gameConnectionLost')}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: mobile ? 2.5 : 2 }}>
          <Button color="error" variant="outlined" startIcon={<ExitToAppIcon />} onClick={onLogout}>
            {t('loginLogout')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default GameRuntimeUserSheet;
