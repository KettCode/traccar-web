import { useEffect, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Autocomplete,
  Button,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useTranslation } from '../../common/components/LocalizationProvider';
import {
  nativeApplication,
  nativeEnvironment,
  nativeRequest,
} from '../../common/components/NativeInterface';
import GameClientSetupDialog from '../common/GameClientSetupDialog';
import {
  buildClientSetupLink,
  defaultTrackingSettings,
  normalizeTrackingSettings,
  toTrackingSetupPayload,
  validateTrackingSettings,
} from '../common/trackingSetup';
import PageLayout from '../../common/components/PageLayout';
import useSettingsStyles from '../../settings/common/useSettingsStyles';
import fetchOrThrow from '../../common/util/fetchOrThrow';
import AppSettingsMenu from './AppSettingsMenu';

const TrackingSettingsPage = () => {
  const { classes } = useSettingsStyles();
  const t = useTranslation();
  const isTrkd = nativeApplication === 'trkd';
  const [settings, setSettings] = useState(defaultTrackingSettings);
  const [trackingServerUrl, setTrackingServerUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [endpointError, setEndpointError] = useState(false);
  const [defaultConnection, setDefaultConnection] = useState({ serverUrl: '', deviceId: '' });
  const [trackingActive, setTrackingActive] = useState(false);
  const [trackingStatusKnown, setTrackingStatusKnown] = useState(false);
  const [trackingBusy, setTrackingBusy] = useState(false);
  const [trackingError, setTrackingError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [clientSetupOpen, setClientSetupOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [validationError, setValidationError] = useState(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const loadSettings = async () => {
      setLoading(true);
      setError(null);
      let serverUrl = '';
      let linkedDeviceId = '';
      try {
        const response = await fetchOrThrow('/api/tracking/server-url', {
          signal: controller.signal,
        });
        const connection = await response.json();
        serverUrl = connection.serverUrl || '';
        linkedDeviceId = connection.deviceId || '';
        if (active) {
          setTrackingServerUrl(serverUrl);
          setEndpointError(false);
        }
      } catch {
        if (active) setEndpointError(true);
      }

      let saved = null;
      try {
        if (isTrkd) {
          saved = await nativeRequest('tracking-settings-load');
        }
        const initialSettings = normalizeTrackingSettings(saved, serverUrl);
        if (!initialSettings.deviceId && linkedDeviceId) {
          initialSettings.deviceId = linkedDeviceId;
        }
        if (active) {
          setDefaultConnection({ serverUrl, deviceId: linkedDeviceId });
          setSettings(initialSettings);
        }
      } catch {
        if (active) {
          setError(t('gameTrackingLoadFailed'));
          setSettings(normalizeTrackingSettings(null, serverUrl));
        }
      } finally {
        if (active) setLoading(false);
      }

      if (isTrkd) {
        try {
          const activeTracking = await nativeRequest('tracking-status');
          if (active) {
            setTrackingActive(Boolean(activeTracking));
            setTrackingStatusKnown(true);
            setTrackingError(null);
          }
        } catch {
          if (active) {
            setTrackingStatusKnown(false);
            setTrackingError(t('gameTrackingStatusFailed'));
          }
        }
      }
    };

    loadSettings();

    return () => {
      active = false;
      controller.abort();
    };
  }, [isTrkd, t]);

  const updateSetting = (key, value) => {
    setSettings((previous) => ({ ...previous, [key]: value }));
    setSaved(false);
    setError(null);
    setValidationError(null);
    setTrackingError(null);
    if (key === 'serverUrl') setEndpointError(false);
  };

  const restoreDefaults = () => {
    setSettings(
      normalizeTrackingSettings(
        { ...defaultTrackingSettings, ...defaultConnection },
        trackingServerUrl,
      ),
    );
    setSaved(false);
    setError(null);
    setValidationError(null);
    setTrackingError(null);
  };

  const handleSave = async () => {
    const invalid = validateTrackingSettings(settings);
    if (invalid) {
      setValidationError(invalid);
      return;
    }

    const payload = toTrackingSetupPayload(settings);
    if (isTrkd) {
      setSaving(true);
      setError(null);
      try {
        await nativeRequest(
          `tracking-settings-save|${encodeURIComponent(JSON.stringify(payload))}`,
        );
        setSaved(true);
      } catch {
        setError(t('gameTrackingSaveFailed'));
      } finally {
        setSaving(false);
      }
      return;
    }

    const link = buildClientSetupLink(payload);
    if (!link) return;
    if (nativeEnvironment) {
      window.location.assign(link);
    } else {
      setClientSetupOpen(true);
    }
  };

  const handleTrackingToggle = async (enabled) => {
    if (enabled) {
      const invalid = validateTrackingSettings(settings);
      if (invalid) {
        setValidationError(invalid);
        return;
      }
    }

    setTrackingBusy(true);
    setError(null);
    setTrackingError(null);
    try {
      if (enabled) {
        const payload = toTrackingSetupPayload(settings);
        await nativeRequest(
          `tracking-settings-save|${encodeURIComponent(JSON.stringify(payload))}`,
        );
        setSaved(true);
      }
      const active = await nativeRequest(enabled ? 'tracking-start' : 'tracking-stop');
      setTrackingActive(Boolean(active));
      setTrackingStatusKnown(true);
    } catch {
      setTrackingError(t(enabled ? 'gameTrackingStartFailed' : 'gameTrackingStopFailed'));
      try {
        setTrackingActive(Boolean(await nativeRequest('tracking-status')));
        setTrackingStatusKnown(true);
      } catch {
        setTrackingStatusKnown(false);
      }
    } finally {
      setTrackingBusy(false);
    }
  };

  const clientLink = buildClientSetupLink(settings);
  const selectedServerUrl = settings.serverUrl || null;
  const selectedDeviceValue = settings.deviceId || null;
  const validationKeys = {
    serverUrl: 'gameTrackingValidationUrl',
    deviceId: 'gameTrackingValidationDeviceId',
    number: 'gameTrackingValidationNumber',
    angle: 'gameTrackingValidationAngle',
    heartbeat: 'gameTrackingValidationHeartbeat',
  };

  return (
    <PageLayout menu={<AppSettingsMenu />} breadcrumbs={['settingsTitle', 'gameTrackingSettings']}>
      <Container maxWidth="xs" className={classes.container}>
        <Accordion defaultExpanded>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography variant="subtitle1">{t('gameTrackingSection')}</Typography>
          </AccordionSummary>
          <AccordionDetails className={classes.details}>
            <Stack spacing={2}>
              {!isTrkd && <Alert severity="info">{t('gameTrackingProposalNotice')}</Alert>}
              {endpointError && (
                <Alert severity="warning">{t('gameTrackingEndpointLoadFailed')}</Alert>
              )}
              {error && <Alert severity="error">{error}</Alert>}
              {trackingError && <Alert severity="error">{trackingError}</Alert>}
              {saved && <Alert severity="success">{t('gameTrackingSaved')}</Alert>}
              {validationError && (
                <Alert severity="error">{t(validationKeys[validationError])}</Alert>
              )}

              <Autocomplete
                freeSolo
                options={trackingServerUrl ? [trackingServerUrl] : []}
                value={selectedServerUrl}
                onChange={(_, value) => updateSetting('serverUrl', value || '')}
                onInputChange={(_, value, reason) => {
                  if (reason === 'input' || reason === 'clear') {
                    updateSetting('serverUrl', value);
                  }
                }}
                disabled={loading || saving || trackingBusy}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label={t('gameTrackingServerUrl')}
                    type="url"
                    autoCapitalize="none"
                    autoCorrect="off"
                    helperText={t('gameTrackingServerUrlHelp')}
                  />
                )}
              />
              <Autocomplete
                freeSolo
                options={defaultConnection.deviceId ? [defaultConnection.deviceId] : []}
                value={selectedDeviceValue}
                onChange={(_, value) => updateSetting('deviceId', value || '')}
                onInputChange={(_, value, reason) => {
                  if (reason === 'input' || reason === 'clear') {
                    updateSetting('deviceId', value);
                  }
                }}
                disabled={loading || saving || trackingBusy}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label={t('gameTrackingDeviceId')}
                    autoCapitalize="none"
                    autoCorrect="off"
                    helperText={t(
                      defaultConnection.deviceId
                        ? 'gameTrackingLinkedDeviceHelp'
                        : 'gameTrackingNoLinkedDevice',
                    )}
                  />
                )}
              />
              {isTrkd && (
                <Stack direction="row" spacing={1} alignItems="center">
                  <FormControlLabel
                    control={
                      <Switch
                        checked={trackingActive}
                        onChange={(_, enabled) => handleTrackingToggle(enabled)}
                        disabled={loading || saving || trackingBusy || !trackingStatusKnown}
                      />
                    }
                    label={t('gameTrackingActive')}
                  />
                  {(trackingBusy || (!trackingStatusKnown && !trackingError)) && (
                    <CircularProgress size={20} />
                  )}
                </Stack>
              )}
              <Button
                onClick={() => setResetConfirmOpen(true)}
                disabled={loading || saving || trackingBusy}
              >
                {t('gameTrackingResetDefaults')}
              </Button>

              <Accordion>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="subtitle2">{t('gameTrackingAdvanced')}</Typography>
                </AccordionSummary>
                <AccordionDetails className={classes.details}>
                  <Stack spacing={2}>
                    <TextField
                      select
                      value={settings.accuracy}
                      onChange={(event) => updateSetting('accuracy', event.target.value)}
                      label={t('gameTrackingAccuracy')}
                      disabled={loading || saving || trackingBusy}
                      fullWidth
                    >
                      {['highest', 'high', 'medium', 'low'].map((value) => (
                        <MenuItem key={value} value={value}>
                          {t(`gameTrackingAccuracy${value[0].toUpperCase()}${value.slice(1)}`)}
                        </MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      type="number"
                      value={settings.distanceMeters}
                      onChange={(event) =>
                        updateSetting(
                          'distanceMeters',
                          event.target.value === '' ? '' : Number(event.target.value),
                        )
                      }
                      label={t('gameTrackingDistance')}
                      slotProps={{ htmlInput: { min: 0, step: 1 } }}
                      disabled={loading || saving || trackingBusy}
                      fullWidth
                    />
                    <TextField
                      type="number"
                      value={settings.intervalSeconds}
                      onChange={(event) =>
                        updateSetting(
                          'intervalSeconds',
                          event.target.value === '' ? '' : Number(event.target.value),
                        )
                      }
                      label={t('gameTrackingInterval')}
                      slotProps={{ htmlInput: { min: 0, step: 1 } }}
                      disabled={loading || saving || trackingBusy}
                      fullWidth
                    />
                    <TextField
                      type="number"
                      value={settings.angleDegrees}
                      onChange={(event) =>
                        updateSetting(
                          'angleDegrees',
                          event.target.value === '' ? '' : Number(event.target.value),
                        )
                      }
                      label={t('gameTrackingAngle')}
                      slotProps={{ htmlInput: { min: 0, max: 360, step: 1 } }}
                      disabled={loading || saving || trackingBusy}
                      fullWidth
                    />
                    <TextField
                      type="number"
                      value={settings.heartbeatIntervalSeconds}
                      onChange={(event) =>
                        updateSetting(
                          'heartbeatIntervalSeconds',
                          event.target.value === '' ? '' : Number(event.target.value),
                        )
                      }
                      label={t('gameTrackingHeartbeat')}
                      helperText={t('gameTrackingHeartbeatHelp')}
                      slotProps={{ htmlInput: { min: 0, step: 1 } }}
                      disabled={loading || saving || trackingBusy}
                      fullWidth
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          checked={Boolean(settings.buffer)}
                          onChange={(event) => updateSetting('buffer', event.target.checked)}
                          disabled={loading || saving || trackingBusy}
                        />
                      }
                      label={t('gameTrackingBuffer')}
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          checked={Boolean(settings.wakeLock)}
                          onChange={(event) => updateSetting('wakeLock', event.target.checked)}
                          disabled={loading || saving || trackingBusy}
                        />
                      }
                      label={t('gameTrackingWakeLock')}
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          checked={Boolean(settings.preferPlatformProviders)}
                          onChange={(event) =>
                            updateSetting('preferPlatformProviders', event.target.checked)
                          }
                          disabled={loading || saving || trackingBusy}
                        />
                      }
                      label={t('gameTrackingPlatformProviders')}
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          checked={Boolean(settings.stopDetection)}
                          onChange={(event) => updateSetting('stopDetection', event.target.checked)}
                          disabled={loading || saving || trackingBusy}
                        />
                      }
                      label={t('gameTrackingStopDetection')}
                    />
                  </Stack>
                </AccordionDetails>
              </Accordion>

              <Button
                variant="contained"
                onClick={handleSave}
                disabled={
                  loading ||
                  saving ||
                  trackingBusy ||
                  (isTrkd && Boolean(error)) ||
                  (!isTrkd && !clientLink)
                }
              >
                {isTrkd ? t('sharedSave') : t('gameTrackingSendToClient')}
              </Button>
            </Stack>
          </AccordionDetails>
        </Accordion>
      </Container>
      <GameClientSetupDialog
        item={clientSetupOpen ? { trackingSetup: toTrackingSetupPayload(settings) } : null}
        onClose={() => setClientSetupOpen(false)}
      />
      <Dialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>{t('gameTrackingResetConfirmTitle')}</DialogTitle>
        <DialogContent>
          <DialogContentText>{t('gameTrackingResetConfirmMessage')}</DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setResetConfirmOpen(false)}>{t('sharedCancel')}</Button>
          <Button
            variant="contained"
            onClick={() => {
              restoreDefaults();
              setResetConfirmOpen(false);
            }}
          >
            {t('gameActionConfirmOk')}
          </Button>
        </DialogActions>
      </Dialog>
    </PageLayout>
  );
};

export default TrackingSettingsPage;
