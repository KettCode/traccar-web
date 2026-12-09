import { List } from '@mui/material';
import GpsFixedIcon from '@mui/icons-material/GpsFixed';
import { useLocation } from 'react-router-dom';
import MenuItem from '../../common/components/MenuItem';
import { useTranslation } from '../../common/components/LocalizationProvider';

const AppSettingsMenu = () => {
  const t = useTranslation();
  const location = useLocation();

  return (
    <List>
      <MenuItem
        title={t('gameTrackingSettings')}
        link="/settings/tracking"
        icon={<GpsFixedIcon />}
        selected={location.pathname === '/settings/tracking'}
      />
    </List>
  );
};

export default AppSettingsMenu;
