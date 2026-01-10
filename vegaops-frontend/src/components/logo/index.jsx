import PropTypes from 'prop-types';

// project imports
import LogoMain from './LogoMain';
import LogoIcon from './LogoIcon';

// ==============================|| LOGO ||============================== //

const Logo = ({ isIcon, ...others }) => {
  return isIcon ? <LogoIcon {...others} /> : <LogoMain {...others} />;
};

Logo.propTypes = {
  isIcon: PropTypes.bool
};

export default Logo;
